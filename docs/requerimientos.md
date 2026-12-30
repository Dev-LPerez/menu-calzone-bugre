# Requerimientos: menú digital Calzone del bugre

**Versión 0.6, 28 de diciembre de 2026.** Este documento puede cambiar antes y durante la construcción.

## Objetivo

Construir un MVP con un menú digital dinámico para el punto físico. El cliente consulta el menú desde su celular, el personal registra el pedido en una comanda y el dueño administra el negocio y consulta sus ventas y la ganancia de sus productos.

## Roles

| Rol | Acceso | Qué hace |
| --- | --- | --- |
| Cliente | Código QR, sin registro | Consulta el menú |
| Personal | Usuario y contraseña | Registra y cierra comandas |
| Administrador o dueño | Usuario y contraseña | Hace todo lo del personal, administra el negocio y consulta reportes y ganancias |

## Requerimientos funcionales

### Menú del cliente (solo consulta)

| Código | Requerimiento |
| --- | --- |
| RF01 | El cliente abre el menú sin registrarse, por su URL o escaneando un código QR que lleva a esa misma URL. |
| RF02 | El menú muestra los productos organizados por categoría. |
| RF03 | Cada producto muestra foto, nombre, descripción y precio. |
| RF04 | Los productos que lo requieran muestran sus tamaños y adiciones con precios. Hay adiciones específicas de un producto y adiciones generales. |
| RF05 | Los productos agotados aparecen marcados. |
| RF30 | El cliente abre un producto, elige tamaño y adiciones y ve cuánto le sale. |
| RF31 | El cliente arma "Mi pedido" con varios productos y ve el total. Se guarda en su celular por 3 horas. |
| RF32 | El cliente muestra su pedido al personal como lista, QR y código de 4 números. El QR lleva solo los datos del pedido, sin direcciones: se lee desde "Escanear QR". |
| RF33 | El personal recibe el pedido por QR o código como comanda nueva, lo ajusta y la guarda. |
| RF34 | Cuando el personal guarda la comanda, el cliente ve que su pedido quedó registrado; sin internet, al recuperarlo. |
| RF35 | El cliente cambia tamaño, adiciones, cantidad y nota desde "Mi pedido". |
| RF36 | Un pedido ya registrado no se duplica: se muestran las diferencias y el personal confirma. Si ya se cobró, solo entra lo que falta. |
| RF37 | La comanda admite un identificador opcional de texto libre ("Mesa 4", "Joven de gorra"). |
| RF38 | El administrador marca productos como recomendados; el menú los destaca. |
| RF39 | El administrador pone un descuento por producto; el cliente ve el precio anterior tachado y el nuevo. |
| RF41 | Al cobrar, el cliente ve "Pago recibido"; lo pagado pasa a "Ya pagado" y el total, el QR y el código llevan solo lo nuevo. El cliente puede borrar lo ya pagado. |
| RF50 | Descarga un PDF para imprimir con cuatro tarjetas: nombre, logo, frase, QR y dirección. |
| RF49 | La cámara del escáner permite enfocar y acercar, según lo que admita el celular. |
| RF48 | Configura Instagram, Facebook, TikTok y WhatsApp; el menú los muestra al final solo si están llenos. |
| RF47 | Desde Configuración, descarga una plantilla de Excel e importa el menú (negocio, categorías, productos, adiciones y costos), revisando antes los cambios. No borra nada. |
| RF46 | Descarga el informe del período en PDF (cifras, gráficos y tablas) o en Excel con gráficos editables. |
| RF40 | El reporte compara con el período anterior a la misma hora, grafica cuándo se vendió y resume lo que conviene decidir. |

### Panel del personal

| Código | Requerimiento |
| --- | --- |
| RF06 | El personal entra con usuario y contraseña. |
| RF07 | Ve el mismo menú y la misma disponibilidad que el cliente. |
| RF08 | Crea una comanda con productos, tamaños, adiciones, cantidades y notas. |
| RF09 | Edita una comanda abierta y ve el total actualizado. |
| RF10 | Consulta las comandas abiertas. |
| RF44 | Consulta el historial de comandas cerradas y anuladas, con sus comprobantes; sin costos. |
| RF11 | Cierra la comanda cuando el cliente paga y registra el medio de pago: efectivo, transferencia o combinado. |
| RF42 | Al cobrar en efectivo, botones rápidos para lo que entrega el cliente calculan cuánto devolver. Es opcional. |
| RF43 | El pago combinado registra cuánto fue en efectivo; el resto cuenta como transferencia en los reportes. |
| RF12 | Si el pago es por transferencia o combinado, puede adjuntar una foto del comprobante tomada con la cámara dentro de la página. Es opcional. |
| RF27 | Anula una comanda abierta escribiendo la razón. La comanda anulada no cuenta en las ventas. |

### Panel del administrador

