import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Transaction } from '../transactions/transaction.entity';
import { Tag } from './tag.entity';

@Entity('transaction_tags')
export class TransactionTag {
  @PrimaryColumn({ name: 'transaction_id', type: 'uuid' })
  transactionId: string;

  @PrimaryColumn({ name: 'tag_id', type: 'uuid' })
  tagId: string;

  @ManyToOne(() => Transaction, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'transaction_id' })
  transaction: Transaction;

  @ManyToOne(() => Tag, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tag_id' })
  tag: Tag;
}
