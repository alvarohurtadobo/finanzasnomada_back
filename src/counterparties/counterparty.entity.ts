import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export enum CounterpartyKind {
  Person = 'person',
  Friend = 'friend',
  Family = 'family',
}

@Entity('counterparties')
export class Counterparty {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({
    type: 'enum',
    enum: CounterpartyKind,
    enumName: 'counterparty_kind',
  })
  kind: CounterpartyKind;
}
