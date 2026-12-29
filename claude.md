MVP simple, sigue docs/, avanza por etapas, sin claves en el código, pregunta antes de salir del alcance

## Forma de trabajo

- Avanza por etapas, pero haz todo de corrido. Lleva el registro de las etapas trabajadas en `docs/etapas.md`.
- Commits con Conventional Commits, en español y sin coautor.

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
- Por aprobar: `lucide-react`, `qrcode.react` y las fuentes Lobster Two y Nunito. Si se aprueban, agregarlos a `docs/stack.md`.
