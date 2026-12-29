import { AnimatePresence } from 'motion/react'
import { zodResolver } from '@hookform/resolvers/zod'
import { KeyRound, Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import type { Permisos, Usuario } from '../../dominio/modelo'
import {
  CLAVE_MINIMA,
  normalizarUsuario,
  PERMISOS_INICIALES,
  usuarioValido,
} from '../../dominio/usuarios'
import { Hoja } from '../componentes/Hoja'
import { Aviso, Boton, Campo, Cargando, Encabezado, Interruptor, Vacio } from '../componentes/ui'
import { useServicios } from '../contexto'
import { useAccion, useObservado } from '../ganchos'
import { campoNombre } from './campos'

const PERMISOS: Record<keyof Permisos, string> = {
  comandas: 'Crear, editar y anular comandas',
  cobrar: 'Cobrar comandas',
  agotados: 'Marcar productos agotados',
}
const claves = Object.keys(PERMISOS) as (keyof Permisos)[]

const campoClave = z.string().min(CLAVE_MINIMA, `Use al menos ${CLAVE_MINIMA} caracteres.`)

export function Equipo() {
  const { usuarios } = useServicios()
  const { dato: meseras, error } = useObservado(usuarios.observarMeseras)
  const [creando, setCreando] = useState(false)
  const [cambiando, setCambiando] = useState<Usuario | null>(null)
  return (
    <>
      <Encabezado titulo="Equipo">
        <Boton icono={Plus} onClick={() => setCreando(true)}>
          Agregar personal
        </Boton>
      </Encabezado>
      <Aviso>{error}</Aviso>
      {!meseras && !error && <Cargando />}
      {meseras?.length === 0 && (
        <Vacio icono={Users} titulo="Todavía no hay personal">
          Cree un usuario para que puedan tomar pedidos desde su celular.
        </Vacio>
      )}
      <ul className="grid gap-4 md:grid-cols-2">
        {meseras?.map((m) => (
          <Mesera key={m.id} mesera={m} alCambiarClave={() => setCambiando(m)} />
        ))}
      </ul>
      <AnimatePresence>
        {creando && <NuevaMesera alCerrar={() => setCreando(false)} />}
      </AnimatePresence>
      <AnimatePresence>
        {cambiando && <CambiarClave mesera={cambiando} alCerrar={() => setCambiando(null)} />}
      </AnimatePresence>
    </>
  )
}

function Mesera({ mesera: m, alCambiarClave }: { mesera: Usuario; alCambiarClave: () => void }) {
  const { usuarios } = useServicios()
  const { ejecutar, ocupado, error } = useAccion()
  const fila = 'flex min-h-11 items-center justify-between gap-3'
  return (
    <li className="rounded-xl border border-linea bg-white p-4">
      <div className={fila}>
        <div>
          <p className="text-lg font-extrabold">{m.nombre}</p>
          <p className="text-sm text-corteza">Usuario: {m.usuario}</p>
        </div>
        <div className="flex items-center gap-1">
          <span className={`text-sm font-bold ${m.activo ? 'text-hoja' : 'text-tomate'}`}>
            {m.activo ? 'Activa' : 'Desactivada'}
          </span>
          <Interruptor
            etiqueta={`${m.nombre} activa`}
            activo={m.activo}
            disabled={ocupado}
            alCambiar={(activo) => ejecutar(() => usuarios.actualizar(m.id, { activo }))}
          />
        </div>
      </div>
      <div className="my-2 border-y border-linea py-1">
        {claves.map((p) => (
          <div key={p} className={fila}>
            <span>{PERMISOS[p]}</span>
            <Interruptor
              etiqueta={`${PERMISOS[p]}: ${m.nombre}`}
              activo={m.permisos[p]}
              disabled={ocupado || !m.activo}
              alCambiar={(v) =>
                ejecutar(() =>
                  usuarios.actualizar(m.id, { permisos: { ...m.permisos, [p]: v } }),
                )
              }
            />
          </div>
        ))}
      </div>
      <Aviso>{error}</Aviso>
      <Boton variante="suave" icono={KeyRound} className="-ml-3" onClick={alCambiarClave}>
        Cambiar contraseña
      </Boton>
    </li>
  )
}

const esquema = z.object({
  nombre: campoNombre,
  usuario: z
    .string()
    .transform(normalizarUsuario)
    .refine(usuarioValido, 'De 3 a 20 letras o números, sin espacios ni tildes.'),
  clave: campoClave,
})

function NuevaMesera({ alCerrar }: { alCerrar: () => void }) {
  const { usuarios } = useServicios()
  const { ejecutar, ocupado, error } = useAccion()
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(esquema),
    defaultValues: { nombre: '', usuario: '', clave: '' },
  })
  const { errors } = formState
  return (
    <Hoja titulo="Agregar personal" alCerrar={alCerrar}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit(async (d) => {
          const listo = await ejecutar(() =>
            usuarios.crearMesera(d.nombre, d.usuario, d.clave, PERMISOS_INICIALES),
          )
          if (listo) alCerrar()
        })}
      >
        <Campo etiqueta="Nombre" error={errors.nombre?.message}>
          <input {...register('nombre')} className="entrada" autoComplete="off" />
        </Campo>
        <Campo
          etiqueta="Usuario"
          ayuda="Con este nombre entra. No se puede cambiar después."
          error={errors.usuario?.message}
        >
          <input
            {...register('usuario')}
            className="entrada"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        </Campo>
        <Campo etiqueta="Contraseña" error={errors.clave?.message}>
          <input {...register('clave')} className="entrada" autoComplete="off" spellCheck={false} />
        </Campo>
        <Aviso>{error}</Aviso>
        <Boton type="submit" ocupado={ocupado} className="w-full">
          Crear usuario
        </Boton>
      </form>
    </Hoja>
  )
}

function CambiarClave({ mesera, alCerrar }: { mesera: Usuario; alCerrar: () => void }) {
  const { usuarios } = useServicios()
  const { ejecutar, ocupado, error } = useAccion()
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(z.object({ clave: campoClave })),
    defaultValues: { clave: '' },
  })
  return (
    <Hoja titulo={`Contraseña de ${mesera.nombre}`} alCerrar={alCerrar}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit(async ({ clave }) => {
          if (await ejecutar(() => usuarios.cambiarClave(mesera, clave))) alCerrar()
        })}
      >
        <p>
          La anterior deja de servir de inmediato. El usuario y el historial de comandas no cambian.
        </p>
        <Campo etiqueta="Contraseña nueva" error={formState.errors.clave?.message}>
          <input {...register('clave')} className="entrada" autoComplete="off" spellCheck={false} />
        </Campo>
        <Aviso>{error}</Aviso>
        <Boton type="submit" ocupado={ocupado} className="w-full">
          Cambiar contraseña
        </Boton>
      </form>
    </Hoja>
  )
}
