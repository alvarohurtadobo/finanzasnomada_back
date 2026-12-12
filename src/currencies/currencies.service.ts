import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Currency } from './currency.entity';

export type CurrencyView = {
  id: string;
  code: string;
  name: string;
  kind: Currency['kind'];
  isPresentation: boolean;
};

@Injectable()
export class CurrenciesService {
  constructor(
    @InjectRepository(Currency)
    private readonly currencies: Repository<Currency>,
  ) {}

  async findAll(): Promise<CurrencyView[]> {
    const rows = await this.currencies.find({ order: { code: 'ASC' } });
    return rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      kind: row.kind,
      isPresentation: row.isPresentation,
    }));
  }
}
