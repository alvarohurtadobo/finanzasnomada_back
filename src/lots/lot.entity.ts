import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Account } from '../accounts/account.entity';
import { Currency } from '../currencies/currency.entity';

@Entity('lots')
@Check('lots_quantity_open_non_negative', '"quantity_open" >= 0')
@Check('lots_cost_amount_positive', '"cost_amount" > 0')
export class Lot {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Account, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'account_id' })
  account: Account;

  @ManyToOne(() => Currency, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'currency_id' })
  currency: Currency;

  @ManyToOne(() => Currency, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'cost_currency_id' })
  costCurrency: Currency;

  @Column({ type: 'date' })
  openedOn: string;

  @Column({ type: 'numeric' })
  quantityOpen: string;

  @Column({ type: 'numeric' })
  costAmount: string;
}
