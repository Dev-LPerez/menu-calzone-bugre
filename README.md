# Calzone del bugre: menú digital

Requerimientos y stack en `docs/`.

## Desarrollo

Solo se necesita Docker Desktop.

```bash
docker compose up --build
```

| Qué | Dirección |
| --- | --- |
| Aplicación | http://localhost:5173 |
| Panel del emulador | http://localhost:4000 |

Para apagar: `Ctrl+C` o `docker compose stop`. Los datos de prueba quedan en `datos-emulador/`.

Con los contenedores encendidos:

```bash
docker compose exec app npm test
docker compose exec app npm run build
```

Si cambian las dependencias: `docker compose up --build -V`.

Para probar desde un celular en la misma red, quite `127.0.0.1:` de los puertos en
`docker-compose.yml` y abra `http://IP-DEL-COMPUTADOR:5173`. Mientras tanto, el emulador
queda visible para toda la red.
