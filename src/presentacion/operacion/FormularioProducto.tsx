import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useFieldArray, useForm, type UseFormReturn } from 'react-hook-form'
import { z } from 'zod'
import { nuevoId } from '../../aplicacion/id'
import type { Producto } from '../../dominio/modelo'
import { Foto } from '../componentes/Foto'
import { SelectorFoto } from '../componentes/SelectorFoto'
import { Hoja } from '../componentes/Hoja'
import { Aviso, Boton, BotonIcono, Campo } from '../componentes/ui'
import { useDatos, useServicios } from '../contexto'
import { useAccion } from '../ganchos'
import { campoDinero, campoNombre } from './campos'

const opcion = z.object({ id: z.string(), nombre: campoNombre, precio: campoDinero })
const esquema = z
  .object({
    nombre: campoNombre,
    descripcion: z.string().trim().max(300, 'Máximo 300 letras.'),
    categoriaId: z.string().min(1, 'Elija una categoría.'),
    precio: z.string(),
    tamanos: z.array(opcion),
    adiciones: z.array(opcion),
    recomendado: z.boolean(),
    descuento: z
      .string()
      .trim()
      .regex(/^([1-8]?[0-9]|90)?$/, 'Un número de 0 a 90.'),
  })
  .superRefine((d, ctx) => {
    if (d.tamanos.length === 0 && !campoDinero.safeParse(d.precio).success)
      ctx.addIssue({ code: 'custom', path: ['precio'], message: 'Escriba un precio.' })
  })

type Entrada = z.input<typeof esquema>
type Salida = z.output<typeof esquema>
type Formulario = UseFormReturn<Entrada, unknown, Salida>

const aTexto = (o: { id: string; nombre: string; precio: number }) => ({
  ...o,
  precio: String(o.precio),
})

