import { Download, FileUp } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { nuevoId } from '../../aplicacion/id'
import { importarMenu } from '../../aplicacion/importacion'
import { agruparCostos } from '../../dominio/costos'
import { plural } from '../../dominio/formato'
import { planImportacion, type Plan } from '../../dominio/importacion'
import { descargar } from '../componentes/descargar'
import { Aviso, Boton, Encabezado } from '../componentes/ui'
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
