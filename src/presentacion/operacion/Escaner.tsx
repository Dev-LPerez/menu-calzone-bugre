import { Camera, ScanQrCode } from 'lucide-react'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { datosDeEnlace } from '../../dominio/lista'
import { Aviso, Boton, Cargando } from '../componentes/ui'
import { useServicios } from '../contexto'

const PAUSA = 200
// Algunos celulares cierran la página mientras está abierta la cámara y la foto se pierde.
const ESPERANDO_FOTO = 'esperando-foto'
const seRecargo = sessionStorage.getItem(ESPERANDO_FOTO) !== null
sessionStorage.removeItem(ESPERANDO_FOTO)
const FOTO_PERDIDA =
  'La página se recargó y no llegó la foto. Inténtelo otra vez o use el código.'
const OTRO_QR = 'Ese QR no es un pedido. Pídale al cliente que toque "Mostrar a la mesera".'

/** El navegador solo presta la cámara en vivo a páginas con https. */
const hayVideo = () => window.isSecureContext && !!navigator.mediaDevices?.getUserMedia

/**
 * Lee el QR del cliente sin salir de la aplicación: con la cámara en vivo cuando se puede,
 * y si no, con una foto.
 */
export function Escaner({ alLeer }: { alLeer: (datos: string) => void }) {
  const [abierto, setAbierto] = useState(false)
  const [enVivo, setEnVivo] = useState(hayVideo)
  const [aviso, setAviso] = useState<string | null>(seRecargo ? FOTO_PERDIDA : null)
  const [leyendo, setLeyendo] = useState(false)
  const foto = useRef<HTMLInputElement>(null)
  const { lectorQr } = useServicios()

  const recibir = (texto: string) => {
    const datos = datosDeEnlace(texto)
    if (datos === null) return setAviso(OTRO_QR)
    setAbierto(false)
    alLeer(datos)
  }

  const leerFoto = async (archivo: File) => {
    sessionStorage.removeItem(ESPERANDO_FOTO)
    setAviso(null)
    setLeyendo(true)
    try {
      const imagen = await createImageBitmap(archivo)
      const texto = await lectorQr.leer(imagen, imagen.width, imagen.height)
      imagen.close()
      if (texto) recibir(texto)
      else setAviso('No se vio el QR en la foto. Acérquese, sin reflejos, y tómela otra vez.')
    } catch {
      setAviso('No se pudo leer la foto. Inténtelo otra vez o use el código.')
    } finally {
      setLeyendo(false)
    }
  }

  return (
    <div className="space-y-3">
      <Boton
        icono={abierto ? Camera : ScanQrCode}
        ocupado={leyendo}
        variante={abierto ? 'suave' : undefined}
        className={`w-full ${abierto ? 'border border-[#b99b74]' : ''}`}
        onClick={() => {
          setAviso(null)
          if (!enVivo) {
            sessionStorage.setItem(ESPERANDO_FOTO, '1')
            return foto.current!.click()
          }
          setAbierto(!abierto)
        }}
      >
        {leyendo ? 'Leyendo la foto' : abierto ? 'Cerrar la cámara' : 'Escanear QR'}
      </Boton>
      {abierto && enVivo && (
        <Visor
          alLeer={recibir}
          alFallar={() => {
            setEnVivo(false)
            setAbierto(false)
            setAviso('No se pudo abrir la cámara aquí. Toque "Escanear QR" para tomar una foto.')
          }}
        />
      )}
      <input
        ref={foto}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        aria-label="Foto del QR"
        onChange={(e) => {
          const archivo = e.target.files?.[0]
          e.target.value = ''
          if (archivo) void leerFoto(archivo)
        }}
      />
      <Aviso>{aviso}</Aviso>
    </div>
  )
}

function Visor({ alLeer, alFallar }: { alLeer: (texto: string) => void; alFallar: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [listo, setListo] = useState(false)
  useCamara(video, alLeer, alFallar)
  return (
    <div className="relative overflow-hidden rounded-2xl bg-cacao-hondo">
      <video
        ref={video}
        muted
        playsInline
        onPlaying={() => setListo(true)}
        className="aspect-square w-full object-cover"
        aria-label="Cámara"
      />
      {!listo && (
        <div className="absolute inset-0 flex items-center justify-center text-crema">
          <Cargando />
        </div>
      )}
      <p className="bg-cacao-hondo px-4 py-2 text-center text-crema">
        Apunte al QR del cliente
      </p>
    </div>
  )
}

/** Enciende la cámara trasera, busca un QR cuadro a cuadro y la apaga al salir. */
function useCamara(
  video: RefObject<HTMLVideoElement | null>,
  alLeer: (texto: string) => void,
  alFallar: () => void,
) {
  const { lectorQr } = useServicios()
  const avisos = useRef({ alLeer, alFallar })
  avisos.current = { alLeer, alFallar }

  useEffect(() => {
    let cerrado = false
    let camara: MediaStream | undefined
    let espera: number | undefined
    let ultimo = ''

    const buscar = async () => {
      const v = video.current
      if (cerrado || !v) return
      if (v.videoWidth) {
        const texto = await lectorQr.leer(v, v.videoWidth, v.videoHeight)
        // Un QR ajeno se avisa una vez, no en cada cuadro.
        if (!cerrado && texto && texto !== ultimo) {
          ultimo = texto
          avisos.current.alLeer(texto)
        }
      }
      if (!cerrado) espera = window.setTimeout(() => void buscar(), PAUSA)
    }

    void (async () => {
      try {
        camara = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
        })
        // Si se salió mientras el navegador pedía permiso, se apaga de una vez.
        if (cerrado) return camara.getTracks().forEach((t) => t.stop())
        video.current!.srcObject = camara
        await video.current!.play()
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
  }, [video, lectorQr])
}
