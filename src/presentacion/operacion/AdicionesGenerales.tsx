import { AnimatePresence } from 'motion/react'
import { zodResolver } from '@hookform/resolvers/zod'
import { CirclePlus, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { nuevoId } from '../../aplicacion/id'
import { dinero } from '../../dominio/formato'
import type { AdicionGeneral, Menu } from '../../dominio/modelo'
import { Confirmar } from '../componentes/Confirmar'
import { Hoja } from '../componentes/Hoja'
import { Aviso, Boton, BotonIcono, Campo, Vacio } from '../componentes/ui'
import { useDatos, useServicios } from '../contexto'
import { useAccion } from '../ganchos'
import { campoDinero, campoNombre } from './campos'

const dondeAplica = (a: AdicionGeneral, menu: Menu) =>
  [
    ...menu.categorias.filter((c) => a.categorias.includes(c.id)).map((c) => `Todo en ${c.nombre}`),
    ...menu.productos.filter((p) => a.productos.includes(p.id)).map((p) => p.nombre),
  ].join(', ') || 'No aplica a ningún producto'

export function AdicionesGenerales() {
  const { menu } = useDatos()
  const { edicion } = useServicios()
  const [editando, setEditando] = useState<AdicionGeneral | 'nueva' | null>(null)
  const [borrando, setBorrando] = useState<AdicionGeneral | null>(null)
  return (
    <>
      <Boton icono={Plus} onClick={() => setEditando('nueva')} className="mb-4">
        Nueva adición
      </Boton>
      {menu.adiciones.length === 0 && (
        <Vacio icono={CirclePlus} titulo="Todavía no hay adiciones generales">
          Sirven para varios productos a la vez, por ejemplo un ingrediente extra.
        </Vacio>
      )}
      <ul className="divide-y divide-linea">
        {menu.adiciones.map((a) => (
          <li key={a.id} className="flex items-center gap-1 py-2">
            <div className="min-w-0 flex-1">
              <p className="font-bold">
                {a.nombre} <span className="font-semibold tabular-nums">{dinero(a.precio)}</span>
              </p>
              <p className="text-sm text-corteza">{dondeAplica(a, menu)}</p>
            </div>
            <BotonIcono icono={Pencil} nombre={`Editar ${a.nombre}`} onClick={() => setEditando(a)} />
            <BotonIcono
              icono={Trash2}
              nombre={`Eliminar ${a.nombre}`}
              onClick={() => setBorrando(a)}
            />
          </li>
        ))}
      </ul>
      <AnimatePresence>
      {editando && (
        <Formulario
          adicion={editando === 'nueva' ? null : editando}
          alCerrar={() => setEditando(null)}
        />
      )}
      </AnimatePresence>
      <AnimatePresence>
      {borrando && (
        <Confirmar
          titulo="Eliminar adición"
          texto={`Se eliminará "${borrando.nombre}" de todos los productos. Las comandas anteriores no cambian.`}
          boton="Eliminar"
          accion={() => edicion.eliminarAdicion(borrando.id)}
          alCerrar={() => setBorrando(null)}
        />
      )}
      </AnimatePresence>
    </>
  )
}

const esquema = z.object({
  nombre: campoNombre,
  precio: campoDinero,
  categorias: z.array(z.string()),
  productos: z.array(z.string()),
})

function Formulario({
  adicion,
  alCerrar,
}: {
  adicion: AdicionGeneral | null
  alCerrar: () => void
}) {
  const { menu } = useDatos()
  const { edicion } = useServicios()
  const { ejecutar, ocupado, error } = useAccion()
  const [id] = useState(() => adicion?.id ?? nuevoId())
  const { register, handleSubmit, watch, formState } = useForm<
    z.input<typeof esquema>,
    unknown,
    z.output<typeof esquema>
  >({
    resolver: zodResolver(esquema),
    defaultValues: {
      nombre: adicion?.nombre ?? '',
      precio: adicion ? String(adicion.precio) : '',
      categorias: adicion?.categorias ?? [],
      productos: adicion?.productos ?? [],
    },
  })
  const categorias = watch('categorias') || []
  const casilla = 'size-5 shrink-0 accent-cacao'
  return (
    <Hoja
      titulo={adicion ? 'Editar adición' : 'Nueva adición'}
      alCerrar={alCerrar}
      pie={
        <Boton type="submit" form="form-adicion" ocupado={ocupado} className="w-full">
          Guardar adición
        </Boton>
      }
    >
      <form
        id="form-adicion"
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit(async (d) => {
          if (await ejecutar(() => edicion.guardarAdicion({ id, ...d }))) alCerrar()
        })}
      >
        <Campo etiqueta="Nombre" error={formState.errors.nombre?.message}>
          <input {...register('nombre')} className="entrada" />
        </Campo>
        <Campo etiqueta="Precio" error={formState.errors.precio?.message}>
          <input {...register('precio')} inputMode="numeric" className="entrada" />
        </Campo>
        <fieldset>
          <legend className="font-bold">Dónde aplica</legend>
          <p className="mb-2 text-sm text-corteza">
            Marque una categoría completa o solo algunos de sus productos.
          </p>
          {menu.categorias.map((c) => (
            <div key={c.id} className="border-t border-linea py-1">
              <label className="flex min-h-11 items-center gap-3 font-bold">
                <input
                  type="checkbox"
                  value={c.id}
                  {...register('categorias')}
                  className={casilla}
                />
                Todo en {c.nombre}
              </label>
              {!categorias.includes(c.id) &&
                menu.productos
                  .filter((p) => p.categoriaId === c.id)
                  .map((p) => (
                    <label key={p.id} className="flex min-h-11 items-center gap-3 pl-8">
                      <input
                        type="checkbox"
                        value={p.id}
                        {...register('productos')}
                        className={casilla}
                      />
                      {p.nombre}
                    </label>
                  ))}
            </div>
          ))}
        </fieldset>
        <Aviso>{error}</Aviso>
      </form>
    </Hoja>
  )
}
