import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, QueryFailedError, Repository } from 'typeorm';
import { accountRankKey, sheetAccountRank } from '../catalog/sheet-accounts';
import { Currency } from '../currencies/currency.entity';
import { Line } from '../lines/line.entity';
import { Account, AccountKind, AccountRole } from './account.entity';

export type AccountView = {
  id: string;
  name: string;
  kind: Account['kind'];
  role: Account['role'];
  parentId: string | null;
  parent: string | null;
  currencyId: string | null;
  currency: string | null;
};

export class CreateAccountInput {
  name: string;
  kind: AccountKind;
  role: AccountRole;
  parentId?: string | null;
  currencyId?: string | null;
}

export class UpdateAccountInput {
  name?: string;
  kind?: AccountKind;
  role?: AccountRole;
  parentId?: string | null;
  currencyId?: string | null;
}

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private readonly accounts: Repository<Account>,
    @InjectRepository(Currency)
    private readonly currencies: Repository<Currency>,
  ) {}

  async findAll(): Promise<AccountView[]> {
    const rows = await this.accounts.find({
      relations: { parent: true, currency: true },
    });
    return this.sortViews(rows.map((row) => this.toView(row)));
  }

  async create(input: CreateAccountInput): Promise<AccountView> {
    const name = this.normalizeName(input.name);
    const kind = this.requireKind(input.kind);
    const role = this.requireRole(input.role);
    const parent = await this.resolveParent(input.parentId ?? null);
    const currency = await this.resolveCurrency(input.currencyId ?? null);
    await this.assertUniqueName(name, parent?.id ?? null);

    try {
      const saved = await this.accounts.save(
        this.accounts.create({
          name,
          kind,
          role,
          parent,
          currency,
        }),
      );
      return this.toView(await this.requireById(saved.id));
    } catch (error) {
      this.rethrowWriteError(error, name);
    }
  }

  async update(id: string, input: UpdateAccountInput): Promise<AccountView> {
    const row = await this.requireById(id);
    let touched = false;

    if (input.name !== undefined) {
      const name = this.normalizeName(input.name);
      if (name !== row.name) {
        row.name = name;
        touched = true;
      }
    }

    if (input.kind !== undefined) {
      const kind = this.requireKind(input.kind);
      if (kind !== row.kind) {
        row.kind = kind;
        touched = true;
      }
    }

    if (input.role !== undefined) {
      const role = this.requireRole(input.role);
      if (role !== row.role) {
        row.role = role;
        touched = true;
      }
    }

    if (input.parentId !== undefined) {
      const parent = await this.resolveParent(input.parentId, row.id);
      if ((row.parent?.id ?? null) !== (parent?.id ?? null)) {
        row.parent = parent;
        touched = true;
      }
    }

    if (input.currencyId !== undefined) {
      const currency = await this.resolveCurrency(input.currencyId);
      if ((row.currency?.id ?? null) !== (currency?.id ?? null)) {
        // Cambiar la moneda dejaría mal puesto el `quantity` de sus líneas.
        const used = await this.accounts.manager.exists(Line, {
          where: { account: { id: row.id } },
        });
        if (used) {
          throw new ConflictException(
            `No se puede cambiar la moneda de ${row.name}: ya tiene movimientos`,
          );
        }
        row.currency = currency;
        touched = true;
      }
    }

    const parentId = row.parent?.id ?? null;
    await this.assertUniqueName(row.name, parentId, row.id);

    if (!touched) {
      return this.toView(row);
    }

    try {
      await this.accounts.save(row);
      return this.toView(await this.requireById(row.id));
    } catch (error) {
      this.rethrowWriteError(error, row.name);
    }
  }

  async remove(id: string): Promise<void> {
    const row = await this.requireById(id);
    const children = await this.accounts.count({
      where: { parent: { id: row.id } },
    });
    if (children > 0) {
      throw new ConflictException(
        `No se puede eliminar ${row.name}: tiene cuentas hijas`,
      );
    }

    try {
      await this.accounts.remove(row);
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const code = (
          error as QueryFailedError & { driverError?: { code?: string } }
        ).driverError?.code;
        if (code === '23503') {
          throw new ConflictException(
            `No se puede eliminar ${row.name}: está en uso en movimientos u otros registros`,
          );
        }
      }
      throw error;
    }
  }

  private async requireById(id: string): Promise<Account> {
    const row = await this.accounts.findOne({
      where: { id },
      relations: { parent: true, currency: true },
    });
    if (!row) {
      throw new NotFoundException('Cuenta no encontrada');
    }
    return row;
  }

  private async resolveParent(
    parentId: string | null,
    currentId?: string,
  ): Promise<Account | null> {
    if (parentId === null || parentId === undefined || parentId === '') {
      return null;
    }
    if (typeof parentId !== 'string') {
      throw new BadRequestException('La sección padre no es válida');
    }
    if (currentId && parentId === currentId) {
      throw new BadRequestException(
        'Una cuenta no puede ser padre de sí misma',
      );
    }

    const parent = await this.accounts.findOne({
      where: { id: parentId },
      relations: { parent: true },
    });
    if (!parent) {
      throw new NotFoundException('La sección padre no existe');
    }

    if (currentId) {
      let cursor: Account | null = parent;
      while (cursor) {
        if (cursor.id === currentId) {
          throw new BadRequestException(
            'No se puede mover una cuenta dentro de sus propias hijas',
          );
        }
        if (!cursor.parent) {
          break;
        }
        cursor = await this.accounts.findOne({
          where: { id: cursor.parent.id },
          relations: { parent: true },
        });
      }
    }

    return parent;
  }

  private async resolveCurrency(
    currencyId: string | null,
  ): Promise<Currency | null> {
    if (currencyId === null || currencyId === undefined || currencyId === '') {
      return null;
    }
    if (typeof currencyId !== 'string') {
      throw new BadRequestException('La moneda no es válida');
    }
    const currency = await this.currencies.findOne({
      where: { id: currencyId },
    });
    if (!currency) {
      throw new NotFoundException('La moneda no existe');
    }
    return currency;
  }

  private async assertUniqueName(
    name: string,
    parentId: string | null,
    currentId?: string,
  ): Promise<void> {
    const clash = await this.accounts.findOne({
      where: {
        name,
        parent: parentId ? { id: parentId } : IsNull(),
      },
    });
    if (clash && clash.id !== currentId) {
      throw new ConflictException(`Ya existe la cuenta ${name} en esa sección`);
    }
  }

  private normalizeName(raw: string): string {
    if (typeof raw !== 'string' || !raw.trim()) {
      throw new BadRequestException('El nombre es obligatorio');
    }
    const name = raw.trim();
    if (name.length > 160) {
      throw new BadRequestException(
        'El nombre no puede superar 160 caracteres',
      );
    }
    return name;
  }

  private requireKind(raw: unknown): AccountKind {
    if (
      raw !== AccountKind.Asset &&
      raw !== AccountKind.Liability &&
      raw !== AccountKind.Income &&
      raw !== AccountKind.Expense &&
      raw !== AccountKind.Equity
    ) {
      throw new BadRequestException(
        'El tipo debe ser asset, liability, income, expense o equity',
      );
    }
    return raw;
  }

  private requireRole(raw: unknown): AccountRole {
    if (
      raw !== AccountRole.Cash &&
      raw !== AccountRole.CreditCard &&
      raw !== AccountRole.Custody &&
      raw !== AccountRole.Receivable &&
      raw !== AccountRole.Investment &&
      raw !== AccountRole.Category &&
      raw !== AccountRole.FxGain &&
      raw !== AccountRole.FxLoss &&
      raw !== AccountRole.ReconciliationDiff &&
      raw !== AccountRole.Opening
    ) {
      throw new BadRequestException('El rol no es válido');
    }
    return raw;
  }

  private toView(row: Account): AccountView {
    return {
      id: row.id,
      name: row.name,
      kind: row.kind,
      role: row.role,
      parentId: row.parent?.id ?? null,
      parent: row.parent?.name ?? null,
      currencyId: row.currency?.id ?? null,
      currency: row.currency?.code ?? null,
    };
  }

  private sortViews(views: AccountView[]): AccountView[] {
    const ranks = sheetAccountRank();
    return views.sort((left, right) => {
      const leftRank =
        ranks.get(accountRankKey(left.name, left.parent)) ??
        Number.MAX_SAFE_INTEGER;
      const rightRank =
        ranks.get(accountRankKey(right.name, right.parent)) ??
        Number.MAX_SAFE_INTEGER;
      if (leftRank !== rightRank) {
        return leftRank - rightRank;
      }
      return left.name.localeCompare(right.name, 'es');
    });
  }

  private rethrowWriteError(error: unknown, name: string): never {
    if (error instanceof QueryFailedError) {
      const driverCode = (
        error as QueryFailedError & { driverError?: { code?: string } }
      ).driverError?.code;
      if (driverCode === '23505') {
        throw new ConflictException(`Ya existe la cuenta ${name}`);
      }
    }
    throw error;
  }
}
