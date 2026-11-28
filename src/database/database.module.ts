import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService): TypeOrmModuleOptions => {
        const port = Number(config.get<string>('DB_PORT') ?? '5432');
        return {
          type: 'postgres',
          host: config.get<string>('DB_HOST') ?? '127.0.0.1',
          port: Number.isInteger(port) ? port : 5432,
          username: config.get<string>('DB_USER') ?? 'postgres',
          password: config.get<string>('DB_PASSWORD') ?? '',
          database: config.get<string>('DB_NAME') ?? 'finanzasnomada',
          autoLoadEntities: true,
          synchronize: config.get<string>('NODE_ENV') === 'development',
          namingStrategy: new SnakeNamingStrategy(),
          retryAttempts: 2,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
