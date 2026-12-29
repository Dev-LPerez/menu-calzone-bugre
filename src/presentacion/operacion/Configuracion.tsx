import { Download, FileUp } from 'lucide-react'
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { nuevoId } from '../../aplicacion/id'
import { importarMenu } from '../../aplicacion/importacion'
import {
  numeroWhatsapp,
  paginaFacebook,
  usuarioInstagram,
  usuarioTiktok,
} from '../../dominio/contacto'
import { agruparCostos } from '../../dominio/costos'
import { plural } from '../../dominio/formato'
import { planImportacion, type Plan } from '../../dominio/importacion'
import { descargar } from '../componentes/descargar'
import { Aviso, Boton, Campo, Encabezado } from '../componentes/ui'
import { useDatos, useServicios } from '../contexto'
import { useAccion } from '../ganchos'

export function Configuracion() {
  const { menu, negocio } = useDatos()
  const { importador, edicion, costos } = useServicios()
  const { ejecutar, ocupado, error } = useAccion()
  const [plan, setPlan] = useState<Plan | null>(null)
  const [listo, setListo] = useState(false)
  const archivo = useRef<HTMLInputElement>(null)

  const revisar = (e: ChangeEvent<HTMLInputElement>) => {
    const elegido = e.target.files?.[0]
    // Permite volver a elegir el mismo archivo después de corregirlo.
    e.target.value = ''
    if (!elegido) return
    setPlan(null)
    setListo(false)
    void ejecutar(async () => {
      const hojas = await importador.leer(elegido)
      const actuales = agruparCostos(await costos.listar())
      setPlan(planImportacion(hojas, menu, negocio?.nombre ?? '', actuales, nuevoId))
    })
  }

  const importar = async (p: Plan) => {
    if (await ejecutar(() => importarMenu(edicion, costos, negocio, p))) {
      setPlan(null)
      setListo(true)
    }
  }

  const vacio =
    plan &&
    !plan.negocio &&
    !plan.categorias.length &&
    !plan.productos.length &&
    !plan.adiciones.length

  return (
    <>
      <Encabezado titulo="Configuración" />
      <Contacto />
      <section className="max-w-prose space-y-4">
        <h2 className="border-b-2 border-trigo pb-1 text-xl font-extrabold">
          Importar el menú desde Excel
        </h2>
        <p>
          Descargue la plantilla, llénela en Excel y súbala. Antes de guardar verá qué va a cambiar.
          Las fotos y el logo se suben aparte.
        </p>
        <div className="flex flex-wrap gap-2">
          <Boton
            variante="secundario"
            icono={Download}
            disabled={ocupado}
            onClick={() =>
              ejecutar(async () => descargar(await importador.plantilla(), 'plantilla-menu.xlsx'))
            }
          >
            Descargar plantilla
          </Boton>
          <Boton icono={FileUp} ocupado={ocupado} onClick={() => archivo.current?.click()}>
            Importar archivo
          </Boton>
          <input
            ref={archivo}
            type="file"
            accept=".xlsx"
            aria-label="Archivo de Excel"
            className="hidden"
            onChange={revisar}
          />
        </div>
        <Aviso>{error}</Aviso>
        <p role="status" className="font-bold text-hoja">
          {listo && 'Menú importado'}
        </p>

        {plan && plan.errores.length > 0 && (
          <div className="space-y-2 rounded-lg bg-trigo-claro p-4">
            <p className="font-bold text-tomate">
              No se importó nada. Corrija {plural(plan.errores.length, 'error', 'errores')} en el
              archivo y vuelva a subirlo.
            </p>
            <ul className="list-disc space-y-1 pl-5">
              {plan.errores.slice(0, 20).map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
            {plan.errores.length > 20 && <p>Y {plan.errores.length - 20} más.</p>}
          </div>
        )}

        {plan && plan.errores.length === 0 && (
          <div className="space-y-3 rounded-lg bg-trigo-claro p-4">
            {vacio ? (
              <p className="font-bold">El archivo no tiene nada para importar.</p>
            ) : (
              <>
                <ul className="space-y-1">
                  {plan.negocio && <li>Nombre del negocio: {plan.negocio}</li>}
                  {plan.resumen.map((r) => (
                    <li key={r.nombre}>
                      {r.nombre}: {r.nuevos} para crear
                      {r.cambian > 0 && `, ${r.cambian} para actualizar`}
                    </li>
                  ))}
                  <li>Costos para registrar: {plan.costos.length}</li>
                </ul>
                <div className="flex flex-wrap gap-2">
                  <Boton ocupado={ocupado} onClick={() => importar(plan)}>
                    Guardar en el menú
                  </Boton>
                  <Boton variante="suave" disabled={ocupado} onClick={() => setPlan(null)}>
                    Cancelar
                  </Boton>
                </div>
              </>
            )}
          </div>
        )}
      </section>
    </>
  )
}

function Contacto() {
  const { negocio } = useDatos()
  const { edicion } = useServicios()
  const { ejecutar, ocupado, error, setError } = useAccion()
  const [instagram, setInstagram] = useState(negocio?.instagram ?? '')
  const [facebook, setFacebook] = useState(negocio?.facebook ?? '')
  const [tiktok, setTiktok] = useState(negocio?.tiktok ?? '')
  const [whatsapp, setWhatsapp] = useState(negocio?.whatsapp ?? '')
  const [guardado, setGuardado] = useState(false)

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    setGuardado(false)
    const usuario = usuarioInstagram(instagram)
    const pagina = paginaFacebook(facebook)
    const deTiktok = usuarioTiktok(tiktok)
    const numero = numeroWhatsapp(whatsapp)
    if (usuario === null) return setError('Escriba el usuario de Instagram o el enlace del perfil.')
    if (pagina === null) return setError('Pegue el enlace de la página de Facebook.')
    if (deTiktok === null) return setError('Escriba el usuario de TikTok o el enlace del perfil.')
    if (numero === null) return setError('Escriba el número de WhatsApp de 10 dígitos.')
    const datos = { instagram: usuario, facebook: pagina, tiktok: deTiktok, whatsapp: numero }
    if (await ejecutar(() => edicion.guardarNegocio(datos))) {
      setInstagram(usuario)
      setFacebook(pagina)
      setTiktok(deTiktok)
      setWhatsapp(numero)
      setGuardado(true)
    }
  }

  return (
    <form onSubmit={guardar} className="mb-10 max-w-prose space-y-4">
      <h2 className="border-b-2 border-trigo pb-1 text-xl font-extrabold">Redes y contacto</h2>
      <p>Aparecen al final del menú de los clientes. Lo que deje vacío no se muestra.</p>
      <Campo etiqueta="Instagram" ayuda="El usuario o el enlace del perfil.">
        <input
          className="entrada"
          autoCapitalize="none"
          autoCorrect="off"
          value={instagram}
          onChange={(e) => {
            setInstagram(e.target.value)
            setGuardado(false)
          }}
        />
      </Campo>
      <Campo etiqueta="Facebook" ayuda="El enlace de la página.">
        <input
          className="entrada"
          autoCapitalize="none"
          autoCorrect="off"
          value={facebook}
          onChange={(e) => {
            setFacebook(e.target.value)
            setGuardado(false)
          }}
        />
      </Campo>
      <Campo etiqueta="TikTok" ayuda="El usuario o el enlace del perfil.">
        <input
          className="entrada"
          autoCapitalize="none"
          autoCorrect="off"
          value={tiktok}
          onChange={(e) => {
            setTiktok(e.target.value)
            setGuardado(false)
          }}
        />
      </Campo>
      <Campo etiqueta="WhatsApp" ayuda="El número del celular. De otro país, con su indicativo.">
        <input
          className="entrada"
          inputMode="tel"
          value={whatsapp}
          onChange={(e) => {
            setWhatsapp(e.target.value)
            setGuardado(false)
          }}
        />
      </Campo>
      <Aviso>{error}</Aviso>
      <div className="flex items-center gap-4">
        <Boton type="submit" ocupado={ocupado}>
          Guardar contacto
        </Boton>
        <span role="status" className="font-bold text-hoja">
          {guardado && 'Contacto guardado'}
        </span>
      </div>
    </form>
  )
}
