import {
  ClipboardList,
  Coins,
  Eye,
  LogIn,
  LogOut,
  Monitor,
  QrCode,
  Smartphone,
  Store,
  Trash2,
  Users,
  Utensils,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { equiposDe, TIPOS, type Equipo, type Evento, type Tipo } from '../../dominio/actividad'
import { idEquipo } from '../../infraestructura/bitacora'
import { MAXIMO, panelDev } from '../../infraestructura/panelDev'
import { Aviso, Boton, BotonIcono, Campo, Cargando, Vacio } from '../componentes/ui'
import { useAccion } from '../ganchos'

const ICONOS: Record<Tipo, LucideIcon> = {
  visita: Eye,
  pedido: QrCode,
  ingreso: LogIn,
  comanda: ClipboardList,
  menu: Utensils,
  costo: Coins,
  usuario: Users,
  negocio: Store,
}
const PERIODOS = { hoy: 'Hoy', semana: '7 días', todo: 'Todo' }
type Periodo = keyof typeof PERIODOS

const bogota = (opciones: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', ...opciones })
const HORA = bogota({ hour: 'numeric', minute: '2-digit' })
const DIA = bogota({ weekday: 'long', day: 'numeric', month: 'long' })
const CORTA = bogota({ day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

/** Nombres que el desarrollador pone a cada equipo; quedan solo en su navegador. */
type Nombres = Record<string, { nombre: string; mio: boolean }>
const leerNombres = (): Nombres => {
  try {
    return JSON.parse(localStorage.getItem('dev-equipos') ?? '{}') as Nombres
  } catch {
    return {}
  }
}

export function PanelDev() {
  const [dentro, setDentro] = useState<boolean | null>(null)
  useEffect(() => {
    document.title = 'Actividad'
    return panelDev.observarSesion(setDentro)
  }, [])
  if (dentro === null) return <Cargando />
  return dentro ? <Actividad /> : <Puerta />
}

function Puerta() {
  const { ejecutar, ocupado, error } = useAccion()
  const [clave, setClave] = useState('')
  const entrar = (e: FormEvent) => {
    e.preventDefault()
    void ejecutar(() => panelDev.entrar(clave))
  }
  return (
    <main className="madera flex min-h-dvh items-center justify-center p-5">
      <form onSubmit={entrar} className="w-full max-w-sm space-y-4 rounded-2xl bg-crema p-6">
        <h1 className="font-letrero text-3xl font-bold">Actividad</h1>
        <Campo etiqueta="Contraseña">
          <input
            type="password"
            className="entrada"
            autoComplete="current-password"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
          />
        </Campo>
        <Aviso>{error}</Aviso>
        <Boton type="submit" className="w-full" ocupado={ocupado} disabled={!clave}>
          Entrar
        </Boton>
      </form>
    </main>
  )
}

function Actividad() {
  const [eventos, setEventos] = useState<Evento[] | null>(null)
  const [fallo, setFallo] = useState<string | null>(null)
  const [periodo, setPeriodo] = useState<Periodo>('hoy')
  const [tipo, setTipo] = useState<Tipo | null>(null)
  const [solo, setSolo] = useState<string | null>(null)
  const [sinMios, setSinMios] = useState(false)
  const [nombres, setNombres] = useState(leerNombres)
  const [confirmando, setConfirmando] = useState(false)
  const { ejecutar, ocupado, error } = useAccion()
  const [ahora] = useState(() => Date.now())
  const aqui = idEquipo()

  useEffect(
    () =>
      panelDev.observar(setEventos, () =>
        setFallo(
          'No se pudo leer el registro. Revise que las reglas estén publicadas y que esta cuenta se haya creado con "npm run crear-dev".',
        ),
      ),
    [],
  )

  // El equipo desde el que se consulta es del desarrollador, salvo que diga lo contrario.
  const ficha = (id: string) => nombres[id] ?? { nombre: '', mio: id === aqui }
  const marcar = (id: string, cambio: Partial<Nombres[string]>) => {
    const nuevos = { ...nombres, [id]: { ...ficha(id), ...cambio } }
    setNombres(nuevos)
    localStorage.setItem('dev-equipos', JSON.stringify(nuevos))
  }
  const llamar = (e: { equipo: string; aparato: string }) =>
    ficha(e.equipo).nombre || (e.equipo === aqui ? 'Este equipo' : `${e.aparato} ${e.equipo}`)

  const desde =
    periodo === 'todo'
      ? 0
      : periodo === 'semana'
        ? ahora - 7 * 86_400_000
        : new Date(`${new Date(ahora).toLocaleDateString('sv', { timeZone: 'America/Bogota' })}T00:00:00-05:00`).getTime()
  const delPeriodo = (eventos ?? []).filter(
    (e) => e.fecha.getTime() >= desde && !(sinMios && ficha(e.equipo).mio),
  )
  const visibles = delPeriodo.filter(
    (e) => (!tipo || e.tipo === tipo) && (!solo || e.equipo === solo),
  )
  const equipos = equiposDe(delPeriodo)
  const cuantos = (t: Tipo) => delPeriodo.filter((e) => e.tipo === t).length
  const dias = new Map<string, Evento[]>()
  for (const e of visibles) {
    const dia = DIA.format(e.fecha)
    dias.set(dia, [...(dias.get(dia) ?? []), e])
  }

  const chip =
    'min-h-11 rounded-full border-2 border-linea bg-white px-4 font-bold whitespace-nowrap aria-pressed:border-cacao aria-pressed:bg-trigo-claro'

  return (
    <div className="min-h-dvh pb-16">
      <header className="madera text-crema">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4">
          <h1 className="font-letrero text-3xl font-bold">Actividad</h1>
          <Boton variante="secundario" icono={LogOut} className="text-cacao" onClick={() => void panelDev.salir()}>
            Salir
          </Boton>
        </div>
        <dl className="mx-auto grid max-w-5xl grid-cols-2 gap-x-4 gap-y-3 px-4 pb-6 sm:grid-cols-4">
          {[
            ['Visitas al menú', cuantos('visita')],
            ['Ingresos', delPeriodo.filter((e) => e.detalle === 'Entró a la operación').length],
            ['Equipos distintos', equipos.length],
            ['Acciones', delPeriodo.length - cuantos('visita')],
          ].map(([nombre, valor]) => (
            <div key={nombre}>
              <dt className="text-sm text-trigo">{nombre}</dt>
              <dd className="text-4xl font-extrabold tabular-nums">{valor}</dd>
            </div>
          ))}
        </dl>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(PERIODOS) as Periodo[]).map((p) => (
            <button key={p} type="button" className={chip} aria-pressed={p === periodo} onClick={() => setPeriodo(p)}>
              {PERIODOS[p]}
            </button>
          ))}
          <label className="ml-auto flex min-h-11 items-center gap-2 font-bold">
            <input type="checkbox" className="size-5 accent-cacao" checked={sinMios} onChange={(e) => setSinMios(e.target.checked)} />
            Ocultar mis equipos
          </label>
        </div>
        <div className="mt-3">
          <Aviso>{fallo ?? error}</Aviso>
        </div>
        {!eventos && !fallo && <Cargando />}

        {eventos && (
          <div className="mt-4 gap-8 lg:grid lg:grid-cols-[20rem_1fr]">
            <section>
              <h2 className="mb-2 border-b-2 border-trigo pb-1 text-xl font-extrabold">Equipos</h2>
              {equipos.length === 0 && <p className="text-corteza">Ninguno en este periodo.</p>}
              <ul className="space-y-3">
                {equipos.map((q) => (
                  <Tarjeta
                    key={q.id}
                    equipo={q}
                    titulo={llamar({ equipo: q.id, aparato: q.aparato })}
                    ficha={ficha(q.id)}
                    elegido={solo === q.id}
                    alElegir={() => setSolo(solo === q.id ? null : q.id)}
                    alMarcar={(cambio) => marcar(q.id, cambio)}
                  />
                ))}
              </ul>
            </section>

            <section className="mt-8 min-w-0 lg:mt-0">
              <h2 className="mb-2 border-b-2 border-trigo pb-1 text-xl font-extrabold">Lo que ha pasado</h2>
              <div className="flex gap-2 overflow-x-auto pb-2">
                <button type="button" className={chip} aria-pressed={!tipo} onClick={() => setTipo(null)}>
                  Todo
                </button>
                {(Object.keys(TIPOS) as Tipo[])
                  .filter((t) => cuantos(t) > 0)
                  .map((t) => (
                    <button key={t} type="button" className={chip} aria-pressed={tipo === t} onClick={() => setTipo(tipo === t ? null : t)}>
                      {TIPOS[t]} {cuantos(t)}
                    </button>
                  ))}
              </div>
              {visibles.length === 0 && (
                <Vacio icono={Eye} titulo="Sin actividad">
                  Aquí aparece lo que se haga desde que se publicó el registro.
                </Vacio>
              )}
              {[...dias].map(([dia, lista]) => (
                <div key={dia} className="mt-4">
                  <h3 className="font-extrabold text-corteza first-letter:uppercase">{dia}</h3>
                  <ul className="divide-y divide-linea">
                    {lista.map((e) => {
                      const Icono = ICONOS[e.tipo] ?? Eye
                      return (
                        <li key={e.id} className="flex gap-3 py-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-trigo-claro">
                            <Icono className="size-5" aria-hidden />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold break-words">{e.detalle}</p>
                            <p className="text-sm text-corteza">
                              {e.usuario || 'Cliente'} · {llamar(e)}
                            </p>
                          </div>
                          <time className="shrink-0 text-sm tabular-nums">{HORA.format(e.fecha)}</time>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
              {eventos.length === MAXIMO && (
                <p className="mt-3 text-sm text-corteza">Se muestran los {MAXIMO} registros más recientes.</p>
              )}
              {eventos.length > 0 && (
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  {confirmando ? (
                    <>
                      <p className="font-bold">Se borrará todo el registro y no se puede recuperar.</p>
                      <Boton
                        variante="peligro"
                        ocupado={ocupado}
                        onClick={async () => (await ejecutar(panelDev.borrarTodo)) && setConfirmando(false)}
                      >
                        Borrar todo
                      </Boton>
                      <Boton variante="suave" onClick={() => setConfirmando(false)}>
                        Cancelar
                      </Boton>
                    </>
                  ) : (
                    <Boton variante="suave" icono={Trash2} onClick={() => setConfirmando(true)}>
                      Borrar el registro
                    </Boton>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  )
}

function Tarjeta({
  equipo: q,
  titulo,
  ficha,
  elegido,
  alElegir,
  alMarcar,
}: {
  equipo: Equipo
  titulo: string
  ficha: Nombres[string]
  elegido: boolean
  alElegir: () => void
  alMarcar: (c: Partial<Nombres[string]>) => void
}) {
  const movil = /^(Android|iPhone)/.test(q.aparato)
  return (
    <li className={`rounded-xl border-2 bg-white p-3 ${elegido ? 'border-cacao' : 'border-linea'}`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-extrabold break-words">{titulo}</p>
          <p className="text-sm text-corteza">
            {q.aparato} · {q.usuarios.join(', ') || 'Solo como cliente'}
          </p>
          <p className="text-sm text-corteza">
            Última vez {CORTA.format(q.ultima)} · {q.acciones} registros
          </p>
        </div>
        <BotonIcono
          icono={movil ? Smartphone : Monitor}
          nombre={elegido ? 'Ver todos los equipos' : `Ver solo ${titulo}`}
          aria-pressed={elegido}
          onClick={alElegir}
        />
      </div>
      <input
        className="entrada mt-2"
        aria-label={`Nombre para ${titulo}`}
        placeholder="Ponerle un nombre"
        maxLength={30}
        value={ficha.nombre}
        onChange={(e) => alMarcar({ nombre: e.target.value })}
      />
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className="size-5 accent-cacao" checked={ficha.mio} onChange={(e) => alMarcar({ mio: e.target.checked })} />
        Es mío
      </label>
    </li>
  )
}
