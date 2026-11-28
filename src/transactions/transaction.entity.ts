import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Counterparty } from '../counterparties/counterparty.entity';
import { Currency } from '../currencies/currency.entity';

export enum TransactionStatus {
  Pending = 'pending',
  Posted = 'posted',
  Skipped = 'skipped',
}

export enum TransactionRecurrence {
  None = 'none',
  Monthly = 'monthly',
  Yearly = 'yearly',
}

/**
 * En `pending`, el importe y la moneda viven en esta fila.
 * En `posted`, la moneda de cada pata la define la cuenta de la línea.
 * Los importes, cuando existen, son positivos. No hay tabla de commitments.
 */
@Entity('transactions')
@Check(
  'transactions_pending_has_money',
  `"status" <> 'pending' OR ("currency_id" IS NOT NULL AND "amount" IS NOT NULL)`,
)
@Check('transactions_amount_positive', `"amount" IS NULL OR "amount" > 0`)
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'date', nullable: true })
  occurredOn: string | null;

  @Column({ type: 'date', nullable: true })
  settledOn: string | null;

  @Column({ type: 'date', nullable: true })
  dueOn: string | null;

  @Column({ type: 'text', nullable: true })
  memo: string | null;

  @Column({
    type: 'enum',
    enum: TransactionStatus,
    enumName: 'transaction_status',
  })
  status: TransactionStatus;

  @Column({
    type: 'enum',
    enum: TransactionRecurrence,
    enumName: 'transaction_recurrence',
    default: TransactionRecurrence.None,
  })
  recurrence: TransactionRecurrence;

  @ManyToOne(() => Counterparty, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'counterparty_id' })
  counterparty: Counterparty | null;

  @ManyToOne(() => Currency, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'currency_id' })
  currency: Currency | null;

  @Column({ type: 'numeric', nullable: true })
  amount: string | null;
}
