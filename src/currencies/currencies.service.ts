import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Currency, CurrencyKind } from './currency.entity';

export type CurrencyView = {
  id: string;
  code: string;
  name: string;
  kind: Currency['kind'];
  isPresentation: boolean;
};

export class CreateCurrencyInput {
  code: string;
  name: string;
  kind: CurrencyKind;
}

export class UpdateCurrencyInput {
  code?: string;
  name?: string;
  kind?: CurrencyKind;
}

@Injectable()
export class CurrenciesService {
  constructor(
    @InjectRepository(Currency)
    private readonly currencies: Repository<Currency>,
  ) {}

  async findAll(): Promise<CurrencyView[]> {
    const rows = await this.currencies.find({ order: { code: 'ASC' } });
    return rows.map((row) => this.toView(row));
  }

  async create(input: CreateCurrencyInput): Promise<CurrencyView> {
    const code = this.normalizeCode(input.code);
    const name = this.normalizeName(input.name);
    const kind = this.requireKind(input.kind);

    const existing = await this.currencies.findOne({ where: { code } });
    if (existing) {
      throw new ConflictException(`Ya existe la moneda ${code}`);
    }

    try {
      const saved = await this.currencies.save(
        this.currencies.create({
          code,
          name,
          kind,
          isPresentation: false,
        }),
      );
      return this.toView(saved);
    } catch (error) {
      this.rethrowWriteError(error, code);
    }
  }

  async update(id: string, input: UpdateCurrencyInput): Promise<CurrencyView> {
    const row = await this.requireById(id);
    let touched = false;

    if (input.code !== undefined) {
      const code = this.normalizeCode(input.code);
      if (code !== row.code) {
        const clash = await this.currencies.findOne({ where: { code } });
        if (clash && clash.id !== row.id) {
          throw new ConflictException(`Ya existe la moneda ${code}`);
        }
        row.code = code;
        touched = true;
      }
    }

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

    if (!touched) {
      return this.toView(row);
    }

    try {
      return this.toView(await this.currencies.save(row));
    } catch (error) {
      this.rethrowWriteError(error, row.code);
    }
  }

  async remove(id: string): Promise<void> {
    const row = await this.requireById(id);

    if (row.isPresentation) {
      throw new BadRequestException(
        'No se puede eliminar la moneda de presentación (USD)',
      );
    }

    const total = await this.currencies.count();
    if (total <= 1) {
      throw new BadRequestException('Debe quedar al menos una moneda');
    }

    try {
      await this.currencies.remove(row);
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const code = (
          error as QueryFailedError & { driverError?: { code?: string } }
        ).driverError?.code;
        if (code === '23503') {
          throw new ConflictException(
            `No se puede eliminar ${row.code}: está en uso en cuentas, tasas u otros registros`,
          );
        }
      }
      throw error;
    }
  }

  private async requireById(id: string): Promise<Currency> {
    const row = await this.currencies.findOne({ where: { id } });
    if (!row) {
      throw new NotFoundException('Moneda no encontrada');
    }
    return row;
  }

  private normalizeCode(raw: string): string {
    if (typeof raw !== 'string' || !raw.trim()) {
      throw new BadRequestException('El código es obligatorio');
    }
    const code = raw.trim().toUpperCase();
    if (code.length > 16) {
      throw new BadRequestException('El código no puede superar 16 caracteres');
    }
    if (!/^[A-Z0-9._-]+$/.test(code)) {
      throw new BadRequestException(
        'El código solo admite letras, números, punto, guion y guion bajo',
      );
    }
    return code;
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

  private requireKind(raw: unknown): CurrencyKind {
    if (
      raw !== CurrencyKind.Fiat &&
      raw !== CurrencyKind.Crypto &&
      raw !== CurrencyKind.Security
    ) {
      throw new BadRequestException(
        'La clase debe ser fiat, crypto o security',
      );
    }
    return raw;
  }

  private toView(row: Currency): CurrencyView {
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      kind: row.kind,
      isPresentation: row.isPresentation,
    };
  }

  private rethrowWriteError(error: unknown, code: string): never {
    if (error instanceof QueryFailedError) {
      const driverCode = (
        error as QueryFailedError & { driverError?: { code?: string } }
      ).driverError?.code;
      if (driverCode === '23505') {
        throw new ConflictException(`Ya existe la moneda ${code}`);
      }
    }
    throw error;
  }
}
