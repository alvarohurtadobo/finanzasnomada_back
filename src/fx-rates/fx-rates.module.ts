import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FxRate } from './fx-rate.entity';

@Module({
  imports: [TypeOrmModule.forFeature([FxRate])],
  exports: [TypeOrmModule],
})
export class FxRatesModule {}
