/**
 * Envuelve los servicios de la operación para anotar lo que se hace, sin cambiar lo que hacen.
 * Para quitar el registro basta con dejar de usar `conBitacora`.
 */
import type { Tipo } from '../dominio/actividad'
import { dinero } from '../dominio/formato'
import type { Comanda, Id, Usuario } from '../dominio/modelo'
import type { ServiciosOperacion } from './puertos'

export interface Dependencias {
  anotar(tipo: Tipo, detalle: string, autor: Usuario | null): Promise<void>
  /** El nombre de un documento, para decir qué se cambió o se borró. */
  nombreDe(coleccion: string, id: Id): Promise<string>
}

export function conBitacora(
  s: ServiciosOperacion,
  { anotar, nombreDe }: Dependencias,
): ServiciosOperacion {
  let yo: Usuario | null = null
  const nota = (tipo: Tipo, detalle: string) => void anotar(tipo, detalle, yo)
  const nombre = (coleccion: string, id: Id) => nombreDe(coleccion, id).catch(() => id)

  /** Anota después, con los datos de la comanda, sin demorar a quien la guardó. */
  const comanda = (id: Id, texto: (c: Comanda) => string) => {
    const autor = yo
    void s.comandas
      .obtener(id)
      .then((c) => c && anotar('comanda', texto(c), autor))
      .catch(() => {})
  }
  const resumen = (c: Comanda) =>
    `${c.numero}${c.referencia ? ` (${c.referencia})` : ''} por ${dinero(c.total)}`

  return {
    ...s,
    sesion: {
      ...s.sesion,
      observar: (alCambiar) =>
        s.sesion.observar((estado) => {
          if (estado.tipo === 'dentro') {
            yo = estado.usuario
            // Una vez por pestaña, aunque la sesión ya estuviera abierta.
            if (sessionStorage.getItem('ingreso') !== yo.id) {
              sessionStorage.setItem('ingreso', yo.id)
              nota('ingreso', 'Entró a la operación')
            }
          }
          alCambiar(estado)
        }),
      async salir() {
        // Se anota antes de salir, porque después las reglas ya no lo permiten.
        await Promise.race([
          anotar('ingreso', 'Cerró la sesión', yo),
          new Promise((listo) => setTimeout(listo, 1500)),
        ])
        sessionStorage.removeItem('ingreso')
        await s.sesion.salir()
      },
    },
    comandas: {
      ...s.comandas,
      async crear(...args) {
        const numero = await s.comandas.crear(...args)
        const [, , total, , datos] = args
        nota(
          'comanda',
          `Guardó la comanda ${numero}${datos?.referencia ? ` (${datos.referencia})` : ''} por ${dinero(total)}`,
        )
        return numero
      },
      async editar(...args) {
        await s.comandas.editar(...args)
        comanda(args[0], (c) => `Cambió la comanda ${resumen(c)}`)
      },
      async cerrar(...args) {
        await s.comandas.cerrar(...args)
        comanda(args[0], (c) => `Cobró la comanda ${resumen(c)}, ${args[2]}`)
      },
      async anular(...args) {
        await s.comandas.anular(...args)
        comanda(args[0], (c) => `Anuló la comanda ${resumen(c)}: ${args[1]}`)
      },
      async corregir(...args) {
        await s.comandas.corregir(...args)
        nota('comanda', `Corrigió la comanda ${args[0].numero}: ${args[2]}`)
      },
    },
    edicion: {
      async guardarNegocio(n) {
        await s.edicion.guardarNegocio(n)
        nota('negocio', `Cambió los datos del negocio: ${Object.keys(n).join(', ')}`)
      },
      async guardarCategorias(c) {
        await s.edicion.guardarCategorias(c)
        nota('menu', `Guardó categorías: ${c.map((x) => x.nombre).join(', ')}`)
      },
      async eliminarCategoria(id) {
        const cual = await nombre('categorias', id)
        await s.edicion.eliminarCategoria(id)
        nota('menu', `Eliminó la categoría ${cual}`)
      },
      async guardarProducto(p, foto) {
        await s.edicion.guardarProducto(p, foto)
        const precios = p.tamanos.length
          ? p.tamanos.map((t) => `${t.nombre} ${dinero(t.precio)}`).join(', ')
          : dinero(p.precio)
        nota('menu', `Guardó ${p.nombre}: ${precios}${foto ? ', con foto nueva' : ''}`)
      },
      async eliminarProducto(id) {
        const cual = await nombre('productos', id)
        await s.edicion.eliminarProducto(id)
        nota('menu', `Eliminó el producto ${cual}`)
      },
      async guardarAdicion(a) {
        await s.edicion.guardarAdicion(a)
        nota('menu', `Guardó la adición ${a.nombre}: ${dinero(a.precio)}`)
      },
      async eliminarAdicion(id) {
        const cual = await nombre('adicionesGenerales', id)
        await s.edicion.eliminarAdicion(id)
        nota('menu', `Eliminó la adición ${cual}`)
      },
      async marcarAgotado(id, agotado) {
        await s.edicion.marcarAgotado(id, agotado)
        const autor = yo
        void nombre('productos', id).then((cual) =>
          anotar('menu', `Marcó ${cual} como ${agotado ? 'agotado' : 'disponible'}`, autor),
        )
      },
    },
    costos: {
      ...s.costos,
      async registrar(costos) {
        await s.costos.registrar(costos)
        if (costos.length) nota('costo', `Registró ${costos.length} costos`)
      },
    },
    usuarios: {
      ...s.usuarios,
      async crearMesera(...args) {
        await s.usuarios.crearMesera(...args)
        nota('usuario', `Creó el usuario ${args[0]}`)
      },
      async actualizar(id, cambios) {
        await s.usuarios.actualizar(id, cambios)
        const autor = yo
        const que =
          cambios.activo === undefined ? 'Cambió' : cambios.activo ? 'Activó' : 'Desactivó'
        void nombre('usuarios', id).then((cual) =>
          anotar('usuario', `${que} el usuario ${cual}`, autor),
        )
      },
      async cambiarClave(usuario, clave) {
        await s.usuarios.cambiarClave(usuario, clave)
        nota('usuario', `Cambió la contraseña de ${usuario.nombre}`)
      },
    },
  }
}
