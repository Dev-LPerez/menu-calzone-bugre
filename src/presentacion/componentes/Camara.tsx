import { Camera } from 'lucide-react'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { Boton, Cargando } from './ui'

const PAUSA = 200

/** El navegador solo presta la cámara en vivo a páginas con https. */
export const hayVideo = () => window.isSecureContext && !!navigator.mediaDevices?.getUserMedia

/** La cámara dentro de la aplicación: para leer cuadro a cuadro o para tomar una foto. */
export function Camara({
  instruccion,
  alFallar,
  alCuadro,
  alTomar,
}: {
  instruccion: string
  alFallar: () => void
  alCuadro?: (video: HTMLVideoElement) => Promise<void>
  /** Si se da, aparece el botón para tomar la foto. */
  alTomar?: (foto: File) => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const [listo, setListo] = useState(false)
  const { controles, ajustar, enfocar } = useCamara(video, alFallar, alCuadro)

  const tomar = () => {
    const v = video.current!
    const lienzo = document.createElement('canvas')
    lienzo.width = v.videoWidth
    lienzo.height = v.videoHeight
    lienzo.getContext('2d')!.drawImage(v, 0, 0)
    lienzo.toBlob(
      (b) => (b ? alTomar!(new File([b], 'foto.jpg', { type: 'image/jpeg' })) : alFallar()),
      'image/jpeg',
      0.92,
    )
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-cacao-hondo">
      <video
        ref={video}
        muted
        playsInline
        onPlaying={() => setListo(true)}
        onClick={enfocar}
        // Para una foto se ve el cuadro completo: es lo que se guarda.
        className={alTomar ? 'max-h-[55vh] min-h-64 w-full object-contain' : 'aspect-square w-full object-cover'}
        aria-label="Cámara"
      />
      {!listo && (
        <div className="absolute inset-0 flex items-center justify-center text-crema">
          <Cargando />
        </div>
      )}
      <div className="space-y-1 bg-cacao-hondo px-4 py-2 text-crema">
        <p className="text-center">{instruccion} Toque la imagen para enfocar.</p>
        {controles.map((c) => (
          <label key={c.id} className="flex min-h-11 items-center gap-3 font-bold">
            <span className="w-20 shrink-0">{c.nombre}</span>
            <input
              type="range"
              className="min-w-0 flex-1 accent-trigo"
              min={c.min}
              max={c.max}
              step={c.paso}
              value={c.valor}
              onChange={(e) => ajustar(c.id, Number(e.target.value))}
            />
          </label>
        ))}
        {alTomar && (
          <Boton variante="secundario" icono={Camera} disabled={!listo} onClick={tomar} className="w-full bg-trigo! text-cacao!">
            Capturar
          </Boton>
        )}
      </div>
    </div>
  )
}

interface Control {
  id: 'focusDistance' | 'zoom'
  nombre: string
  min: number
  max: number
  paso: number
  valor: number
}

/** Cada celular deja ajustar cosas distintas; el iPhone no permite mover el enfoque. */
function controlesDe(pista: MediaStreamTrack): Control[] {
  const posibles = (pista.getCapabilities?.() ?? {}) as Record<
    string,
    { min: number; max: number; step?: number } | undefined
  >
  const actuales = pista.getSettings() as Record<string, number | undefined>
  const nombres = [
    ['focusDistance', 'Enfoque'],
    ['zoom', 'Acercar'],
  ] as const
  return nombres.flatMap(([id, nombre]) => {
    const r = posibles[id]
    return r && r.max > r.min
      ? [{ id, nombre, min: r.min, max: r.max, paso: r.step || 0.1, valor: actuales[id] ?? r.min }]
      : []
  })
}

/** Lo que la cámara no admita se ignora. */
const aplicar = (pista: MediaStreamTrack, ajuste: Record<string, string | number>) =>
  pista.applyConstraints({ advanced: [ajuste as MediaTrackConstraintSet] }).catch(() => {})

/** Enciende la cámara trasera, entrega cuadros si se piden y la apaga al salir. */
function useCamara(
  video: RefObject<HTMLVideoElement | null>,
  alFallar: () => void,
  alCuadro?: (video: HTMLVideoElement) => Promise<void>,
) {
  const avisos = useRef({ alFallar, alCuadro })
  avisos.current = { alFallar, alCuadro }
  const pista = useRef<MediaStreamTrack>(null)
  const [controles, setControles] = useState<Control[]>([])

  useEffect(() => {
    let cerrado = false
    let camara: MediaStream | undefined
    let espera: number | undefined

    const buscar = async () => {
      const v = video.current
      if (cerrado || !v || !avisos.current.alCuadro) return
      if (v.videoWidth) await avisos.current.alCuadro(v)
      if (!cerrado) espera = window.setTimeout(() => void buscar(), PAUSA)
    }

    void (async () => {
      try {
        camara = await navigator.mediaDevices.getUserMedia({
          // Más resolución deja leer el QR desde más lejos, donde sí enfoca.
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1920 },
          },
        })
        // Si se salió mientras el navegador pedía permiso, se apaga de una vez.
        if (cerrado) return camara.getTracks().forEach((t) => t.stop())
        video.current!.srcObject = camara
        await video.current!.play()
        pista.current = camara.getVideoTracks()[0]!
        setControles(controlesDe(pista.current))
        void aplicar(pista.current, { focusMode: 'continuous' })
        await buscar()
      } catch {
        if (!cerrado) avisos.current.alFallar()
      }
    })()

    return () => {
      cerrado = true
      window.clearTimeout(espera)
      camara?.getTracks().forEach((t) => t.stop())
    }
  }, [video])

  const ajustar = (id: Control['id'], valor: number) => {
    setControles((todos) => todos.map((c) => (c.id === id ? { ...c, valor } : c)))
    if (pista.current)
      void aplicar(
        pista.current,
        id === 'focusDistance' ? { focusMode: 'manual', focusDistance: valor } : { zoom: valor },
      )
  }

  /** Vuelve al enfoque automático y lo hace buscar de nuevo. */
  const enfocar = async () => {
    if (!pista.current) return
    await aplicar(pista.current, { focusMode: 'single-shot' })
    await aplicar(pista.current, { focusMode: 'continuous' })
  }

  return { controles, ajustar, enfocar }
}
