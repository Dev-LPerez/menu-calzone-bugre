/**
 * Lee las hojas de la plantilla y dice qué se creará y qué se actualizará. Todo se busca por
 * nombre, así que volver a importar el mismo archivo no duplica nada. No borra nada.
 */
import { claveAdicion, claveProducto, claveTamano, costoActual, type Costos } from './costos'
import { soloDigitos } from './formato'
import type { AdicionGeneral, Categoria, Id, Menu, Opcion, Producto } from './modelo'

/** Filas de cada hoja tal como vienen del archivo, incluida la del encabezado. */
export type Hojas = Record<string, string[][]>

export const PLANTILLA = {
  Negocio: ['Nombre del negocio'],
  Categorias: ['Categoría'],
  Productos: [
    'Categoría',
    'Producto',
    'Tamaño',
    'Precio',
    'Costo',
    'Descripción',
    'Descuento %',
    'Recomendado',
  ],
  Adiciones: ['Adición', 'Precio', 'Costo', 'En las categorías', 'En los productos'],
}

export const INSTRUCCIONES = [
  'Llene las hojas desde la fila 2. No cambie los nombres de las hojas ni los títulos.',
  'Negocio: el nombre que ven los clientes. Déjelo vacío para no cambiarlo.',
  'Categorias: una por fila, en el orden en que deben salir en el menú.',
  'Productos: una fila por producto. Si tiene tamaños, una fila por cada tamaño, repitiendo el nombre.',
  'Descripción, descuento y recomendado se toman de la primera fila de cada producto.',
  'Precio y costo van en pesos, sin decimales. El costo es opcional.',
  'Descuento: de 0 a 90. Recomendado: escriba Si o No.',
  'Adiciones: en las dos últimas columnas escriba categorías o productos, separados por punto y coma.',
  'Importar no borra nada. Lo que ya existe con el mismo nombre se actualiza.',
  'Las fotos y el logo se suben desde el panel.',
]

export interface Plan {
  negocio: string | null
  /** Todas las categorías, si alguna es nueva o cambia de orden. */
  categorias: Categoria[]
  productos: Producto[]
  adiciones: AdicionGeneral[]
  costos: { clave: string; valor: number }[]
  resumen: { nombre: string; nuevos: number; cambian: number }[]
  errores: string[]
}

const igual = (a: string) =>
  a
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()

