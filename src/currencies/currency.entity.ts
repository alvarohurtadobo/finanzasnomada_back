import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export enum CurrencyKind {
  Fiat = 'fiat',
  Crypto = 'crypto',
  Security = 'security',
}

@Entity('currencies')
@Index('currencies_single_presentation', ['isPresentation'], {
  unique: true,
  where: '"is_presentation" = true',
})
export class Currency {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 16, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'enum', enum: CurrencyKind, enumName: 'currency_kind' })
  kind: CurrencyKind;

  @Column({ default: false })
  isPresentation: boolean;
}
