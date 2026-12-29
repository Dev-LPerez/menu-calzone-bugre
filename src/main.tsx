import '@fontsource-variable/nunito/wght.css'
import '@fontsource/lobster-two/latin-700.css'
import { lazy, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import { compartirLista } from './infraestructura/compartirLista'
import { lecturaMenu } from './infraestructura/lecturaMenu'
import { App } from './presentacion/App'
import { ContextoCompartir, ContextoLectura, ContextoOperacion } from './presentacion/contexto'
import { seguirTeclado } from './presentacion/teclado'

const Operacion = lazy(async () => {
  const [{ serviciosOperacion }, { Operacion: Pantallas }] = await Promise.all([
    import('./composicion'),
    import('./presentacion/operacion/Operacion'),
  ])
  return {
    default: () => (
      <ContextoOperacion value={serviciosOperacion}>
        <Pantallas />
      </ContextoOperacion>
    ),
  }
})

seguirTeclado()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ContextoLectura value={lecturaMenu}>
      <ContextoCompartir value={compartirLista}>
        <BrowserRouter>
          <App Operacion={Operacion} />
        </BrowserRouter>
      </ContextoCompartir>
    </ContextoLectura>
  </StrictMode>,
)
