import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Currency } from '../currencies/currency.entity';
import { FxRate } from './fx-rate.entity';

export type FxRateView = {
  id: string;
  currencyId: string;
  currency: string;
  isPresentation: boolean;
  quotedOn: string;
  rateToUsd: string;
};

export class FxRateInput {
  currencyId: string;
  quotedOn: string;
  rateToUsd: string | number;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DECIMAL_RE = /^\d{1,20}(\.\d{1,18})?$/;

/**
 * `rateToUsd` es cuántos USD vale 1 unidad de la moneda en la fecha indicada.
 * La moneda de presentación (USD) siempre vale 1.
 */
@Injectable()
export class FxRatesService {
  constructor(
    @InjectRepository(FxRate)
    private readonly rates: Repository<FxRate>,
    @InjectRepository(Currency)
    private readonly currencies: Repository<Currency>,
  ) {}

  async findAll(): Promise<FxRateView[]> {
    const rows = await this.rates.find({
      relations: { currency: true },
      order: { quotedOn: 'DESC', currency: { code: 'ASC' } },
    });
    return rows.map((row) => this.toView(row));
  }

  async create(input: FxRateInput): Promise<FxRateView> {
    const parsed = this.parse(input);
    const currency = await this.requireCurrency(parsed.currencyId);
    await this.assertUnique(currency, parsed.quotedOn);
    try {
      const saved = await this.rates.save(
        this.rates.create({
          currency,
          quotedOn: parsed.quotedOn,
          rateToUsd: parsed.rateToUsd,
        }),
      );
      return this.toView(await this.requireById(saved.id));
    } catch (error) {
      this.rethrowWriteError(error, currency, parsed.quotedOn);
    }
  }

  async update(id: string, input: FxRateInput): Promise<FxRateView> {
    const row = await this.requireById(id);
    const parsed = this.parse(input);
    const currency = await this.requireCurrency(parsed.currencyId);
    await this.assertUnique(currency, parsed.quotedOn, row.id);
    row.currency = currency;
    row.quotedOn = parsed.quotedOn;
    row.rateToUsd = parsed.rateToUsd;
    try {
      await this.rates.save(row);
      return this.toView(await this.requireById(row.id));
    } catch (error) {
      this.rethrowWriteError(error, currency, parsed.quotedOn);
    }
  }

  async remove(id: string): Promise<void> {
    const row = await this.requireById(id);
    if (row.currency.isPresentation) {
      throw new BadRequestException(
        `${row.currency.code} es la moneda de presentación y su tasa no se elimina`,
      );
    }
    await this.rates.remove(row);
  }

  private parse(input: FxRateInput): FxRateInput & { rateToUsd: string } {
    if (!input || typeof input !== 'object') {
      throw new BadRequestException('Faltan los datos de la tasa');
    }
    if (
      typeof input.currencyId !== 'string' ||
      !UUID_RE.test(input.currencyId)
    ) {
      throw new BadRequestException('La moneda es obligatoria');
    }
    if (
      typeof input.quotedOn !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(input.quotedOn)
    ) {
      throw new BadRequestException('La fecha debe tener formato AAAA-MM-DD');
    }
    const date = new Date(`${input.quotedOn}T00:00:00Z`);
    if (
      Number.isNaN(date.getTime()) ||
      !date.toISOString().startsWith(input.quotedOn)
    ) {
      throw new BadRequestException('La fecha debe tener formato AAAA-MM-DD');
    }
    const raw = input.rateToUsd;
    const text =
      typeof raw === 'number' && Number.isFinite(raw)
        ? String(raw)
        : typeof raw === 'string'
          ? raw.trim().replace(',', '.')
          : '';
    if (!DECIMAL_RE.test(text) || !/[1-9]/.test(text)) {
      throw new BadRequestException(
        'La tasa debe ser un número mayor que cero',
      );
    }
    return {
      currencyId: input.currencyId.toLowerCase(),
      quotedOn: input.quotedOn,
      rateToUsd: text,
    };
  }

  private async requireCurrency(id: string): Promise<Currency> {
    const currency = await this.currencies.findOne({ where: { id } });
    if (!currency) {
      throw new NotFoundException('La moneda no existe');
    }
    return currency;
  }

  private async requireById(id: string): Promise<FxRate> {
    const row = await this.rates.findOne({
      where: { id },
      relations: { currency: true },
    });
    if (!row) {
      throw new NotFoundException('Tasa no encontrada');
    }
    return row;
  }

  private async assertUnique(
    currency: Currency,
    quotedOn: string,
    currentId?: string,
  ): Promise<void> {
    if (currency.isPresentation) {
      throw new BadRequestException(
        `${currency.code} es la moneda de presentación y su tasa siempre es 1`,
      );
    }
    const clash = await this.rates.findOne({
      where: { currency: { id: currency.id }, quotedOn },
    });
    if (clash && clash.id !== currentId) {
      throw new ConflictException(
        `Ya existe una tasa de ${currency.code} para el ${quotedOn}`,
      );
    }
  }

  private asDate(value: string | Date): string {
    if (value instanceof Date) {
      return value.toISOString().slice(0, 10);
    }
    return value.slice(0, 10);
  }

  private toView(row: FxRate): FxRateView {
    return {
      id: row.id,
      currencyId: row.currency.id,
      currency: row.currency.code,
      isPresentation: row.currency.isPresentation,
      quotedOn: this.asDate(row.quotedOn),
      rateToUsd: row.rateToUsd,
    };
  }

  private rethrowWriteError(
    error: unknown,
    currency: Currency,
    quotedOn: string,
  ): never {
    if (error instanceof QueryFailedError) {
      const code = (error.driverError as { code?: string }).code;
      if (code === '23505') {
        throw new ConflictException(
          `Ya existe una tasa de ${currency.code} para el ${quotedOn}`,
        );
      }
    }
    throw error;
  }
}
