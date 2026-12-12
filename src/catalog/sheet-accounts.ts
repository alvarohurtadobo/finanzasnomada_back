import { AccountKind, AccountRole } from '../accounts/account.entity';

export type SheetAccount = {
  name: string;
  kind: AccountKind;
  role: AccountRole;
  currencyCode?: string;
  children?: SheetAccount[];
};

const category = (
  name: string,
  kind: AccountKind,
  children?: SheetAccount[],
): SheetAccount => ({
  name,
  kind,
  role: AccountRole.Category,
  children,
});

const expense = (name: string, children?: SheetAccount[]): SheetAccount =>
  category(name, AccountKind.Expense, children);

const income = (name: string): SheetAccount =>
  category(name, AccountKind.Income);

const cash = (name: string, currencyCode: string): SheetAccount => ({
  name,
  kind: AccountKind.Asset,
  role: AccountRole.Cash,
  currencyCode,
});

/**
 * Nombres del archivo «Flujo de Caja USD».
 * Fuera del sheet, porque el modelo pide la cuenta de sistema y el archivo no la trae:
 * «Ganancia por tipo de cambio».
 * «Intereses» es una sola fila; el archivo no separa ganado y pagado, así que
 * esas dos cuelgan de esa fila.
 */
export const SHEET_ACCOUNTS: SheetAccount[] = [
  category('INGRESOS', AccountKind.Income, [
    {
      name: 'Inicial USD',
      kind: AccountKind.Equity,
      role: AccountRole.Opening,
      currencyCode: 'USD',
    },
    income('Salario'),
    income('Consultorías'),
    income('Otros'),
    income('Recuperar préstamos'),
    income('Crédito recibido efectivo'),
  ]),
  expense('DEUDAS', [
    expense('Préstamos a terceros'),
    expense('Pago de deudas'),
    expense('Pago de crédito'),
  ]),
  expense('GASTOS FINANCIEROS', [
    {
      name: 'Pérdida taza de cambio',
      kind: AccountKind.Expense,
      role: AccountRole.FxLoss,
    },
    {
      name: 'Ganancia por tipo de cambio',
      kind: AccountKind.Income,
      role: AccountRole.FxGain,
    },
    expense('Conversión de moneda'),
    expense('Intereses', [
      category('Interés ganado', AccountKind.Income),
      expense('Interés pagado'),
    ]),
    expense('Comisiones'),
    expense('IVA'),
    expense('IRPF'),
  ]),
  expense('ALIMENTACIÓN', [
    expense('Mercado'),
    expense('Desayuno'),
    expense('Almuerzo'),
    expense('Cena'),
    expense('Refresco'),
  ]),
  expense('VIVIENDA', [
    expense('Alquiler'),
    expense('Agua'),
    expense('Electricidad (Luz)'),
    expense('Internet'),
    expense('Celular'),
    expense('Netflix y Spotify'),
    expense('Gas'),
    expense('Muebles'),
    expense('Utensilios domésticos'),
    expense('Artículos de limpieza del hogar'),
    expense('Seguridad social'),
    expense('Impuestos'),
    expense('Construcción y arreglos'),
  ]),
  expense('VESTUARIO', [
    expense('Vestuario'),
    expense('Peluquería'),
    expense('Ropa de casa'),
  ]),
  expense('SALUD', [
    expense('Gimnasio y Deporte'),
    expense('Eventos Gay'),
    expense('Medicamentos'),
    expense('Insumos varios'),
  ]),
  expense('INVERSION', [
    expense('Instrucción y enseñanza'),
    expense('Trámites y administrativos'),
    expense('Emprendimientos'),
    expense('Servicios y suscripciones'),
    expense('Voluntariado'),
    expense('Compra cripto'),
  ]),
  expense('ESPARCIMIENTO', [
    expense('Membresías'),
    expense('Familia'),
    expense('Citas'),
    expense('Amigos'),
    expense('Confraternizaciones'),
    expense('Eventos y servicios'),
  ]),
  expense('TRANSPORTE', [
    expense('Transporte público'),
    expense('Uber/Taxi'),
    expense('Bicicleta'),
  ]),
  expense('VIAJES', [
    expense('Buses entre ciudad'),
    expense('Herramientas'),
    expense('Vuelos'),
    expense('Trámites'),
    expense('Seguros de viaje'),
    expense('Airbnb y alojamiento'),
  ]),
  expense('OTROS GASTOS', [
    expense('Caja Chica'),
    expense('Compra USDT para familia'),
    expense('Venta USDT para gastos'),
    expense('Venta Cripto'),
    expense('Otros'),
  ]),
  category('CONFIRMACION', AccountKind.Asset, [
    cash('EFECTIVO BOLIVIA', 'USD'),
    cash('EFECTIVO CONMIGO', 'USD'),
    cash('Bank of America', 'USD'),
    cash('Meru', 'USD'),
    cash('Skrill', 'USD'),
    cash('Binance USD', 'USD'),
    cash('Cold Storage USDT', 'USDT'),
    cash('Binance BTC', 'BTC'),
    cash('Binance Junk', 'USD'),
    cash('Dinero Madre', 'USD'),
    {
      name: 'Error',
      kind: AccountKind.Equity,
      role: AccountRole.ReconciliationDiff,
      currencyCode: 'USD',
    },
  ]),
];

export function sheetAccountRank(
  nodes: SheetAccount[] = SHEET_ACCOUNTS,
): Map<string, number> {
  const ranks = new Map<string, number>();
  let next = 0;
  const walk = (list: SheetAccount[], parent: string | null) => {
    for (const node of list) {
      ranks.set(`${parent ?? ''}\0${node.name}`, next);
      next += 1;
      if (node.children) {
        walk(node.children, node.name);
      }
    }
  };
  walk(nodes, null);
  return ranks;
}

export function accountRankKey(name: string, parent: string | null): string {
  return `${parent ?? ''}\0${name}`;
}
