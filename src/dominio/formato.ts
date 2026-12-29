const pesos = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

export const dinero = (valor: number) => pesos.format(valor).replace(/\u00a0/g, '')

export const soloDigitos = (texto: string) => texto.replace(/\D/g, '')

export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
