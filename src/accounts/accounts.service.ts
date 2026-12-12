import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { accountRankKey, sheetAccountRank } from '../catalog/sheet-accounts';
import { Account } from './account.entity';

export type AccountView = {
  id: string;
  name: string;
  kind: Account['kind'];
  role: Account['role'];
  parentId: string | null;
  parent: string | null;
  currency: string | null;
};

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private readonly accounts: Repository<Account>,
  ) {}

  async findAll(): Promise<AccountView[]> {
    const rows = await this.accounts.find({
      relations: { parent: true, currency: true },
    });
    const ranks = sheetAccountRank();
    return rows
      .map((row) => ({
        id: row.id,
        name: row.name,
        kind: row.kind,
        role: row.role,
        parentId: row.parent?.id ?? null,
        parent: row.parent?.name ?? null,
        currency: row.currency?.code ?? null,
      }))
      .sort((left, right) => {
        const leftRank =
          ranks.get(accountRankKey(left.name, left.parent)) ??
          Number.MAX_SAFE_INTEGER;
        const rightRank =
          ranks.get(accountRankKey(right.name, right.parent)) ??
          Number.MAX_SAFE_INTEGER;
        if (leftRank !== rightRank) {
          return leftRank - rightRank;
        }
        return left.name.localeCompare(right.name, 'es');
      });
  }
}
