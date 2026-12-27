import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager, In, QueryFailedError } from 'typeorm';
import { Account } from '../accounts/account.entity';
import { Currency } from '../currencies/currency.entity';
import { Line, LineSide } from '../lines/line.entity';
import { Transaction, TransactionStatus } from './transaction.entity';

export type LineView = {
  id: string;
  accountId: string;
  account: string;
  side: LineSide;
  amount: string;
  quantity: string | null;
  quantityCurrency: string | null;
};

export type TransactionView = {
  id: string;
  occurredOn: string | null;
  memo: string | null;
  status: TransactionStatus;
  currencyId: string | null;
  currency: string | null;
  lines: LineView[];
};

export class LineInput {
  accountId: string;
  side: LineSide;
  amount: string | number;
  quantity?: string | number | null;
}

/** El asiento (journal entry) se guarda siempre completo: cabecera y líneas. */
export class TransactionInput {
  occurredOn: string;
  memo?: string | null;
  currencyId: string;
  lines: LineInput[];
}

type ParsedLine = {
  accountId: string;
  side: LineSide;
  amount: string;
  quantity: string | null;
};

type ParsedInput = {
  occurredOn: string;
  memo: string | null;
  currencyId: string;
  lines: ParsedLine[];
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DECIMAL_RE = /^\d{1,20}(\.\d{1,18})?$/;

@Injectable()
export class TransactionsService {
  constructor(private readonly dataSource: DataSource) {}

  async findAll(): Promise<TransactionView[]> {
    const manager = this.dataSource.manager;
    const rows = await manager.find(Transaction, {
      relations: { currency: true },
      order: { occurredOn: { direction: 'DESC', nulls: 'LAST' }, id: 'ASC' },
    });
    if (rows.length === 0) {
      return [];
    }
    const lines = await this.loadLines(
      manager,
      rows.map((row) => row.id),
    );
    return rows.map((row) => this.toView(row, lines.get(row.id) ?? []));
  }

  async create(input: TransactionInput): Promise<TransactionView> {
    const parsed = this.parse(input);
    return this.inTransaction(async (manager) => {
      const { currency, accounts } = await this.resolve(manager, parsed);
      const saved = await manager.save(
        manager.create(Transaction, {
          occurredOn: parsed.occurredOn,
          memo: parsed.memo,
          status: TransactionStatus.Posted,
          currency,
          amount: null,
        }),
      );
      await this.saveLines(manager, saved, parsed.lines, accounts);
      return this.findOne(manager, saved.id);
    });
  }

  async replace(id: string, input: TransactionInput): Promise<TransactionView> {
    const parsed = this.parse(input);
    return this.inTransaction(async (manager) => {
      const row = await this.lockPosted(manager, id);
      const { currency, accounts } = await this.resolve(manager, parsed);
      await manager.delete(Line, { transaction: { id } });
      row.occurredOn = parsed.occurredOn;
      row.memo = parsed.memo;
      row.currency = currency;
      await manager.save(row);
      await this.saveLines(manager, row, parsed.lines, accounts);
      return this.findOne(manager, id);
    });
  }

  async remove(id: string): Promise<void> {
    await this.inTransaction(async (manager) => {
      await this.lockPosted(manager, id);
      await manager.delete(Line, { transaction: { id } });
      await manager.delete(Transaction, { id });
    });
  }

  private async inTransaction<T>(
    work: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.dataSource.transaction(work);
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const code = (error.driverError as { code?: string }).code;
        if (code === '23514') {
          throw new BadRequestException(error.message);
        }
        if (code === '23503') {
          throw new ConflictException(
            'La transacción está en uso o referencia un registro que ya no existe',
          );
        }
      }
      throw error;
    }
  }

  private async lockPosted(
    manager: EntityManager,
    id: string,
  ): Promise<Transaction> {
    const row = await manager.findOne(Transaction, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!row) {
      throw new NotFoundException('Transacción no encontrada');
    }
    if (row.status !== TransactionStatus.Posted) {
      throw new ConflictException(
        'Por ahora solo se pueden modificar transacciones registradas',
      );
    }
    return row;
  }

  private async resolve(
    manager: EntityManager,
    parsed: ParsedInput,
  ): Promise<{ currency: Currency; accounts: Map<string, Account> }> {
    const currency = await manager.findOne(Currency, {
      where: { id: parsed.currencyId },
    });
    if (!currency) {
      throw new NotFoundException('La moneda no existe');
    }

    const ids = [...new Set(parsed.lines.map((line) => line.accountId))];
    const found = await manager.find(Account, {
      where: { id: In(ids) },
      relations: { currency: true },
    });
    const accounts = new Map(found.map((account) => [account.id, account]));

    for (const line of parsed.lines) {
      const account = accounts.get(line.accountId);
      if (!account) {
        throw new NotFoundException('Una de las cuentas no existe');
      }
      const foreign = account.currency && account.currency.id !== currency.id;
      if (foreign && line.quantity === null) {
        throw new BadRequestException(
          `Indica las unidades en ${account.currency!.code} para ${account.name}`,
        );
      }
      if (!foreign && line.quantity !== null) {
        throw new BadRequestException(
          `${account.name} no lleva unidades aparte: usa la moneda de la transacción`,
        );
      }
    }
    return { currency, accounts };
  }

  private async saveLines(
    manager: EntityManager,
    transaction: Transaction,
    lines: ParsedLine[],
    accounts: Map<string, Account>,
  ): Promise<void> {
    await manager.save(
      lines.map((line) =>
        manager.create(Line, {
          transaction,
          account: accounts.get(line.accountId)!,
          side: line.side,
          amount: line.amount,
          quantity: line.quantity,
        }),
      ),
    );
  }

  private async findOne(
    manager: EntityManager,
    id: string,
  ): Promise<TransactionView> {
    const row = await manager.findOneOrFail(Transaction, {
      where: { id },
      relations: { currency: true },
    });
    const lines = await this.loadLines(manager, [id]);
    return this.toView(row, lines.get(id) ?? []);
  }

  private async loadLines(
    manager: EntityManager,
    transactionIds: string[],
  ): Promise<Map<string, Line[]>> {
    const lines = await manager.find(Line, {
      where: { transaction: { id: In(transactionIds) } },
      relations: { transaction: true, account: { currency: true } },
      order: { side: 'ASC', account: { name: 'ASC' }, id: 'ASC' },
    });
    const byTransaction = new Map<string, Line[]>();
    for (const line of lines) {
      const list = byTransaction.get(line.transaction.id) ?? [];
      list.push(line);
      byTransaction.set(line.transaction.id, list);
    }
    return byTransaction;
  }

  private toView(row: Transaction, lines: Line[]): TransactionView {
    return {
      id: row.id,
      occurredOn: row.occurredOn,
      memo: row.memo,
      status: row.status,
      currencyId: row.currency?.id ?? null,
      currency: row.currency?.code ?? null,
      lines: lines.map((line) => ({
        id: line.id,
        accountId: line.account.id,
        account: line.account.name,
        side: line.side,
        amount: line.amount,
        quantity: line.quantity,
        quantityCurrency:
          line.quantity === null ? null : (line.account.currency?.code ?? null),
      })),
    };
  }

  private parse(input: TransactionInput): ParsedInput {
    if (!input || typeof input !== 'object') {
      throw new BadRequestException('Faltan los datos de la transacción');
    }
    const occurredOn = this.requireDate(input.occurredOn);
    const currencyId = this.requireUuid(input.currencyId, 'La moneda');

    let memo: string | null = null;
    if (input.memo !== undefined && input.memo !== null) {
      if (typeof input.memo !== 'string') {
        throw new BadRequestException('La descripción no es válida');
      }
      memo = input.memo.trim() || null;
    }

    if (!Array.isArray(input.lines) || input.lines.length < 2) {
      throw new BadRequestException(
        'La transacción necesita al menos 2 líneas',
      );
    }
    const lines = input.lines.map((line) => this.parseLine(line));
    this.assertBalanced(lines);

    return { occurredOn, memo, currencyId, lines };
  }

  private parseLine(line: LineInput): ParsedLine {
    if (!line || typeof line !== 'object') {
      throw new BadRequestException('Una de las líneas no es válida');
    }
    if (line.side !== LineSide.Debit && line.side !== LineSide.Credit) {
      throw new BadRequestException('El lado debe ser debit o credit');
    }
    const hasQuantity =
      line.quantity !== undefined &&
      line.quantity !== null &&
      line.quantity !== '';
    return {
      accountId: this.requireUuid(line.accountId, 'La cuenta'),
      side: line.side,
      amount: this.requirePositive(line.amount, 'El importe'),
      quantity: hasQuantity
        ? this.requirePositive(line.quantity, 'Las unidades')
        : null,
    };
  }

  /** Suma con enteros escalados para no perder precisión con decimales. */
  private assertBalanced(lines: ParsedLine[]): void {
    const scale = Math.max(
      0,
      ...lines.map((line) => line.amount.split('.')[1]?.length ?? 0),
    );
    let balance = 0n;
    for (const line of lines) {
      const [whole, fraction = ''] = line.amount.split('.');
      const value = BigInt(whole + fraction.padEnd(scale, '0'));
      balance += line.side === LineSide.Debit ? value : -value;
    }
    if (balance !== 0n) {
      throw new BadRequestException(
        'La transacción no cuadra: débitos y créditos deben sumar lo mismo',
      );
    }
  }

  private requirePositive(raw: unknown, label: string): string {
    const text =
      typeof raw === 'number' && Number.isFinite(raw)
        ? String(raw)
        : typeof raw === 'string'
          ? raw.trim()
          : '';
    if (!DECIMAL_RE.test(text) || !/[1-9]/.test(text)) {
      throw new BadRequestException(
        `${label} debe ser un número mayor que cero`,
      );
    }
    return text;
  }

  private requireUuid(raw: unknown, label: string): string {
    if (typeof raw !== 'string' || !UUID_RE.test(raw)) {
      throw new BadRequestException(`${label} es obligatoria`);
    }
    return raw.toLowerCase();
  }

  private requireDate(raw: unknown): string {
    if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const date = new Date(`${raw}T00:00:00Z`);
      if (!Number.isNaN(date.getTime()) && date.toISOString().startsWith(raw)) {
        return raw;
      }
    }
    throw new BadRequestException('La fecha debe tener formato AAAA-MM-DD');
  }
}
