import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Currency } from '../currencies/currency.entity';
import { FxRate } from './fx-rate.entity';
import { FxRatesController } from './fx-rates.controller';
import { FxRatesService } from './fx-rates.service';

@Module({
  imports: [TypeOrmModule.forFeature([FxRate, Currency])],
  controllers: [FxRatesController],
  providers: [FxRatesService],
  exports: [TypeOrmModule],
})
export class FxRatesModule {}