export function FormularioProducto({
  producto,
  alCerrar,
}: {
  producto: Producto | null
  alCerrar: () => void
}) {
  const { menu } = useDatos()
  const { edicion } = useServicios()
  const { ejecutar, ocupado, error } = useAccion()
  const [id] = useState(() => producto?.id ?? nuevoId())
  const [foto, setFoto] = useState<string | null | undefined>(undefined)
  const [preparando, setPreparando] = useState(false)
  const form = useForm<Entrada, unknown, Salida>({
    resolver: zodResolver(esquema),
    defaultValues: {
      nombre: producto?.nombre ?? '',
      descripcion: producto?.descripcion ?? '',
      categoriaId: producto?.categoriaId ?? menu.categorias[0]?.id ?? '',
      precio: producto && !producto.tamanos.length ? String(producto.precio) : '',
      tamanos: producto?.tamanos.map(aTexto) ?? [],
      adiciones: producto?.adiciones.map(aTexto) ?? [],
      recomendado: producto?.recomendado ?? false,
      descuento: producto?.descuento ? String(producto.descuento) : '',
    },
  })
  const { errors } = form.formState
  const conTamanos = form.watch('tamanos').length > 0

  const guardar = form.handleSubmit(async (d) => {
    const vivo = menu.productos.find((p) => p.id === id)
    const listo = await ejecutar(() =>
      edicion.guardarProducto(
        {
          id,
          ...d,
          descuento: Number(d.descuento),
          precio: d.tamanos.length
            ? Math.min(...d.tamanos.map((t) => t.precio))
            : campoDinero.parse(d.precio),
          agotado: vivo?.agotado ?? false,
          fotoVersion: vivo?.fotoVersion ?? 0,
        },
        foto,
      ),
    )
    if (listo) alCerrar()
  })

  return (
    <Hoja
      titulo={producto ? 'Editar producto' : 'Nuevo producto'}
      alCerrar={alCerrar}
      pie={
        <Boton
          type="submit"
          form="form-producto"
          ocupado={ocupado}
          disabled={preparando}
          className="w-full"
        >
          Guardar producto
        </Boton>
      }
    >
      <form id="form-producto" noValidate onSubmit={guardar} className="space-y-5">
        <Campo etiqueta="Nombre" error={errors.nombre?.message}>
          <input {...form.register('nombre')} className="entrada" />
        </Campo>
        <Campo etiqueta="Categoría" error={errors.categoriaId?.message}>
          <select {...form.register('categoriaId')} className="entrada">
            {menu.categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Descripción" error={errors.descripcion?.message}>
          <textarea {...form.register('descripcion')} rows={2} className="entrada" />
        </Campo>
        <div className="flex items-center gap-4">
          {foto ? (
            <img src={foto} alt="" className="size-20 rounded-full object-cover" />
          ) : (
            <Foto
              producto={{
                id,
                nombre: '',
                fotoVersion: foto === null ? 0 : (producto?.fotoVersion ?? 0),
              }}
              className="size-20 rounded-full"
            />
          )}
          <SelectorFoto
            uso="producto"
            texto="Galería"
            camara
            puedeQuitar={!!foto || (foto === undefined && !!producto?.fotoVersion)}
            alElegir={setFoto}
            alOcupar={setPreparando}
          />
        </div>
        {!conTamanos && (
          <Campo etiqueta="Precio" error={errors.precio?.message}>
            <input {...form.register('precio')} inputMode="numeric" className="entrada" />
          </Campo>
        )}
        <Campo
          etiqueta="Descuento (%)"
          ayuda="El cliente ve el precio de antes tachado. Vacío si no tiene."
          error={errors.descuento?.message}
        >
          <input {...form.register('descuento')} inputMode="numeric" className="entrada" />
        </Campo>
        <label className="flex min-h-11 items-center gap-3 font-bold">
          <input type="checkbox" className="size-5 accent-cacao" {...form.register('recomendado')} />
          Recomendado de la casa
        </label>
        <ListaOpciones
          form={form}
          campo="tamanos"
          titulo="Tamaños"
          ayuda="Si agrega tamaños, cada uno lleva su propio precio."
          boton="Agregar tamaño"
        />
        <ListaOpciones
          form={form}
          campo="adiciones"
          titulo="Adiciones de este producto"
          ayuda="Las que sirven para varios productos van en la pestaña Adiciones."
          boton="Agregar adición"
        />
        <Aviso>{error}</Aviso>
      </form>
    </Hoja>
  )
}

function ListaOpciones({
  form,
  campo,
  titulo,
  ayuda,
  boton,
}: {
  form: Formulario
  campo: 'tamanos' | 'adiciones'
  titulo: string
  ayuda: string
  boton: string
}) {
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: campo,
    keyName: 'llave',
  })
  const errores = form.formState.errors[campo]
  return (
    <fieldset className="space-y-2">
      <legend className="font-bold">{titulo}</legend>
      <p className="text-sm text-corteza">{ayuda}</p>
      {fields.map((f, i) => (
        <div key={f.llave}>
          <div className="flex items-center gap-2">
            <input
              {...form.register(`${campo}.${i}.nombre`)}
              aria-label="Nombre"
              placeholder="Nombre"
              aria-invalid={!!errores?.[i]?.nombre}
              className="entrada min-w-0 flex-1"
            />
            <input
              {...form.register(`${campo}.${i}.precio`)}
              aria-label="Precio"
              placeholder="Precio"
              inputMode="numeric"
              aria-invalid={!!errores?.[i]?.precio}
              className="entrada w-28!"
            />
            <BotonIcono icono={Trash2} nombre="Quitar" onClick={() => remove(i)} />
          </div>
          {errores?.[i] && (
            <p className="mt-1 text-sm text-tomate">
              {errores[i]?.nombre?.message ?? errores[i]?.precio?.message}
            </p>
          )}
        </div>
      ))}
      <Boton
        variante="secundario"
        icono={Plus}
        onClick={() => append({ id: nuevoId(), nombre: '', precio: '' })}
      >
        {boton}
      </Boton>
    </fieldset>
  )
}
