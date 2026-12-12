import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FxRate } from '../fx-rates/fx-rate.entity';
import { Currency, CurrencyKind } from './currency.entity';

const CURRENCIES: Array<{
  code: string;
  name: string;
  kind: CurrencyKind;
  isPresentation: boolean;
}> = [
  {
    code: 'USD',
    name: 'Dólar estadounidense',
    kind: CurrencyKind.Fiat,
    isPresentation: true,
  },
  { code: 'EUR', name: 'Euro', kind: CurrencyKind.Fiat, isPresentation: false },
  {
    code: 'BTC',
    name: 'Bitcoin',
    kind: CurrencyKind.Crypto,
    isPresentation: false,
  },
  {
    code: 'USDT',
    name: 'USDT',
    kind: CurrencyKind.Crypto,
    isPresentation: false,
  },
];

const USD_RATE_DAY = '2026-01-07';

@Injectable()
export class CurrenciesSeed implements OnModuleInit {
  constructor(
    @InjectRepository(Currency)
    private readonly currencies: Repository<Currency>,
    @InjectRepository(FxRate)
    private readonly fxRates: Repository<FxRate>,
  ) {}

  async onModuleInit(): Promise<void> {
    for (const spec of CURRENCIES) {
      await this.ensureCurrency(spec);
    }
    await this.ensureUsdIdentityRate();
  }

  private async ensureCurrency(
    spec: (typeof CURRENCIES)[number],
  ): Promise<void> {
    const existing = await this.currencies.findOne({
      where: { code: spec.code },
    });
    if (!existing) {
      await this.currencies.save(this.currencies.create(spec));
      return;
    }

    let changed = false;
    if (existing.name !== spec.name) {
      existing.name = spec.name;
      changed = true;
    }
    if (existing.kind !== spec.kind) {
      existing.kind = spec.kind;
      changed = true;
    }
    if (spec.isPresentation && !existing.isPresentation) {
      existing.isPresentation = true;
      changed = true;
    }
    if (changed) {
      await this.currencies.save(existing);
    }
  }

  private async ensureUsdIdentityRate(): Promise<void> {
    const usd = await this.currencies.findOne({ where: { code: 'USD' } });
    if (!usd) {
      return;
    }
    const existing = await this.fxRates.findOne({
      where: { currency: { id: usd.id }, quotedOn: USD_RATE_DAY },
    });
    if (existing) {
      return;
    }
    await this.fxRates.save(
      this.fxRates.create({
        currency: usd,
        quotedOn: USD_RATE_DAY,
        rateToUsd: '1',
      }),
    );
  }
}
