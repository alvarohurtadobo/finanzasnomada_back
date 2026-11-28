import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Counterparty } from './counterparty.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Counterparty])],
  exports: [TypeOrmModule],
})
export class CounterpartiesModule {}
