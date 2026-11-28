import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Currency, CurrencyKind } from './currency.entity';

@Injectable()
export class CurrenciesSeed implements OnModuleInit {
  constructor(
    @InjectRepository(Currency)
    private readonly currencies: Repository<Currency>,
  ) {}

  async onModuleInit(): Promise<void> {
    const existing = await this.currencies.findOne({ where: { code: 'USD' } });
    if (existing) {
      return;
    }

    await this.currencies.save(
      this.currencies.create({
        code: 'USD',
        name: 'Dólar estadounidense',
        kind: CurrencyKind.Fiat,
        isPresentation: true,
      }),
    );
  }
}
