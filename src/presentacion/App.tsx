import { Suspense, type ComponentType } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { Cargando } from './componentes/ui'
import { MenuCliente } from './menu/MenuCliente'

export function App({ Operacion, Dev }: { Operacion: ComponentType; Dev: ComponentType }) {
  return (
    <Suspense fallback={<Cargando />}>
      <Routes>
        <Route path="/" element={<MenuCliente />} />
        <Route path="/operacion/*" element={<Operacion />} />
        <Route path="/dev" element={<Dev />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
