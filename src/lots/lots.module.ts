import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Lot } from './lot.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Lot])],
  exports: [TypeOrmModule],
})
export class LotsModule {}
