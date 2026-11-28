import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Currency } from '../currencies/currency.entity';

export enum AccountKind {
  Asset = 'asset',
  Liability = 'liability',
  Income = 'income',
  Expense = 'expense',
  Equity = 'equity',
}

export enum AccountRole {
  Cash = 'cash',
  CreditCard = 'credit_card',
  Custody = 'custody',
  Receivable = 'receivable',
  Investment = 'investment',
  Category = 'category',
  FxGain = 'fx_gain',
  FxLoss = 'fx_loss',
  ReconciliationDiff = 'reconciliation_diff',
  Opening = 'opening',
}

@Entity('accounts')
export class Account {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Account, (account) => account.children, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'parent_id' })
  parent: Account | null;

  @OneToMany(() => Account, (account) => account.parent)
  children: Account[];

  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'enum', enum: AccountKind, enumName: 'account_kind' })
  kind: AccountKind;

  @ManyToOne(() => Currency, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'currency_id' })
  currency: Currency | null;

  @Column({ type: 'enum', enum: AccountRole, enumName: 'account_role' })
  role: AccountRole;
}
