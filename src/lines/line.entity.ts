import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Account } from '../accounts/account.entity';
import { Transaction } from '../transactions/transaction.entity';

export enum LineSide {
  Debit = 'debit',
  Credit = 'credit',
}

/**
 * Una pata del asiento. `amount` es el valor en la moneda de la transacción,
 * siempre positivo; `side` dice si va al debe o al haber.
 * `quantity` son las unidades en la moneda de la cuenta (por ejemplo 0.001 BTC)
 * y solo existe cuando esa moneda no es la de la transacción.
 * Que el asiento cuadre lo garantiza la base: ver `balance.guard.ts`.
 */
@Entity('lines')
@Check('lines_amount_positive', '"amount" > 0')
@Check('lines_quantity_positive', '"quantity" IS NULL OR "quantity" > 0')
export class Line {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Transaction, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'transaction_id' })
  transaction: Transaction;

  @ManyToOne(() => Account, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'account_id' })
  account: Account;

  @Column({ type: 'enum', enum: LineSide, enumName: 'line_side' })
  side: LineSide;

  @Column({ type: 'numeric' })
  amount: string;

  @Column({ type: 'numeric', nullable: true })
  quantity: string | null;
}
