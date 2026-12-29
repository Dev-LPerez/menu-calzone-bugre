# Stack: menú digital Calzone del bugre

**Versión inicial (0.6), 28 de diciembre de 2026.** Los códigos RF y RNF se refieren a `requerimientos.md`.

## Arquitectura

Una sola aplicación frontend conectada directamente a Firebase, sin servidor propio. Los paneles del personal y del administrador se cargan aparte, para que el cliente solo descargue el menú.

```text
Cliente (QR) ─────┐
Personal ─────────┼──> Aplicación web en Netlify ──> Firebase Auth
Administrador ────┘                              └─> Cloud Firestore (NoSQL)
```

## Tecnologías

| Necesidad | Herramienta | Para qué se usa |
| --- | --- | --- |
| Interfaz | React + TypeScript | Pantallas y tipos de datos |
| Compilación | Vite | Desarrollo y versión de producción |
| Estilos | Tailwind CSS | Diseño pensado primero para celular |
| Navegación | React Router | Rutas del menú y de los paneles |
| Estado | Zustand | Comanda en edición y sesión |
| Formularios | React Hook Form + Zod | Formularios y validación |
| Iconos | lucide-react | Iconos SVG |
| QR | qrcode.react | Código QR con la URL del menú |
| Animaciones del menú | CSS y GSAP (ScrollTrigger, Draggable), que se descarga aparte | Entrada, desplazamiento y detalle del producto |
| Animaciones de la operación | Motion | Listas, hojas, confirmaciones y barras |
| Lector de QR | jsQR, que se descarga al escanear | Recibir el pedido del cliente con la cámara |
| Informes | jsPDF y fflate | PDF vectorial y Excel con gráficos propios; se descargan solo al pedirlos |
| Letras | Fontsource: Lobster Two y Nunito | Tipografía parecida a la del logo, servida por la propia aplicación |
| Tareas de administración | firebase-admin | Solo en `scripts/`: crear el administrador y pasar el menú a producción |
| Fotos | browser-image-compression | Comprimir fotos antes de guardarlas |
| Acceso | Firebase Auth | Usuarios y contraseñas |
| Base de datos | Cloud Firestore | Menú, comandas y permisos en tiempo real |
| Pruebas | Vitest + emulador de Firebase | Cálculos, flujos y reglas de seguridad |
| Entorno | Docker + Docker Compose | Levantar la aplicación y Firebase local |
| Alojamiento | Netlify | Publicar la aplicación |

No se usa Next.js: el proyecto no necesita servidor.

## Entorno con Docker

Todo se levanta con `docker compose up`, sin instalar Node, Java ni Firebase en el computador.

| Contenedor | Qué ejecuta | Puerto |
| --- | --- | --- |
| `app` | La aplicación con Vite | 5173 |
| `firebase` | Emulador de Firebase: Auth, Firestore y su panel | 9099, 8080 y 4000 |

