import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { AppController } from './app.controller';

describe('AppController', () => {
  async function createController(dataSource: {
    query: () => Promise<unknown>;
    options: { database?: unknown };
  }) {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [{ provide: DataSource, useValue: dataSource }],
    }).compile();

    return module.get(AppController);
  }

  it('informa la base cuando Postgres responde', async () => {
    const controller = await createController({
      query: () => Promise.resolve([{ '?column?': 1 }]),
      options: { database: 'finanzasnomada' },
    });

    await expect(controller.health()).resolves.toEqual({
      ok: true,
      database: 'finanzasnomada',
    });
  });

  it('responde no disponible cuando la consulta falla', async () => {
    const controller = await createController({
      query: () => Promise.reject(new Error('conexion cerrada')),
      options: { database: 'finanzasnomada' },
    });

    await expect(controller.health()).rejects.toMatchObject({
      status: 503,
      response: { ok: false, database: null },
    });
  });
});
