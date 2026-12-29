import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import type { Negocio } from '../../dominio/modelo'
import { Aviso, Boton, Campo } from '../componentes/ui'
import { useServicios } from '../contexto'
import { useAccion } from '../ganchos'

const esquema = z.object({
  usuario: z.string().trim().min(1, 'Escriba su usuario.'),
  clave: z.string().min(1, 'Escriba su contraseña.'),
})

export function Entrar({ negocio, motivo }: { negocio: Negocio | null; motivo?: string }) {
  const { sesion } = useServicios()
  const { ejecutar, ocupado, error } = useAccion()
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(esquema),
    defaultValues: { usuario: '', clave: '' },
  })
  return (
    <div className="madera flex min-h-dvh flex-col justify-end sm:justify-center sm:p-6">
      <div className="flex flex-1 flex-col items-center justify-center gap-5 p-8 text-crema sm:flex-none">
        {negocio?.logo && <img src={negocio.logo} alt="" className="sello size-24 object-cover" />}
        <h1 className="text-center font-letrero text-4xl font-bold">
          {negocio?.nombre || 'Operación'}
        </h1>
      </div>
      <form
        noValidate
        onSubmit={handleSubmit((d) => ejecutar(() => sesion.entrar(d.usuario, d.clave)))}
        className="mx-auto w-full space-y-4 rounded-t-2xl bg-crema p-6 pb-10 sm:max-w-sm sm:rounded-2xl sm:pb-6"
      >
        <Campo etiqueta="Usuario" error={formState.errors.usuario?.message}>
          <input
            {...register('usuario')}
            className="entrada"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
          />
        </Campo>
        <Campo etiqueta="Contraseña" error={formState.errors.clave?.message}>
          <input
            {...register('clave')}
            type="password"
            className="entrada"
            autoComplete="current-password"
          />
        </Campo>
        <Aviso>{error ?? motivo}</Aviso>
        <Boton type="submit" ocupado={ocupado} className="w-full">
          Entrar
        </Boton>
      </form>
    </div>
  )
}
