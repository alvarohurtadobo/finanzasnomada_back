import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CurrenciesModule } from '../currencies/currencies.module';
import { Currency } from '../currencies/currency.entity';
import { Account } from './account.entity';
import { AccountsController } from './accounts.controller';
import { AccountsSeed } from './accounts.seed';
import { AccountsService } from './accounts.service';

@Module({
  imports: [CurrenciesModule, TypeOrmModule.forFeature([Account, Currency])],
  controllers: [AccountsController],
  providers: [AccountsService, AccountsSeed],
  exports: [TypeOrmModule],
})
export class AccountsModule {}
