# Requerimientos: menú digital Calzone del bugre

**Versión inicial (0.5), 28 de diciembre de 2026.** Este documento puede cambiar antes y durante la construcción.

## Objetivo

Construir un MVP con un menú digital dinámico para el punto físico. El cliente consulta el menú desde su celular, la mesera registra el pedido en una comanda y el dueño administra el negocio y consulta sus ventas y la ganancia de sus productos.

## Roles

| Rol | Acceso | Qué hace |
| --- | --- | --- |
| Cliente | Código QR, sin registro | Consulta el menú |
| Mesera | Usuario y contraseña | Registra y cierra comandas |
| Administrador o dueño | Usuario y contraseña | Hace todo lo de la mesera, administra el negocio y consulta reportes y ganancias |

## Requerimientos funcionales

### Menú del cliente (solo consulta)

| Código | Requerimiento |
| --- | --- |
| RF01 | El cliente abre el menú escaneando un código QR, sin registrarse. |
| RF02 | El menú muestra los productos organizados por categoría. |
| RF03 | Cada producto muestra foto, nombre, descripción y precio. |
| RF04 | Los productos que lo requieran muestran sus tamaños y adiciones con precios. Hay adiciones específicas de un producto y adiciones generales. |
| RF05 | Los productos agotados aparecen marcados. |

### Panel de la mesera

| Código | Requerimiento |
| --- | --- |
| RF06 | La mesera entra con usuario y contraseña. |
| RF07 | Ve el mismo menú y la misma disponibilidad que el cliente. |
| RF08 | Crea una comanda con productos, tamaños, adiciones, cantidades y notas. |
| RF09 | Edita una comanda abierta y ve el total actualizado. |
| RF10 | Consulta las comandas abiertas. |
| RF11 | Cierra la comanda cuando el cliente paga y registra el medio de pago: efectivo o transferencia. |
| RF12 | Si el pago es por transferencia, puede adjuntar una foto del comprobante tomada con el celular. Es opcional. |

### Panel del administrador

| Código | Requerimiento |
| --- | --- |
| RF13 | Puede hacer todo lo que hace la mesera. |
| RF14 | Crea, edita y elimina categorías, productos, tamaños y adiciones, y define dónde aplican las adiciones generales. |
| RF15 | Marca productos como agotados o disponibles. |
| RF16 | Crea y desactiva usuarios de meseras. |
| RF17 | Define qué tiene permitido hacer cada mesera. |
| RF18 | Consulta las comandas cerradas con su medio de pago y su comprobante. |
| RF26 | Cambia la contraseña de una mesera cuando la olvida. La mesera conserva su usuario y su historial. |

### Reportes (solo administrador)

Se calculan sobre las comandas cerradas.

| Código | Requerimiento |
| --- | --- |
| RF19 | Ve las ventas totales, el número de comandas y el ticket promedio por día, semana, mes o rango de fechas. |
| RF20 | Ve los productos y las adiciones más y menos vendidos. |
| RF21 | Ve las ventas por medio de pago. |
| RF22 | Ve las ventas por categoría y por mesera. |
| RF23 | Ve las ventas por hora y por día de la semana. |

### Costos y ganancias (solo administrador)

| Código | Requerimiento |
| --- | --- |
| RF24 | Registra el costo de cada producto, de cada tamaño y de cada adición. |
| RF25 | Ve la ganancia y el margen por producto y por período. |

### Reglas del negocio

- Cada comanda corresponde a un pedido y tiene un número consecutivo.
- No se manejan mesas.
- Una comanda está abierta o cerrada. Se cierra al registrar el pago.
- Ganancia = precio de venta menos costo. Incluye el tamaño y las adiciones vendidas.
- Si un producto vendido no tiene costo registrado, el reporte lo avisa, para no mostrar una ganancia inflada.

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
| RNF08 | Una comanda cerrada no se puede modificar ni volver a cerrar. |
| RNF09 | El número consecutivo se asigna en una transacción y no se repite. |
| RNF10 | Cada comanda conserva los precios del momento y su ganancia se calcula con el costo vigente al crearla, aunque los precios o costos cambien después. |

### Seguridad

| Código | Requerimiento |
| --- | --- |
| RNF11 | Los permisos se validan en las reglas de Firestore, no solo en la pantalla. |
| RNF12 | Las contraseñas las maneja Firebase Auth y nunca quedan en el código. |
| RNF16 | Solo el administrador puede leer costos y ganancias. Ni el menú público ni las meseras reciben esos datos. |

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
