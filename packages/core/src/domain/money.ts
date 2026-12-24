/** Valores monetários são sempre inteiros em centavos para evitar erro de ponto flutuante. */
export type Cents = number;

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

/** Formata centavos para apresentação em reais, sem usar float nas regras de negócio. */
export function formatBRL(cents: Cents): string {
  return brlFormatter.format(cents / 100);
}

/** Soma valores monetários em centavos; entradas inválidas devem ser barradas na borda. */
export function sumCents(...values: Cents[]): Cents {
  return values.reduce((total, value) => total + value, 0);
}

/** Valida o formato usado em contratos, faturas e pagamentos. */
export function isValidCents(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}
