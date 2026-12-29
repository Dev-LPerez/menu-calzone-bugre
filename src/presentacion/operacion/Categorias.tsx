import { AnimatePresence } from 'motion/react'
import { ArrowDown, ArrowUp, Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { nuevoId } from '../../aplicacion/id'
import { eliminarCategoria } from '../../aplicacion/menu'
import { plural } from '../../dominio/formato'
import { mover } from '../../dominio/menu'
import type { Categoria } from '../../dominio/modelo'
import { Confirmar } from '../componentes/Confirmar'
import { Hoja } from '../componentes/Hoja'
import { Aviso, Boton, BotonIcono, Campo, Vacio } from '../componentes/ui'
import { useDatos, useServicios } from '../contexto'
import { useAccion } from '../ganchos'
import { campoNombre } from './campos'

export function Categorias() {
  const { menu } = useDatos()
  const { edicion } = useServicios()
  const { ejecutar, ocupado, error } = useAccion()
  const [editando, setEditando] = useState<Categoria | 'nueva' | null>(null)
  const [borrando, setBorrando] = useState<Categoria | null>(null)
  const { categorias } = menu
  return (
    <>
      <Boton icono={Plus} onClick={() => setEditando('nueva')} className="mb-4">
        Nueva categoría
      </Boton>
      <Aviso>{error}</Aviso>
      {categorias.length === 0 && (
        <Vacio icono={Tags} titulo="Todavía no hay categorías">
          Cree la primera para poder agregar productos.
        </Vacio>
      )}
      <ul className="divide-y divide-linea">
        {categorias.map((c, i) => (
          <li key={c.id} className="flex items-center py-2">
            <div className="min-w-0 flex-1">
              <p className="font-bold">{c.nombre}</p>
              <p className="text-sm text-corteza">
                {plural(
                  menu.productos.filter((p) => p.categoriaId === c.id).length,
                  'producto',
                  'productos',
                )}
              </p>
            </div>
            <BotonIcono
              icono={ArrowUp}
              nombre={`Subir ${c.nombre}`}
              disabled={i === 0 || ocupado}
              onClick={() => ejecutar(() => edicion.guardarCategorias(mover(categorias, c.id, -1)))}
            />
            <BotonIcono
              icono={ArrowDown}
              nombre={`Bajar ${c.nombre}`}
              disabled={i === categorias.length - 1 || ocupado}
              onClick={() => ejecutar(() => edicion.guardarCategorias(mover(categorias, c.id, 1)))}
            />
            <BotonIcono icono={Pencil} nombre={`Editar ${c.nombre}`} onClick={() => setEditando(c)} />
            <BotonIcono
              icono={Trash2}
              nombre={`Eliminar ${c.nombre}`}
              onClick={() => setBorrando(c)}
            />
          </li>
        ))}
      </ul>
      <AnimatePresence>
      {editando && (
        <Formulario
          categoria={editando === 'nueva' ? null : editando}
          alCerrar={() => setEditando(null)}
        />
      )}
      </AnimatePresence>
      <AnimatePresence>
      {borrando && (
        <Confirmar
          titulo="Eliminar categoría"
          texto={`Se eliminará "${borrando.nombre}" del menú.`}
          boton="Eliminar"
          accion={() => eliminarCategoria(edicion, menu, borrando)}
          alCerrar={() => setBorrando(null)}
        />
      )}
      </AnimatePresence>
    </>
  )
}

function Formulario({
  categoria,
  alCerrar,
}: {
  categoria: Categoria | null
  alCerrar: () => void
}) {
  const { menu } = useDatos()
  const { edicion } = useServicios()
  const { ejecutar, ocupado, error, setError } = useAccion()
  const [id] = useState(() => categoria?.id ?? nuevoId())
  const [nombre, setNombre] = useState(categoria?.nombre ?? '')

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    const valido = campoNombre.safeParse(nombre)
    if (!valido.success) return setError(valido.error.issues[0]!.message)
    const orden = categoria?.orden ?? Math.max(-1, ...menu.categorias.map((c) => c.orden)) + 1
    if (await ejecutar(() => edicion.guardarCategorias([{ id, nombre: valido.data, orden }])))
      alCerrar()
  }

  return (
    <Hoja titulo={categoria ? 'Editar categoría' : 'Nueva categoría'} alCerrar={alCerrar}>
      <form onSubmit={guardar} className="space-y-4">
        <Campo etiqueta="Nombre">
          <input className="entrada" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </Campo>
        <Aviso>{error}</Aviso>
        <Boton type="submit" ocupado={ocupado} className="w-full">
          Guardar categoría
        </Boton>
      </form>
    </Hoja>
  )
}
