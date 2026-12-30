import '@fontsource-variable/nunito/wght.css'
import '@fontsource/lobster-two/latin-700.css'
import { lazy, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import { anotar } from './infraestructura/bitacora'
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

// Página del desarrollador: no está enlazada en ninguna parte.
const Dev = lazy(async () => ({ default: (await import('./presentacion/dev/PanelDev')).PanelDev }))

// Registro de actividad (temporal): una visita por pestaña y cada pedido que arma un cliente.
if (window.location.pathname === '/' && !sessionStorage.getItem('visita')) {
  sessionStorage.setItem('visita', '1')
  void anotar('visita', 'Abrió el menú')
}
const compartir: typeof compartirLista = {
  ...compartirLista,
  async publicar(datos) {
    const codigo = await compartirLista.publicar(datos)
    void anotar('pedido', 'Armó un pedido y generó su código')
    return codigo
  },
}

seguirTeclado()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ContextoLectura value={lecturaMenu}>
      <ContextoCompartir value={compartir}>
        <BrowserRouter>
          <App Operacion={Operacion} Dev={Dev} />
        </BrowserRouter>
      </ContextoCompartir>
    </ContextoLectura>
  </StrictMode>,
)
