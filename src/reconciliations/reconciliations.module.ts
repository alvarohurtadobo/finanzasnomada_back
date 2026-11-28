import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reconciliation } from './reconciliation.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Reconciliation])],
  exports: [TypeOrmModule],
})
export class ReconciliationsModule {}
