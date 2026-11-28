import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tag } from './tag.entity';
import { TransactionTag } from './transaction-tag.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Tag, TransactionTag])],
  exports: [TypeOrmModule],
})
export class TagsModule {}
