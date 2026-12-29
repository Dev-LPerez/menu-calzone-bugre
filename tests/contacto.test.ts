import { expect, test } from 'vitest'
import { numeroWhatsapp, paginaFacebook, usuarioInstagram, usuarioTiktok } from '../src/dominio/contacto'

test('entiende las formas de escribir el contacto', () => {
  for (const t of ['@un.negocio', 'un.negocio', 'https://www.instagram.com/un.negocio/?hl=es'])
    expect(usuarioInstagram(t)).toBe('un.negocio')
  expect([usuarioInstagram(' '), usuarioInstagram('con espacio'), usuarioInstagram('javascript:x')]).toEqual(['', null, null])
  expect(paginaFacebook('https://m.facebook.com/un.negocio/?ref=1')).toBe('un.negocio')
  expect(paginaFacebook('facebook.com/profile.php?id=123&x=1')).toBe('profile.php?id=123')
  expect([paginaFacebook('javascript:x'), paginaFacebook('con espacio')]).toEqual([null, null])
  expect(usuarioTiktok('https://www.tiktok.com/@un.negocio?lang=es')).toBe('un.negocio')
  expect([numeroWhatsapp('300 123 4567'), numeroWhatsapp('+57 (300) 123-4567'), numeroWhatsapp('')]).toEqual(['573001234567', '573001234567', ''])
  expect([numeroWhatsapp('12345'), numeroWhatsapp('abc')]).toEqual([null, null])
})
