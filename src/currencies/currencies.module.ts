import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FxRate } from '../fx-rates/fx-rate.entity';
import { CurrenciesController } from './currencies.controller';
import { CurrenciesSeed } from './currencies.seed';
import { CurrenciesService } from './currencies.service';
import { Currency } from './currency.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Currency, FxRate])],
  controllers: [CurrenciesController],
  providers: [CurrenciesService, CurrenciesSeed],
  exports: [TypeOrmModule],
})
export class CurrenciesModule {}
