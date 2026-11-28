import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Line } from './line.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Line])],
  exports: [TypeOrmModule],
})
export class LinesModule {}