- La imagen de `firebase` lleva Node.js 22 y JDK 25 o superiores, que son los [requisitos del emulador](https://firebase.google.com/docs/emulator-suite/install_and_configure).
- Los datos de prueba se guardan en una carpeta local para no perderlos al apagar los contenedores.
- Docker se usa para desarrollar y probar. En producción, Netlify publica la versión compilada y los datos viven en Firebase.

## Inicio de sesión

- La persona escribe solo su usuario. La aplicación lo convierte en un correo interno, por ejemplo `maria@operacion.local`.
- La contraseña tiene mínimo 6 caracteres.
- No hay recuperación de contraseña por correo, porque ese correo no existe.
- Si alguien del personal olvida su contraseña, el administrador le pone una nueva desde el panel (RF26). Por detrás, la aplicación crea una cuenta nueva de Firebase Auth para el mismo usuario y anula la anterior.
- Cada persona del personal tiene un identificador fijo, distinto de su cuenta de acceso. Las comandas se guardan con ese identificador, así que su historial no se pierde.

## Datos en Firestore (propuesta)

| Colección | Contenido |
| --- | --- |
| `negocio` | Nombre y logo |
| `categorias` | Nombre y orden |
| `fotos` | Foto de cada producto, separada para cargarla solo cuando aparece en pantalla |
| `productos` | Nombre, descripción, versión de la foto, categoría, precio, tamaños, adiciones específicas y agotado |
| `adicionesGenerales` | Nombre, precio y dónde aplican |
| `comandas` | Consecutivo, productos con su categoría y precios del momento, adiciones, notas, total, estado, medio de pago, quién la tomó, y fecha y hora de creación y de cierre |
| `costos` | Costo de cada producto, tamaño y adición, con la fecha desde la que rige. Solo administrador |
| `comprobantes` | Foto de la transferencia, separada de la comanda para que las listas carguen rápido |
| `recibos` | Constancia de que un pedido de cliente ya es comanda; la lee su celular y sirve para no duplicar |
| `usuarios` | Identificador fijo, nombre, rol, permisos y si está activo |
| `accesos` | Cuenta de acceso vigente de cada usuario |
| `logins` | Versión de la cuenta de cada nombre de usuario, para saber con qué correo interno entrar |
| `contadores` | Último número de comanda |

## Cómo se cumplen los puntos delicados

- **Sin duplicados (RNF06 y RNF09):** el identificador se genera en el celular. Una transacción revisa si la comanda ya existe antes de asignarle número.
- **Comandas cerradas (RNF08):** las reglas de Firestore rechazan cambios posteriores al cierre, salvo la corrección del administrador, que exige crear a la vez su constancia en `comandas/{id}/correcciones`.
- **Sin conexión (RNF14):** la caché sirve para consultar el menú y solo la usa el menú público; `/operacion` trabaja en memoria para no depender de otras pestañas. La aplicación bloquea guardar y cerrar para que no queden cambios pendientes sin avisar.
- **Reportes (RF19 a RF23 y RF25):** se calculan en la aplicación al leer las comandas cerradas del rango elegido, sin otro servicio. Cada comanda leída cuenta como una lectura: un mes con 100 comandas diarias gasta unas 3.000 de las 50.000 del día. Por eso se consultan a pedido y no en tiempo real.
- **Dos personas a la vez (RNF09):** si dos personas guardan al mismo tiempo, la aplicación relee el contador y repite la transacción con el número siguiente.
- **Límite conocido:** las reglas de Firestore no pueden sumar los productos de una comanda, así que no comprueban que el total coincida. Lo calcula la aplicación. Una usuaria con conocimientos técnicos podría enviar otro total, y quedaría a su nombre.
- **Costos privados (RNF16):** Firestore entrega documentos completos y no puede ocultar un solo campo. Por eso los costos van en su propia colección y nunca dentro de `productos` ni de `comandas`.
- **Costo del momento (RNF10):** el personal crea la comanda, pero no puede leer los costos, así que la comanda no los guarda. Cuando el dueño cambia un costo, se agrega un registro nuevo con su fecha y el anterior se conserva. El reporte toma el costo que regía al crear la comanda.

## Límites de los planes gratuitos

Consultados el 28 de diciembre de 2026.

| Servicio | Límite | Qué implica |
| --- | --- | --- |
| [Firestore](https://firebase.google.com/pricing?hl=EN) | 50.000 lecturas y 20.000 escrituras al día, 1 GiB guardado | Conviene paginar las comandas y comprimir las fotos |
| [Firebase Storage](https://firebase.google.com/pricing?hl=EN) | No está en el plan gratuito | Las fotos se guardan comprimidas en Firestore, donde cada documento admite hasta 1 MiB |
| [Netlify](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/how-credits-work/) | 300 créditos al mes: 15 por publicación y 20 por GB transferido | Máximo 20 publicaciones al mes, menos según el tráfico. Si se agotan, se pausan todos los sitios de la cuenta |

## Arquitectura limpia

El código se separa en capas y las dependencias apuntan siempre hacia el dominio.

| Carpeta | Contenido | Puede usar |
| --- | --- | --- |
| `src/dominio` | Entidades y reglas del negocio: totales, ganancias, estados de la comanda | Nada externo |
| `src/aplicacion` | Casos de uso y las interfaces de lo que necesitan (repositorios, sesión) | `dominio` |
| `src/infraestructura` | Implementaciones con Firebase y compresión de fotos | `aplicacion` y `dominio` |
| `src/presentacion` | Pantallas, componentes, rutas y estado con React | `aplicacion` y `dominio` |

`src/main.tsx` une las capas: crea las implementaciones y las entrega a la presentación. Las reglas de Firestore siguen siendo la barrera de seguridad (RNF11).
