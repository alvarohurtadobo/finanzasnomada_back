import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BalanceGuard } from './balance.guard';
import { Line } from './line.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Line])],
  providers: [BalanceGuard],
  exports: [TypeOrmModule],
})
export class LinesModule {}
