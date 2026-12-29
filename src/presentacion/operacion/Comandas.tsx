import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { Ban, ClipboardList, Pencil, Plus, QrCode, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import type { Comanda } from '../../dominio/modelo'
import { hora } from '../../dominio/tiempo'
import { puede } from '../../dominio/usuarios'
import { DetalleLineas } from '../componentes/DetalleLineas'
import { Aviso, Boton, BotonIcono, Cargando, Encabezado, Vacio } from '../componentes/ui'
import { useServicios } from '../contexto'
import { useObservado } from '../ganchos'
import { Rodante } from '../componentes/Rodante'
import { Anular } from './Anular'
import { Cobrar } from './Cobrar'
import { useUsuario } from './sesion'

export function Comandas() {
  const { comandas } = useServicios()
  const usuario = useUsuario()
  const ir = useNavigate()
  const { dato: abiertas, error } = useObservado(comandas.observarAbiertas)
  const [cobrando, setCobrando] = useState<Comanda | null>(null)
  const [anulando, setAnulando] = useState<Comanda | null>(null)
  const edita = puede(usuario, 'comandas')
  return (
    <>
      <Encabezado titulo="Comandas abiertas">
        {edita && (
          <div className="flex flex-wrap gap-2">
            <Boton icono={Plus} onClick={() => ir('/operacion/comanda/nueva')}>
              Nueva comanda
            </Boton>
            <Boton
              variante="suave"
              icono={QrCode}
              className="border border-[#b99b74]"
              onClick={() => ir('/operacion/recibir')}
            >
              Recibir pedido
            </Boton>
          </div>
        )}
      </Encabezado>
      <Aviso>{error}</Aviso>
      {!abiertas && !error && <Cargando />}
      {abiertas?.length === 0 && (
        <Vacio icono={ClipboardList} titulo="No hay comandas abiertas">
          {edita && 'Cree una cuando llegue el próximo pedido.'}
        </Vacio>
      )}
      <ul className="grid items-start gap-4 md:grid-cols-2">
        <AnimatePresence mode="popLayout">
        {abiertas?.map((c) => (
          <m.li
            key={c.id}
            layout
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, x: 80 }}
            transition={{ type: 'spring', duration: 0.45, bounce: 0.2 }}
            className="rounded-xl border border-linea bg-white"
          >
            <div className="flex items-center gap-3 border-b border-dashed border-[#b99b74] px-4 py-2">
              <span className="text-3xl font-extrabold tabular-nums">{c.numero}</span>
              <span className="min-w-0 flex-1 text-sm leading-tight text-corteza">
                {c.mesera}
                <br />
                {hora(c.creada)}
              </span>
              {edita && (
                <>
                  <Link
                    to={`/operacion/comanda/${c.id}`}
                    aria-label={`Editar comanda ${c.numero}`}
                    title="Editar"
                    className="inline-flex size-11 items-center justify-center rounded-full hover:bg-trigo-claro"
                  >
                    <Pencil className="size-5" aria-hidden />
                  </Link>
                  <BotonIcono
                    icono={Ban}
                    nombre={`Anular comanda ${c.numero}`}
                    onClick={() => setAnulando(c)}
                  />
                </>
              )}
            </div>
            <div className="p-4">
              {c.referencia && (
                <p className="mb-3 text-lg leading-tight font-extrabold text-corteza">
                  {c.referencia}
                </p>
              )}
              <DetalleLineas lineas={c.lineas} />
              <div className="mt-4 flex items-center justify-between gap-3">
                <Rodante valor={c.total} className="text-xl font-extrabold" />
                {puede(usuario, 'cobrar') && (
                  <Boton icono={Wallet} onClick={() => setCobrando(c)}>
                    Cobrar
                  </Boton>
                )}
              </div>
            </div>
          </m.li>
        ))}
        </AnimatePresence>
      </ul>
      <AnimatePresence>
        {cobrando && <Cobrar comanda={cobrando} alCerrar={() => setCobrando(null)} />}
      </AnimatePresence>
      <AnimatePresence>
        {anulando && <Anular comanda={anulando} alCerrar={() => setAnulando(null)} />}
      </AnimatePresence>
    </>
  )
}
