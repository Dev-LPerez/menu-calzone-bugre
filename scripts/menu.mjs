// Copia el negocio, el menú, las fotos y los costos entre el emulador y el Firebase real.
//   exportar: guarda todo en datos-emulador/menu.json
//   importar: lo carga; se detiene si el destino ya tiene productos
import { readFileSync, writeFileSync } from 'node:fs'
import { db } from './conexion.mjs'

const ARCHIVO = 'datos-emulador/menu.json'
const COLECCIONES = ['negocio', 'categorias', 'adicionesGenerales', 'fotos', 'productos', 'costos']
const accion = process.argv[2]

if (accion === 'exportar') {
  const datos = {}
  for (const nombre of COLECCIONES) {
    const { docs } = await db.collection(nombre).get()
    datos[nombre] = docs.map((d) => {
      const campos = d.data()
      if (nombre === 'costos') campos.desde = campos.desde.toDate().toISOString()
      return { id: d.id, campos }
    })
    console.log(`${nombre}: ${docs.length}`)
  }
  writeFileSync(ARCHIVO, JSON.stringify(datos))
  console.log(`Guardado en ${ARCHIVO}`)
} else if (accion === 'importar') {
  const datos = JSON.parse(readFileSync(ARCHIVO, 'utf8'))
  if (!(await db.collection('productos').limit(1).get()).empty) {
    console.error('El destino ya tiene productos. No se cambió nada.')
    process.exit(1)
  }
  for (const nombre of COLECCIONES) {
    // De a uno, porque las fotos pesan demasiado para un solo lote.
    for (const { id, campos } of datos[nombre]) {
      if (nombre === 'costos') campos.desde = new Date(campos.desde)
      await db.collection(nombre).doc(id).set(campos)
    }
    console.log(`${nombre}: ${datos[nombre].length}`)
  }
  console.log('Menú cargado.')
} else {
  console.error('Use: npm run menu -- exportar | importar [--produccion]')
  process.exit(1)
}
process.exit(0)
