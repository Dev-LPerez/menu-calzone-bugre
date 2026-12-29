import { WifiOff } from 'lucide-react'
import { useConexion } from '../ganchos'

export function SinConexion({ children }: { children: string }) {
  if (useConexion()) return null
  return (
    <p
      role="status"
      className="no-imprimir sticky top-0 z-30 flex items-center justify-center gap-2 bg-tomate px-4 py-2 text-center font-bold text-white"
    >
      <WifiOff className="size-5 shrink-0" aria-hidden />
      {children}
    </p>
  )
}
