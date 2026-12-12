import { Injectable, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';

/**
 * Reglas de una transacción `posted`, comprobadas por Postgres al hacer COMMIT:
 * - tiene al menos dos líneas;
 * - la suma de débitos es igual a la de créditos, en la moneda de la transacción;
 * - una línea lleva `quantity` solo si su cuenta tiene otra moneda, y en ese caso la lleva siempre.
 *
 * Son triggers de restricción diferidos: dentro de una transacción de base se pueden
 * insertar la cabecera y sus líneas en cualquier orden. `synchronize` no crea triggers,
 * por eso se instalan aquí al arrancar. Es idempotente.
 */
const BALANCE_SQL = `
CREATE OR REPLACE FUNCTION check_posted_transaction(tx_id uuid) RETURNS void
LANGUAGE plpgsql AS $fn$
DECLARE
  tx_status transaction_status;
  tx_currency uuid;
  line_count integer;
  debits numeric;
  credits numeric;
  bad_quantity integer;
BEGIN
  SELECT status, currency_id INTO tx_status, tx_currency
    FROM transactions WHERE id = tx_id;
  IF NOT FOUND OR tx_status <> 'posted' THEN
    RETURN;
  END IF;

  SELECT count(*),
         coalesce(sum(amount) FILTER (WHERE side = 'debit'), 0),
         coalesce(sum(amount) FILTER (WHERE side = 'credit'), 0)
    INTO line_count, debits, credits
    FROM lines WHERE transaction_id = tx_id;

  IF line_count < 2 THEN
    RAISE EXCEPTION 'La transacción % está posted y tiene % línea(s); necesita al menos 2', tx_id, line_count
      USING ERRCODE = 'check_violation', CONSTRAINT = 'lines_balanced';
  END IF;

  IF debits <> credits THEN
    RAISE EXCEPTION 'La transacción % no cuadra: débitos %, créditos %', tx_id, debits, credits
      USING ERRCODE = 'check_violation', CONSTRAINT = 'lines_balanced';
  END IF;

  SELECT count(*) INTO bad_quantity
    FROM lines l JOIN accounts a ON a.id = l.account_id
   WHERE l.transaction_id = tx_id
     AND (
       (a.currency_id IS NOT NULL AND a.currency_id <> tx_currency AND l.quantity IS NULL)
       OR ((a.currency_id IS NULL OR a.currency_id = tx_currency) AND l.quantity IS NOT NULL)
     );

  IF bad_quantity > 0 THEN
    RAISE EXCEPTION 'La transacción % tiene % línea(s) con quantity mal puesta: va solo, y siempre, cuando la cuenta tiene otra moneda', tx_id, bad_quantity
      USING ERRCODE = 'check_violation', CONSTRAINT = 'lines_quantity_currency';
  END IF;
END
$fn$;

CREATE OR REPLACE FUNCTION check_posted_transaction_trigger() RETURNS trigger
LANGUAGE plpgsql AS $fn$
BEGIN
  IF TG_TABLE_NAME = 'transactions' THEN
    PERFORM check_posted_transaction(NEW.id);
  ELSE
    IF TG_OP IN ('UPDATE', 'DELETE') THEN
      PERFORM check_posted_transaction(OLD.transaction_id);
    END IF;
    IF TG_OP IN ('INSERT', 'UPDATE') THEN
      PERFORM check_posted_transaction(NEW.transaction_id);
    END IF;
  END IF;
  RETURN NULL;
END
$fn$;

DROP TRIGGER IF EXISTS lines_balanced ON lines;
CREATE CONSTRAINT TRIGGER lines_balanced
  AFTER INSERT OR UPDATE OR DELETE ON lines
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION check_posted_transaction_trigger();

DROP TRIGGER IF EXISTS transactions_balanced ON transactions;
CREATE CONSTRAINT TRIGGER transactions_balanced
  AFTER INSERT OR UPDATE ON transactions
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION check_posted_transaction_trigger();
`;

@Injectable()
export class BalanceGuard implements OnModuleInit {
  constructor(private readonly dataSource: DataSource) {}

  async onModuleInit(): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.query(BALANCE_SQL);
    });
  }
}
