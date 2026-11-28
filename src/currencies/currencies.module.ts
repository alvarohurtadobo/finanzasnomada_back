import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CurrenciesSeed } from './currencies.seed';
import { Currency } from './currency.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Currency])],
  providers: [CurrenciesSeed],
  exports: [TypeOrmModule],
})
export class CurrenciesModule {}
