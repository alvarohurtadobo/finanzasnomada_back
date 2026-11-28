import { Controller, Get, HttpException, HttpStatus } from '@nestjs/common';
import { DataSource } from 'typeorm';

type HealthResponse = {
  ok: boolean;
  database: string | null;
};

@Controller()
export class AppController {
  constructor(private readonly dataSource: DataSource) {}

  @Get('health')
  async health(): Promise<HealthResponse> {
    try {
      await this.dataSource.query('SELECT 1');
      const name = this.dataSource.options.database;
      return {
        ok: true,
        database: typeof name === 'string' ? name : null,
      };
    } catch {
      throw new HttpException(
        { ok: false, database: null },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }
}