| Código | Requerimiento |
| --- | --- |
| RF13 | Puede hacer todo lo que hace el personal. |
| RF14 | Crea, edita y elimina categorías, productos, tamaños y adiciones, y define dónde aplican las adiciones generales. |
| RF15 | Marca productos como agotados o disponibles. |
| RF16 | Crea y desactiva usuarios del personal. |
| RF17 | Define qué tiene permitido hacer cada persona del personal: crear, editar y anular comandas; cerrarlas (cobrar); y marcar productos agotados. |
| RF45 | Corrige una comanda cobrada (medio de pago, productos y cantidades, o anularla) con una nota obligatoria. |
| RF18 | Consulta las comandas cerradas con su medio de pago y su comprobante. |
| RF26 | Cambia la contraseña de una persona del personal cuando la olvida. Conserva su usuario y su historial. |
| RF28 | Consulta las comandas anuladas: quién las anuló, fecha, hora y razón. |
| RF29 | Configura el nombre y el logo del negocio, que se muestran en el menú. Sin logo, se muestra el nombre. |

### Reportes (solo administrador)

Se calculan sobre las comandas cerradas.

| Código | Requerimiento |
| --- | --- |
| RF19 | Ve las ventas totales, el número de comandas y el ticket promedio por día, semana, mes o rango de fechas. |
| RF20 | Ve los productos y las adiciones más y menos vendidos. |
| RF21 | Ve las ventas por medio de pago. |
| RF22 | Ve las ventas por categoría y por persona. |
| RF23 | Ve las ventas por hora y por día de la semana. |

### Costos y ganancias (solo administrador)

| Código | Requerimiento |
| --- | --- |
| RF24 | Registra el costo de cada producto, de cada tamaño y de cada adición. |
| RF25 | Ve la ganancia y el margen por producto y por período. |

### Reglas del negocio

- Cada comanda corresponde a un pedido y tiene un número consecutivo.
- No se manejan mesas.
- Una comanda está abierta, cerrada o anulada. Se cierra al registrar el pago; cerrada o anulada ya no cambia, salvo la corrección del administrador sobre una cobrada, que deja constancia.
- País Colombia: precios en pesos (COP) sin decimales y hora de Bogotá.
- Ganancia = precio de venta menos costo. Incluye el tamaño y las adiciones vendidas.
- Si un producto vendido no tiene costo registrado, el reporte lo avisa, para no mostrar una ganancia inflada.

### Registro de actividad (temporal)

| Id | Requerimiento |
| --- | --- |
| RF51 | El desarrollador consulta en `/dev`, con su contraseña, las visitas, ingresos y cambios, agrupados por equipo. El administrador no puede verlos. |

## Requerimientos no funcionales

### Rendimiento

| Código | Requerimiento |
| --- | --- |
| RNF01 | El menú carga en menos de 3 segundos con conexión 4G. |
| RNF02 | Las fotos se comprimen y se cargan a medida que el cliente baja por el menú. |
| RNF03 | El menú queda guardado en la caché del dispositivo para abrir más rápido la próxima vez. |
| RNF04 | Los cambios de precio y disponibilidad se ven en menos de 5 segundos. |
| RNF05 | Las comandas cerradas se consultan por fecha y por páginas. |

### Idempotencia y consistencia

El objetivo es que repetir una acción, por un doble toque o una mala conexión, no duplique ni altere los datos.

| Código | Requerimiento |
| --- | --- |
| RNF06 | Cada comanda recibe un identificador único antes de guardarse, para que un reintento no cree otra. |
| RNF07 | Los botones se bloquean mientras se procesa una acción. |
| RNF08 | Una comanda cerrada no se puede modificar ni volver a cerrar. Solo el administrador puede corregirla, con una nota; lo anterior se conserva y no se puede editar ni borrar. |
| RNF09 | El número consecutivo se asigna en una transacción y no se repite. |
| RNF10 | Cada comanda conserva los precios del momento y su ganancia se calcula con el costo vigente al crearla, aunque los precios o costos cambien después. Si entonces no había costo registrado, usa el primero que se registre. |

### Seguridad

| Código | Requerimiento |
| --- | --- |
| RNF11 | Los permisos se validan en las reglas de Firestore, no solo en la pantalla. |
| RNF12 | Las contraseñas las maneja Firebase Auth y nunca quedan en el código. |
| RNF16 | Solo el administrador puede leer costos y ganancias. Ni el menú público ni el personal recibe esos datos. |

### Uso, conexión y costo

| Código | Requerimiento |
| --- | --- |
| RNF13 | El diseño se piensa primero para celular. |
| RNF14 | Sin conexión, la aplicación avisa y no permite guardar ni cerrar comandas. |
| RNF15 | Todo funciona en planes gratuitos. |

## Fuera del MVP

- Domicilios
- Pedidos por WhatsApp
- Pantalla o cola de cocina
- Pagos en línea
- Control de gastos
