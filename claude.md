MVP simple, sigue docs/, avanza por etapas, sin claves en el código, pregunta antes de salir del alcance

## Forma de trabajo

- Avanza por etapas, pero haz todo de corrido. Lleva el registro de las etapas trabajadas en `docs/etapas.md`.
- Commits con Conventional Commits, en español y sin coautor. Pequeños y trazables: un cambio lógico por commit.

## Diseño

- Usa la skill de frontend design.
- Sin emojis. Usa iconos SVG profesionales donde se requieran.

## Arquitectura

- Arquitectura limpia, con las capas descritas en `docs/stack.md`.

## Antes de construir

- Primero confirma que todo está entendido y espera la orden de empezar. Responder preguntas no es la orden.
- Si hay un detalle que no se debe olvidar, anótalo en este archivo.

## Contexto

- El MVP se le muestra al dueño el 29 de diciembre de 2026 para cerrar el trato.
- Colombia, pesos (COP) sin decimales, hora de Bogotá.
- No cargar logos ni imágenes en la aplicación ni en los datos de muestra. El logo y las fotos se configuran desde el panel del administrador. `docs/marca/` es solo referencia.
- Permisos de la mesera: crear, editar y anular comandas; cobrar; marcar agotados.
- Anular una comanda abierta exige una razón. El administrador ve quién la anuló, cuándo y por qué.
- Por ahora todo funciona en local con Docker y el emulador. Netlify y Firebase se conectan después: dejar todo listo para ese momento.
- Ningún dato del negocio va en el código (nombre, logo, productos, precios, usuarios): todo se lee de la base de datos. Tampoco hay datos de muestra en el repositorio.
- Colores y tipografía: los del logo en `docs/marca/`.
- Rutas: el menú público está en `/`; mesera y administrador entran por `/operacion`.

## Pendiente para cuando se construya

- El primer administrador se crea con un comando que recibe usuario y contraseña, sin guardarlos en archivos.
- El panel genera el QR con la URL del menú.
- Dejar un script para pasar el menú del emulador al Firebase real.
- Seguridad del código de pedido (`listas`): es lo único que se escribe sin iniciar sesión, así que alguien malintencionado puede crear listas basura, gastar cuota y ocupar códigos. Al conectar Firebase, activar App Check y revisar el límite. También falta borrar las listas vencidas (política TTL sobre `creada`).

## Rediseño (2026-12-29, hecho en la rama `rediseno-menu`, falta que se apruebe para pasarlo a `main`)

- Skill `taste-skill`, en la rama `rediseno-menu`. Si choca con estas reglas, mandan estas.
- La experiencia debe ser muy buena para el cliente y para quienes operan (mesera y administrador), con animaciones.
- Menú del cliente: abre cada producto, elige tamaño, adiciones, cantidad y nota, y arma "Mi pedido" (se guarda 3 horas solo en su celular).
- La mesera lo recibe con "Escanear QR" (cámara en vivo solo con https; en local toma una foto) o con un código de 4 números; se abre como comanda nueva sin guardar, que confirma de voz con el cliente. Nada llega a cocina sin que la mesera guarde.
- Animaciones: GSAP en el menú del cliente (se descarga aparte, después de mostrar el menú) y Motion en la operación. Respetan "reducir movimiento".

## Ideas anotadas (no construir hasta que se dé la orden)

- Confirmación al cliente: cuando la mesera guarda la comanda que recibió por QR o código, el celular del cliente muestra una animación de "su pedido quedó registrado".
- Identificador de la comanda, opcional y de texto libre, para saber de quién es: "La mesa tal", "Señores de rosado", "Joven de gorra", "Mesa de 6".
- La confirmación, si el cliente no tiene internet, llega cuando lo recupere.
- Editar desde "Mi pedido": cambiar tamaño, adiciones y nota sin borrar y volver a armar.
- Sin duplicados: si el pedido ya tiene comanda registrada, leer de nuevo el QR o el código actualiza esa comanda. Si la mesera ya la había cambiado, se le muestran las diferencias y ella confirma. Si ya está cobrada o anulada, se abre una nueva con lo que falte.
- "Recomendado de la casa": el administrador marca productos para destacarlos.
- Descuento por producto: el administrador pone el precio y un descuento, y el cliente lo ve como "descuento". El uso que se le dé queda a criterio del administrador (decidido).
- Administrador: mejorar la experiencia de los reportes.
- Todas estas ideas se desarrollan usando la skill `taste-skill` (para diseñar y revisar el resultado, no solo para revisarlo al final).
