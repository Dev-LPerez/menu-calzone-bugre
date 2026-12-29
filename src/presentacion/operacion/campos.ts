import { z } from 'zod'
import { soloDigitos } from '../../dominio/formato'

/** Acepta "18.000" o "18000" y entrega un entero en pesos. */
export const campoDinero = z
  .string()
  .transform(soloDigitos)
  .refine((v) => v !== '', 'Escriba un valor.')
  .transform(Number)
  .refine((v) => v <= 100_000_000, 'El valor es demasiado alto.')

export const campoNombre = z.string().trim().min(1, 'Escriba un nombre.').max(80, 'Máximo 80 letras.')
