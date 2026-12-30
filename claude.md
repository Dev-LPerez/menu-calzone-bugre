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
- A quien atiende se le llama "personal" en todo texto visible y en la documentación. Por dentro el rol sigue siendo `'mesera'` (datos y reglas ya publicados).
- Permisos del personal: crear, editar y anular comandas; cobrar; marcar agotados.
- Anular una comanda abierta exige una razón. El administrador ve quién la anuló, cuándo y por qué.
- Por ahora todo funciona en local con Docker y el emulador. Netlify y Firebase se conectan después: dejar todo listo para ese momento.
- Ningún dato del negocio va en el código (nombre, logo, productos, precios, usuarios): todo se lee de la base de datos. Tampoco hay datos de muestra en el repositorio.
- Colores y tipografía: los del logo en `docs/marca/`.
- Rutas: el menú público está en `/`; el personal y el administrador entran por `/operacion`.

## Pendiente para cuando se construya

- El primer administrador se crea con un comando que recibe usuario y contraseña, sin guardarlos en archivos.
- El panel genera el QR con la URL del menú.
- Dejar un script para pasar el menú del emulador al Firebase real.
- Seguridad del código de pedido (`listas`): es lo único que se escribe sin iniciar sesión, así que alguien malintencionado puede crear listas basura, gastar cuota y ocupar códigos. Al conectar Firebase, activar App Check y revisar el límite. App Check ya está en el código; se activa con `VITE_RECAPTCHA_SITE_KEY` (README). Sin TTL: exige facturación, y las listas vencidas se reutilizan.

## Rediseño (2026-12-29, hecho en la rama `rediseno-menu`, falta que se apruebe para pasarlo a `main`)

- Skill `taste-skill`, en la rama `rediseno-menu`. Si choca con estas reglas, mandan estas.
- La experiencia debe ser muy buena para el cliente y para quienes operan (personal y administrador), con animaciones.
- Menú del cliente: abre cada producto, elige tamaño, adiciones, cantidad y nota, y arma "Mi pedido" (se guarda 3 horas solo en su celular).
- El personal lo recibe con "Escanear QR" (cámara en vivo solo con https; en local toma una foto) o con un código de 4 números; se abre como comanda nueva sin guardar, que confirma de voz con el cliente. Nada llega a cocina sin que el personal guarde.
- Animaciones: GSAP en el menú del cliente (se descarga aparte, después de mostrar el menú) y Motion en la operación. Respetan "reducir movimiento".

## Ideas de la reunión (2026-12-29, construidas en `rediseno-menu`, RF34 a RF40 en `docs/requerimientos.md`)

- El descuento se muestra como "descuento"; su uso queda a criterio del administrador (decidido).
- Las constancias de pedido (`recibos`) no se borran solas. Caben años en el plan gratuito; no usar TTL porque exige facturación.

## Registro de actividad (temporal)

- `/dev` muestra quién ha usado la aplicación. Es solo para el desarrollador: no se enlaza ni lo ve el administrador.
- Cuando se cierre el trato, preguntar si se elimina o se hace público. Cómo quitarlo: `docs/etapas.md`.
