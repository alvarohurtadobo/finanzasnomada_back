import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { SheetAccount, SHEET_ACCOUNTS } from '../catalog/sheet-accounts';
import { Currency } from '../currencies/currency.entity';
import { Account } from './account.entity';

@Injectable()
export class AccountsSeed implements OnModuleInit {
  constructor(
    @InjectRepository(Account)
    private readonly accounts: Repository<Account>,
    @InjectRepository(Currency)
    private readonly currencies: Repository<Currency>,
  ) {}

  async onModuleInit(): Promise<void> {
    const byCode = new Map<string, Currency>();
    for (const currency of await this.currencies.find()) {
      byCode.set(currency.code, currency);
    }
    for (const node of SHEET_ACCOUNTS) {
      await this.ensure(node, null, byCode);
    }
  }

  private async ensure(
    node: SheetAccount,
    parent: Account | null,
    byCode: Map<string, Currency>,
  ): Promise<void> {
    const currency = node.currencyCode
      ? (byCode.get(node.currencyCode) ?? null)
      : null;
    const existing = await this.accounts.findOne({
      where: {
        name: node.name,
        parent: parent ? { id: parent.id } : IsNull(),
      },
      relations: { parent: true, currency: true },
    });

    const saved = existing
      ? await this.align(existing, node, parent, currency)
      : await this.accounts.save(
          this.accounts.create({
            name: node.name,
            kind: node.kind,
            role: node.role,
            parent,
            currency,
          }),
        );

    for (const child of node.children ?? []) {
      await this.ensure(child, saved, byCode);
    }
  }

  private async align(
    existing: Account,
    node: SheetAccount,
    parent: Account | null,
    currency: Currency | null,
  ): Promise<Account> {
    let changed = false;
    if (existing.kind !== node.kind) {
      existing.kind = node.kind;
      changed = true;
    }
    if (existing.role !== node.role) {
      existing.role = node.role;
      changed = true;
    }
    if ((existing.currency?.id ?? null) !== (currency?.id ?? null)) {
      existing.currency = currency;
      changed = true;
    }
    if ((existing.parent?.id ?? null) !== (parent?.id ?? null)) {
      existing.parent = parent;
      changed = true;
    }
    if (!changed) {
      return existing;
    }
    return this.accounts.save(existing);
  }
}
