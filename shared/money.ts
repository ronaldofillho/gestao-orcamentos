export function parseBRL(value: string): number {
  const normalized = value.trim().replace(/\s/g, '').replace(/^R\$/, '')
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(normalized)) throw new Error('Informe um valor válido, por exemplo 1.234,56')
  const [whole, fraction = ''] = normalized.replace(/\./g, '').split(',')
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  if (!Number.isSafeInteger(cents) || cents > 100000000000) throw new Error('Valor fora do limite permitido')
  return cents
}
export const formatBRL = (cents: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100)
