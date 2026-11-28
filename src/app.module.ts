import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AccountsModule } from './accounts/accounts.module';
import { AppController } from './app.controller';
import { CounterpartiesModule } from './counterparties/counterparties.module';
import { CurrenciesModule } from './currencies/currencies.module';
import { DatabaseModule } from './database/database.module';
import { FxRatesModule } from './fx-rates/fx-rates.module';
import { LinesModule } from './lines/lines.module';
import { LotsModule } from './lots/lots.module';
import { ReconciliationsModule } from './reconciliations/reconciliations.module';
import { StaticModule } from './static/static.module';
import { TagsModule } from './tags/tags.module';
import { TransactionsModule } from './transactions/transactions.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    CurrenciesModule,
    AccountsModule,
    CounterpartiesModule,
    TransactionsModule,
    LinesModule,
    FxRatesModule,
    TagsModule,
    LotsModule,
    ReconciliationsModule,
    StaticModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
