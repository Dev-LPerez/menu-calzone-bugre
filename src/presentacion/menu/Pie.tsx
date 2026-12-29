import {
  enlaceFacebook,
  enlaceInstagram,
  enlaceTiktok,
  enlaceWhatsapp,
} from '../../dominio/contacto'
import type { Negocio } from '../../dominio/modelo'
import { Facebook, Instagram, Tiktok, Whatsapp } from '../componentes/Marcas'

/** Solo aparece lo que el negocio haya configurado. */
export function Pie({ negocio }: { negocio: Negocio | null }) {
  const enlaces = [
    { nombre: 'Instagram', icono: Instagram, url: negocio?.instagram && enlaceInstagram(negocio.instagram) },
    { nombre: 'Facebook', icono: Facebook, url: negocio?.facebook && enlaceFacebook(negocio.facebook) },
    { nombre: 'TikTok', icono: Tiktok, url: negocio?.tiktok && enlaceTiktok(negocio.tiktok) },
    { nombre: 'WhatsApp', icono: Whatsapp, url: negocio?.whatsapp && enlaceWhatsapp(negocio.whatsapp) },
  ].filter((e) => e.url)
  if (!enlaces.length) return null
  return (
    <footer className="madera relative z-10 flex flex-wrap justify-center gap-3 px-6 py-8 text-crema">
      {enlaces.map(({ nombre, icono: Icono, url }) => (
        <a
          key={nombre}
          href={url || undefined}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-12 items-center gap-3 rounded-full border border-trigo px-6 font-extrabold text-trigo-claro transition-colors hover:bg-trigo hover:text-cacao"
        >
          <Icono className="size-5" />
          {nombre}
        </a>
      ))}
    </footer>
  )
}
