import { Camera, ScanQrCode } from 'lucide-react'
import { useRef, useState } from 'react'
import { esPedido } from '../../dominio/lista'
import { Camara, hayVideo } from '../componentes/Camara'
import { Aviso, Boton } from '../componentes/ui'
import { useServicios } from '../contexto'

// Algunos celulares cierran la página mientras está abierta la cámara y la foto se pierde.
const ESPERANDO_FOTO = 'esperando-foto'
const seRecargo = sessionStorage.getItem(ESPERANDO_FOTO) !== null
sessionStorage.removeItem(ESPERANDO_FOTO)
const FOTO_PERDIDA =
  'La página se recargó y no llegó la foto. Inténtelo otra vez o use el código.'
const OTRO_QR = 'Ese QR no es un pedido. Pídale al cliente que toque "Mostrar al personal".'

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
  const ultimo = useRef('')

  const recibir = (texto: string) => {
    if (!esPedido(texto)) return setAviso(OTRO_QR)
    setAbierto(false)
    alLeer(texto)
  }

  // Un QR ajeno se avisa una vez, no en cada cuadro.
  const leerCuadro = async (v: HTMLVideoElement) => {
    const texto = await lectorQr.leer(v, v.videoWidth, v.videoHeight)
    if (texto && texto !== ultimo.current && v.isConnected) {
      ultimo.current = texto
      recibir(texto)
    }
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
          ultimo.current = ''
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
        <Camara
          instruccion="Apunte al QR del cliente."
          alCuadro={leerCuadro}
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
