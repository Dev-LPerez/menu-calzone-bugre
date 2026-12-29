import { describe, expect, test } from 'vitest'
import { insistir } from '../src/infraestructura/insistir'

const falla = (code: string) => Object.assign(new Error(code), { code })
const lectura = (...errores: string[]) => {
  let veces = 0
  return {
    leer: async () => {
      const error = errores[veces++]
      if (error) throw falla(error)
      return veces
    },
    veces: () => veces,
  }
}

describe('insistir', () => {
  test('repite mientras el canal esté cortado', async () => {
    expect(await insistir(lectura('unavailable', 'unavailable').leer, [0, 0, 0])).toBe(3)
  })
  test('se rinde después de los intentos previstos', async () => {
    const l = lectura('unavailable', 'unavailable', 'unavailable')
    await expect(insistir(l.leer, [0, 0])).rejects.toThrow('unavailable')
    expect(l.veces()).toBe(3)
  })
  test('un permiso negado no se repite', async () => {
    const l = lectura('permission-denied')
    await expect(insistir(l.leer, [0])).rejects.toThrow('permission-denied')
    expect(l.veces()).toBe(1)
  })
})
