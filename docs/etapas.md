# Registro de etapas

| Etapa | Alcance | Requerimientos | Estado |
| --- | --- | --- | --- |
| 0 | Entorno: Vite, Docker, emulador de Firebase y reglas cerradas | — | Terminada (2026-12-28) |
| 1 | Base: arquitectura limpia, diseño e inicio de sesión con roles | RF06, RNF11, RNF12, RNF13 | Terminada (2026-12-29) |
| 2 | Administración del menú, fotos, nombre y logo | RF14, RF15, RF29, RNF02 | Terminada (2026-12-29) |
| 3 | Menú del cliente y código QR | RF01 a RF05, RNF01, RNF03, RNF04 | Terminada (2026-12-29) |
| 4 | Comandas | RF07 a RF12, RF27, RNF06 a RNF10, RNF14 | Terminada (2026-12-29) |
| 5 | Usuarios, permisos y comandas cerradas | RF13, RF16 a RF18, RF26, RF28, RNF05 | Terminada (2026-12-29) |
| 6 | Costos, ganancias y reportes | RF19 a RF25, RNF16 | Terminada (2026-12-29) |
| 7 | Publicación en Netlify y Firebase | RNF15 | Preparada; falta conectar las cuentas |

## Detalle

- **1. Base:** capas de `docs/stack.md`, colores y letras del logo, inicio de sesión en `/operacion` y reglas de Firestore. El primer administrador se crea con `npm run crear-admin`.
- **2. Administración del menú:** categorías con orden, productos con tamaños y adiciones, adiciones generales por categoría o producto, fotos comprimidas, nombre, logo y QR.
- **3. Menú del cliente:** se actualiza en vivo, carga las fotos al bajar y queda en la caché del dispositivo.
- **4. Comandas:** crear, editar, cobrar y anular con razón. Las pruebas encontraron que dos personas del personal guardando a la vez podían recibir un rechazo; ahora se reintenta con el número siguiente.
- **5. Equipo e historial:** permisos por persona, desactivación y cambio de contraseña inmediatos, comandas cerradas y anuladas por fecha y por páginas.
- **6. Costos y reportes:** costos con fecha, ganancia y margen, con aviso de lo vendido sin costo.
- **7. Publicación:** `netlify.toml`, guía en el `README.md` y script para pasar el menú a producción. Sin probar contra cuentas reales.

## Correcciones tras la primera prueba (2026-12-29)

- Con el menú abierto en otra pestaña, `/operacion` no dejaba entrar hasta recargar. Ahora la operación no comparte la caché guardada.
- Si fallaba la carga del usuario, los siguientes intentos no hacían nada. Ahora se cierra la cuenta y se puede reintentar.
- Al cerrar sesión se vuelve a la pantalla inicial y se descarta el pedido a medias.
- Las fotos de productos abrían la galería. Ahora los productos y el comprobante tienen "Tomar foto" y "Galería".
- Se recorrieron en el navegador los casos de uso de RF01 a RF29 en un proyecto de prueba aparte.

## Rediseño con animaciones (2026-12-29, rama `rediseno-menu`)

- Menú del cliente: el nombre del negocio como portada, categorías con ambiente propio y detalle de cada producto con tamaño, adiciones y precio al instante (RF30). No envía pedidos.
- Operación: las comandas salen y se acomodan, el total rueda, avisos al guardar, cobrar y anular, hojas que se cierran arrastrando y barras de reportes que crecen.
- Verificado: 31 pruebas y 46 casos de uso en navegador; teclado, arrastre y movimiento reducido.
- Carga en 4G simulada, primera visita: 1,7 s en celular normal, igual que antes; en uno cuatro veces más lento, entre 3,8 y 4,5 s (antes 4,0 a 4,3 s). La meta de 3 s no se cumple en ese último caso, ni antes ni ahora.
- Observado una vez en cuatro corridas completas: el ingreso del personal se quedó cargando. No se repitió en tres corridas ni en 15 entradas seguidas; sin causa identificada.

## Mi pedido, QR y código (2026-12-29, rama `rediseno-menu`)

- El cliente arma su pedido (RF31) y lo muestra como lista, QR y código de 4 números (RF32).
- El personal lo recibe como comanda nueva sin guardar y la confirma de voz (RF33).
- Verificado: 37 pruebas, incluidas las reglas de las listas, y 51 casos de uso en navegador. El escaneo con la cámara de un celular real no se ha probado.
- Pendiente de seguridad anotado en `CLAUDE.md`.

## Escáner de QR en la operación (2026-12-29, rama `rediseno-menu`)

- "Escanear QR" en Recibir pedido: cámara en vivo con `https`; sin él, foto del QR.
- Verificado sobre la versión compilada: cámara simulada (abre la comanda y se apaga después), foto por `http` desde la IP de la red, permiso negado, 38 pruebas y 51 casos de uso. Falta probar con la cámara de un celular real y en Netlify.
- Corrección (encontrada probando en un celular): al volver de la cámara, el servidor de desarrollo recargaba la página y la foto se perdía. Se añadió `MODO=movil` para servir la app compilada y un aviso mientras se lee la foto o si la página se recarga.

## Revisión para iPhone (2026-12-29, rama `rediseno-menu`)

- Probado con WebKit (motor de Safari) en Windows con medidas de iPhone, no en un iPhone real.
- Corregido: en Safari se perdía el toque en "Agregar" si el precio estaba rodando.
- Corregido: el ingreso se rendía al primer corte de conexión; ahora reintenta las lecturas.
- Añadido: si la operación tarda más de 12 s en cargar, ofrece volver a cargar. Se vio quedarse girando y no se ha encontrado la causa.
- Mejor corrida en WebKit: 50 de 51 casos (la otra es cómo WebKit devuelve el texto del nombre; en pantalla se ve bien). Otras corridas fallaron por cuelgues de la herramienta. En Chrome, 51 de 51.
- Sin probar: cámara de un iPhone real, cámara en vivo con `https`.
- Requiere iOS 16.4 o posterior.

## Ideas de la reunión (2026-12-29, rama `rediseno-menu`, RF34 a RF40)

- Confirmación animada al cliente, edición desde "Mi pedido", pedidos sin duplicar, identificador en la comanda, recomendados, descuentos y reportes rediseñados con la skill `taste-skill`.
- Etiqueta `antes-de-ideas`: el punto anterior, por si hay que volver.
- Las pruebas se hicieron en un emulador aparte (puertos `VITE_PUERTO_FIRESTORE` y `VITE_PUERTO_AUTH`), sin tocar los datos del negocio.
- Verificado: 52 pruebas; 58 de 58 casos de uso en Chrome; 57 de 58 en WebKit con medidas de iPhone (la otra es cómo WebKit devuelve el texto del nombre).
- Sin probar: celulares reales y la confirmación tras estar sin internet en un celular real.

## Registro de actividad (2026-12-29, temporal, RF51)

- Se anotan visitas, pedidos de clientes, ingresos y cambios en la colección `registro`. Solo la lee la cuenta de `/dev`.
- La cuenta se crea con `npm run crear-dev -- --produccion`. Las reglas hay que publicarlas.
- Para quitarlo: revertir el commit `feat(dev)`, publicar las reglas y borrar `registro` y `desarrolladores`.
