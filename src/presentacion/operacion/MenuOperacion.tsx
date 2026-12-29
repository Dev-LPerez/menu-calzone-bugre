import { AnimatePresence } from 'motion/react'
import { Pencil, Plus, Trash2, Utensils } from 'lucide-react'
import { useState } from 'react'
import { dinero } from '../../dominio/formato'
import { adicionesDe, precioDesde, seccionesDe } from '../../dominio/menu'
import type { Producto } from '../../dominio/modelo'
import { puede } from '../../dominio/usuarios'
import { Confirmar } from '../componentes/Confirmar'
import { Foto } from '../componentes/Foto'
import { Aviso, Boton, BotonIcono, Encabezado, Interruptor, Vacio } from '../componentes/ui'
import { useDatos, useServicios } from '../contexto'
import { useAccion } from '../ganchos'
import { AdicionesGenerales } from './AdicionesGenerales'
import { Categorias } from './Categorias'
import { FormularioProducto } from './FormularioProducto'
import { Pestanas } from './Pestanas'
import { useUsuario } from './sesion'

const PESTANAS = { productos: 'Productos', categorias: 'Categorías', adiciones: 'Adiciones' }

export function MenuOperacion() {
  const esAdmin = useUsuario().rol === 'admin'
  const [pestana, setPestana] = useState<keyof typeof PESTANAS>('productos')
  return (
    <>
      <Encabezado titulo="Menú" />
      {esAdmin && <Pestanas opciones={PESTANAS} elegida={pestana} alElegir={setPestana} />}
      {pestana === 'productos' && <Productos esAdmin={esAdmin} />}
      {pestana === 'categorias' && <Categorias />}
      {pestana === 'adiciones' && <AdicionesGenerales />}
    </>
  )
}

function Productos({ esAdmin }: { esAdmin: boolean }) {
  const { menu } = useDatos()
  const { edicion } = useServicios()
  const [editando, setEditando] = useState<Producto | 'nuevo' | null>(null)
  const [borrando, setBorrando] = useState<Producto | null>(null)
  const sinCategorias = menu.categorias.length === 0
  return (
    <>
      {esAdmin && !sinCategorias && (
        <Boton icono={Plus} onClick={() => setEditando('nuevo')} className="mb-4">
          Nuevo producto
        </Boton>
      )}
      {menu.productos.length === 0 && (
        <Vacio icono={Utensils} titulo="El menú está vacío">
          {esAdmin
            ? sinCategorias
              ? 'Empiece por crear una categoría en la pestaña Categorías.'
              : 'Agregue el primer producto.'
            : 'El administrador todavía no ha agregado productos.'}
        </Vacio>
      )}
      {seccionesDe(menu).map(({ categoria, productos }) => (
        <section key={categoria.id} className="mb-6">
          <h2 className="border-b-2 border-trigo pb-1 text-xl font-extrabold">
            {categoria.nombre}
          </h2>
          <ul className="divide-y divide-linea">
            {productos.map((p) => (
              <Fila
                key={p.id}
                producto={p}
                acciones={
                  esAdmin && (
                    <>
                      <BotonIcono
                        icono={Pencil}
                        nombre={`Editar ${p.nombre}`}
                        onClick={() => setEditando(p)}
                      />
                      <BotonIcono
                        icono={Trash2}
                        nombre={`Eliminar ${p.nombre}`}
                        onClick={() => setBorrando(p)}
                      />
                    </>
                  )
                }
              />
            ))}
          </ul>
        </section>
      ))}
      <AnimatePresence>
      {editando && (
        <FormularioProducto
          producto={editando === 'nuevo' ? null : editando}
          alCerrar={() => setEditando(null)}
        />
      )}
      </AnimatePresence>
      <AnimatePresence>
      {borrando && (
        <Confirmar
          titulo="Eliminar producto"
          texto={`Se eliminará "${borrando.nombre}" del menú. Las comandas anteriores no cambian. Si solo se acabó por hoy, márquelo como agotado.`}
          boton="Eliminar"
          accion={() => edicion.eliminarProducto(borrando.id)}
          alCerrar={() => setBorrando(null)}
        />
      )}
      </AnimatePresence>
    </>
  )
}

function Fila({ producto: p, acciones }: { producto: Producto; acciones: React.ReactNode }) {
  const { menu } = useDatos()
  const { edicion } = useServicios()
  const usuario = useUsuario()
  const { ejecutar, ocupado, error } = useAccion()
  const adiciones = adicionesDe(p, menu)
  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <Foto
          producto={p}
          className={`size-14 self-start rounded-full ${p.agotado ? 'grayscale' : ''}`}
        />
        <div className="min-w-0 flex-1">
          <p className="font-bold">{p.nombre}</p>
          <p className="tabular-nums">
            {p.tamanos.length
              ? p.tamanos.map((t) => `${t.nombre} ${dinero(t.precio)}`).join(', ')
              : dinero(precioDesde(p))}
          </p>
          {(!!p.descuento || p.recomendado) && (
            <p className="text-sm font-bold text-tomate">
              {[p.descuento ? `Descuento ${p.descuento} %` : '', p.recomendado ? 'Recomendado' : '']
                .filter(Boolean)
                .join(', ')}
            </p>
          )}
          {adiciones.length > 0 && (
            <p className="text-sm text-corteza">
              Adiciones: {adiciones.map((a) => `${a.nombre} ${dinero(a.precio)}`).join(', ')}
            </p>
          )}
        </div>
        {acciones && <div className="flex">{acciones}</div>}
      </div>
      <div className="flex items-center justify-end gap-1">
        <span className={`text-sm font-bold ${p.agotado ? 'text-tomate' : 'text-hoja'}`}>
          {p.agotado ? 'Agotado' : 'Disponible'}
        </span>
        {puede(usuario, 'agotados') && (
          <Interruptor
            etiqueta={`${p.nombre} disponible`}
            activo={!p.agotado}
            disabled={ocupado}
            alCambiar={(disponible) =>
              ejecutar(() => edicion.marcarAgotado(p.id, !disponible))
            }
          />
        )}
      </div>
      <Aviso>{error}</Aviso>
    </li>
  )
}
