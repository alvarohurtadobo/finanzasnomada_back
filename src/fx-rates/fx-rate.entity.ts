import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Currency } from '../currencies/currency.entity';

@Entity('fx_rates')
@Unique('fx_rates_currency_quoted_on', ['currency', 'quotedOn'])
@Check('fx_rates_rate_positive', '"rate_to_usd" > 0')
export class FxRate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Currency, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'currency_id' })
  currency: Currency;

  @Column({ type: 'date' })
  quotedOn: string;

  @Column({ type: 'numeric' })
  rateToUsd: string;
}