export function planImportacion(
  hojas: Hojas,
  menu: Menu,
  negocioActual: string,
  costosActuales: Costos,
  nuevoId: () => Id,
): Plan {
  const errores: string[] = []
  const costos = new Map<string, number>()

  /** Filas con algo escrito, con su número en la hoja. */
  const filas = (nombre: keyof typeof PLANTILLA) => {
    const hoja = hojas[nombre]
    if (!hoja) {
      errores.push(`Falta la hoja "${nombre}". Use la plantilla.`)
      return []
    }
    const titulos = PLANTILLA[nombre]
    if (titulos.some((t, i) => igual(hoja[0]?.[i] ?? '') !== igual(t))) {
      errores.push(`Los títulos de la hoja "${nombre}" no son los de la plantilla.`)
      return []
    }
    return hoja
      .slice(1)
      .map((celdas, i) => ({
        n: i + 2,
        c: titulos.map((_, j) => (celdas[j] ?? '').trim()),
        mal: (motivo: string) => {
          errores.push(`${nombre}, fila ${i + 2}: ${motivo}`)
        },
      }))
      .filter((f) => f.c.some(Boolean))
  }
  type Fila = ReturnType<typeof filas>[number]

  const nombreValido = (f: Fila, texto: string, que: string) => {
    if (!texto) f.mal(`falta ${que}.`)
    else if (texto.length > 80) f.mal(`${que} pasa de 80 letras.`)
    else return true
    return false
  }
  /** Acepta 18000, 18.000 o $18.000. null si está vacío o no sirve. */
  const pesos = (f: Fila, texto: string, que: string) => {
    if (!texto) return null
    const valor = Number(soloDigitos(texto))
    // Un decimal o un signo menos cambiaría el valor al quitar los símbolos.
    if (!/^\$?\s*(\d{1,3}([.,]\d{3})+|\d+)$/.test(texto) || valor > 100_000_000) {
      f.mal(`${que} "${texto}" no es un valor en pesos.`)
      return null
    }
    return valor
  }
  const anotarCosto = (clave: string, valor: number | null) => {
    if (valor !== null && valor !== costoActual(costosActuales, clave)) costos.set(clave, valor)
  }

  const negocio = filas('Negocio')[0]
  const nombreNegocio =
    negocio && nombreValido(negocio, negocio.c[0]!, 'el nombre') ? negocio.c[0]! : null

  // Categorías: las de la hoja y las que solo aparezcan en Productos.
  const categorias = menu.categorias.map((c) => ({ ...c }))
  const porNombre = new Map(categorias.map((c) => [igual(c.nombre), c]))
  const enArchivo: Categoria[] = []
  let categoriasNuevas = 0
  const categoria = (nombre: string) => {
    let c = porNombre.get(igual(nombre))
    if (!c) {
      c = { id: nuevoId(), nombre, orden: 0 }
      porNombre.set(igual(nombre), c)
      categorias.push(c)
      categoriasNuevas++
    }
    if (!enArchivo.includes(c)) enArchivo.push(c)
    return c
  }
  for (const f of filas('Categorias'))
    if (nombreValido(f, f.c[0]!, 'la categoría')) categoria(f.c[0]!)

  const grupos = new Map<string, { categoria: Categoria; filas: Fila[] }>()
  for (const f of filas('Productos')) {
    const [nombreCategoria, nombre] = f.c as [string, string]
    const bien = [
      nombreValido(f, nombreCategoria, 'la categoría'),
      nombreValido(f, nombre, 'el producto'),
    ].every(Boolean)
    if (!bien) continue
    const c = categoria(nombreCategoria)
    const clave = `${c.id} ${igual(nombre)}`
    const grupo = grupos.get(clave) ?? { categoria: c, filas: [] }
    grupo.filas.push(f)
    grupos.set(clave, grupo)
  }

  let productosNuevos = 0
  const productos: Producto[] = []
  for (const { categoria: c, filas: suyas } of grupos.values()) {
    const primera = suyas[0]!
    const [, nombre, , , , descripcion, descuento, recomendado] = primera.c as string[]
    const actual = menu.productos.find(
      (p) => p.categoriaId === c.id && igual(p.nombre) === igual(nombre!),
    )
    if (!actual) productosNuevos++
    const id = actual?.id ?? nuevoId()

    const conTamano = suyas.filter((f) => f.c[2])
    if (conTamano.length && conTamano.length < suyas.length)
      primera.mal(`"${nombre}" mezcla filas con y sin tamaño.`)
    if (!conTamano.length && suyas.length > 1) suyas[1]!.mal(`"${nombre}" está repetido.`)

    let precio = 0
    const tamanos: Opcion[] = []
    for (const f of suyas) {
      const tamano = f.c[2]!
      const valor = pesos(f, f.c[3]!, 'el precio')
      if (!f.c[3]) f.mal('falta el precio.')
      const costo = pesos(f, f.c[4]!, 'el costo')
      if (!tamano) {
        precio = valor ?? 0
        anotarCosto(claveProducto(id), costo)
        continue
      }
      if (!nombreValido(f, tamano, 'el tamaño')) continue
      if (tamanos.some((t) => igual(t.nombre) === igual(tamano))) f.mal(`"${tamano}" está repetido.`)
      const tamanoId =
        actual?.tamanos.find((t) => igual(t.nombre) === igual(tamano))?.id ?? nuevoId()
      tamanos.push({ id: tamanoId, nombre: tamano, precio: valor ?? 0 })
      anotarCosto(claveTamano(id, tamanoId), costo)
    }

    if (descripcion!.length > 300) primera.mal('la descripción pasa de 300 letras.')
    if (descuento && !/^([1-8]?\d|90)\s*%?$/.test(descuento))
      primera.mal('el descuento es un número de 0 a 90.')
    if (recomendado && !['si', 'no'].includes(igual(recomendado)))
      primera.mal('en Recomendado escriba Si o No.')

    productos.push({
      id,
      nombre: nombre!,
      categoriaId: c.id,
      precio: tamanos.length ? Math.min(...tamanos.map((t) => t.precio)) : precio,
      tamanos,
      adiciones: actual?.adiciones ?? [],
      agotado: actual?.agotado ?? false,
      fotoVersion: actual?.fotoVersion ?? 0,
      // Una celda vacía deja lo que ya había.
      descripcion: descripcion || (actual?.descripcion ?? ''),
      descuento: descuento ? Number(soloDigitos(descuento)) : (actual?.descuento ?? 0),
      recomendado: recomendado ? igual(recomendado) === 'si' : (actual?.recomendado ?? false),
    })
  }

  const todos = [...productos, ...menu.productos.filter((p) => !productos.some((n) => n.id === p.id))]
  let adicionesNuevas = 0
  const adiciones: AdicionGeneral[] = []
  for (const f of filas('Adiciones')) {
    const [nombre, textoPrecio, textoCosto, enCategorias, enProductos] = f.c as string[]
    if (!nombreValido(f, nombre!, 'la adición')) continue
    if (adiciones.some((a) => igual(a.nombre) === igual(nombre!))) f.mal(`"${nombre}" está repetida.`)
    const actual = menu.adiciones.find((a) => igual(a.nombre) === igual(nombre!))
    if (!actual) adicionesNuevas++
    const id = actual?.id ?? nuevoId()
    const precio = pesos(f, textoPrecio!, 'el precio')
    if (!textoPrecio) f.mal('falta el precio.')
    anotarCosto(claveAdicion(id), pesos(f, textoCosto!, 'el costo'))

    const buscar = (texto: string, donde: { id: Id; nombre: string }[], que: string) =>
      texto
        .split(';')
        .map((t) => t.trim())
        .filter(Boolean)
        .flatMap((t) => {
          const hallados = donde.filter((d) => igual(d.nombre) === igual(t))
          if (!hallados.length) f.mal(`no existe ${que} "${t}".`)
          return hallados.map((d) => d.id)
        })
    adiciones.push({
      id,
      nombre: nombre!,
      precio: precio ?? 0,
      categorias: enCategorias
        ? buscar(enCategorias, categorias, 'la categoría')
        : (actual?.categorias ?? []),
      productos: enProductos ? buscar(enProductos, todos, 'el producto') : (actual?.productos ?? []),
    })
  }

  // El orden del archivo manda; lo que no esté en él queda después.
  const ordenadas = [...enArchivo, ...categorias.filter((c) => !enArchivo.includes(c))].map(
    (c, orden) => ({ ...c, orden }),
  )
  const cambiaCategorias = ordenadas.some((c) => {
    const antes = menu.categorias.find((a) => a.id === c.id)
    return !antes || antes.orden !== c.orden
  })

  return {
    negocio: nombreNegocio === negocioActual ? null : nombreNegocio,
    categorias: cambiaCategorias ? ordenadas : [],
    productos,
    adiciones,
    costos: [...costos].map(([clave, valor]) => ({ clave, valor })),
    resumen: [
      { nombre: 'Categorías', nuevos: categoriasNuevas, cambian: 0 },
      { nombre: 'Productos', nuevos: productosNuevos, cambian: productos.length - productosNuevos },
      { nombre: 'Adiciones', nuevos: adicionesNuevas, cambian: adiciones.length - adicionesNuevas },
    ],
    errores,
  }
}
