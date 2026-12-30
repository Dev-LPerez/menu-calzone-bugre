# Menú digital

Menú público para los clientes en `/` y operación del negocio en `/operacion`.
Requerimientos, stack y registro de etapas en `docs/`.

## Usarlo en este computador

Solo se necesita Docker Desktop.

```bash
docker compose up --build -d
docker compose exec app npm run crear-admin
```

El segundo comando pregunta usuario, nombre y contraseña del administrador; no quedan en ningún
archivo del proyecto. Repetirlo con el mismo usuario le cambia la contraseña.

| Qué | Dirección |
| --- | --- |
| Menú del cliente | http://localhost:5173 |
| Personal y administrador | http://localhost:5173/operacion |
| Panel del emulador | http://localhost:4000 |

La base empieza vacía. Orden sugerido: Negocio y QR, Categorías, Productos, Adiciones, Costos,
Equipo.

Para apagar: `docker compose stop`. Los datos se guardan en `datos-emulador/` en ese momento, así
que conviene apagarlo así y no cerrar Docker de golpe.

### Mostrarlo en un celular

El computador y el celular deben estar en la misma wifi. En PowerShell:

```powershell
$env:IP_PUERTOS = '0.0.0.0'; docker compose up -d
ipconfig   # busque la dirección IPv4, por ejemplo 192.168.1.20
```

Abra `http://IP-DEL-COMPUTADOR:5173`. Para que el QR sirva en el celular, abra también el panel
del administrador con esa dirección. Si no carga, permita Docker en el firewall de Windows.

Mientras esté así, cualquiera en esa red puede leer y cambiar los datos del emulador. Úselo solo
en una red de confianza y al terminar vuelva a `docker compose up -d` en otra terminal.

## Desarrollo

```bash
docker compose exec app npm test            # cálculos, reglas y comandas contra el emulador
docker compose exec app npm run build       # tipos y versión de producción
docker compose up --build -V -d             # después de cambiar dependencias
```

## Probar desde celulares

El servidor de desarrollo recarga la página cuando el celular vuelve de la cámara. Para probar
con celulares (en la misma red wifi) use la versión compilada:

```sh
MODO=movil IP_PUERTOS=0.0.0.0 docker compose up -d
```

Entre por `http://IP-DEL-COMPUTADOR:5173`. Después de cambiar código, repita el comando con
`--force-recreate` para volver a compilar. En PowerShell las variables van antes:
`$env:MODO='movil'; $env:IP_PUERTOS='0.0.0.0'; docker compose up -d`.

## Publicar

Hacen falta una cuenta de Firebase y una de Netlify, ambas en su plan gratuito.

1. **Firebase:** en la consola, cree un proyecto (no hace falta Google Analytics).
   - Authentication: active "Correo electrónico/contraseña".
   - Firestore: cree la base `(default)` en modo de producción, en la región `us-east1`. La
     región no se puede cambiar después.
   - Configuración del proyecto: agregue una app web. De ahí salen los valores de `.env.example`.
2. **Reglas e índices:** con los contenedores encendidos:

   ```bash
   docker compose exec firebase firebase login --no-localhost
   docker compose exec firebase firebase deploy --only firestore --project ID-DEL-PROYECTO
   ```

3. **Llave para los scripts:** en Configuración del proyecto, Cuentas de servicio, genere una clave
   privada y guárdela como `claves/firebase.json`. Git la ignora. Da acceso total: no la comparta y
   bórrela al terminar.
4. **Administrador y menú:**

   ```bash
   docker compose exec app npm run crear-admin -- --produccion
   docker compose exec app npm run menu -- exportar
   docker compose exec app npm run menu -- importar --produccion
   ```

   Pasa el nombre, el logo, el menú, las fotos y los costos. Los usuarios y las comandas de prueba
   no se copian.
5. **Netlify:** importe el repositorio de GitHub. La compilación ya está en `netlify.toml`. En las
   variables de entorno agregue las de `.env.example`, con los valores de la app web de Firebase.
6. **QR:** entre a `/operacion` en la dirección publicada e imprima el QR desde Negocio y QR.

Después de publicar, pruebe en dos celulares: en uno arme un pedido y en el otro use
**Recibir pedido > Escanear QR**. Con `https` la cámara se ve dentro de la aplicación; el
navegador pide permiso la primera vez.

### Página del desarrollador (temporal)

Con las reglas publicadas, cree su contraseña y entre por `/dev`:

```
docker compose exec app npm run crear-dev -- --produccion
```

### App Check

Impide que un programa ajeno use la base para crear pedidos basura. Actívelo cuando la página ya
funcione publicada.

1. En Google Cloud, en el mismo proyecto, cree una clave de reCAPTCHA Enterprise de tipo sitio web
   con el dominio de Netlify.
2. En Firebase, App Check, registre la app web con esa clave.
3. En Netlify agregue `VITE_RECAPTCHA_SITE_KEY` con la clave y vuelva a publicar.
4. Cuando App Check muestre las solicitudes como verificadas, pulse **Aplicar** en Firestore.

### Limpieza de datos

No use políticas TTL: exigen activar la facturación. Los pedidos con código ocupan como máximo
10.000 documentos, porque un código vencido se vuelve a usar. Las constancias de pedido (`recibos`)
son pequeñas y caben años en el plan gratuito.
