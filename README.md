# Maderas Finas — Frontend

Tienda virtual desarrollada con React. Se comunica con los microservicios a través del Gateway y sus rutas enmascaradas.

## Tecnologías

- React y React Router
- Vite
- Bootstrap
- Vitest, Testing Library y jsdom
- Gateway Java Spring Boot
- Microservicios con base de datos H2

## Requisitos

- Node.js y npm

## Ejecutar localmente

Desde la carpeta del frontend:

```bash
npm install
npm run dev
```

Abre [http://localhost:5173](http://localhost:5173).

El Gateway debe estar disponible en `http://localhost:8080`. Vite envía las solicitudes a través de él.

## Rutas enmascaradas del Gateway

El frontend usa estas máscaras en sus solicitudes. Los nombres reales de los microservicios no aparecen en las rutas que consume.

| Máscara | Funciones | Documentación Swagger |
|---|---|---|
| `q7m4` | Acceso y usuarios | `http://localhost:8080/maderas-finas-api/docs/q7m4` |
| `x2k8` | Productos y categorías | `http://localhost:8080/maderas-finas-api/docs/x2k8` |
| `v9c3` | Inventario | `http://localhost:8080/maderas-finas-api/docs/v9c3` |
| `b4n6` | Proveedores y compras | `http://localhost:8080/maderas-finas-api/docs/b4n6` |
| `r5d1` | Carrito, ventas y pagos | `http://localhost:8080/maderas-finas-api/docs/r5d1` |
| `t8p2` | Despachos y devoluciones | `http://localhost:8080/maderas-finas-api/docs/t8p2` |
| `z3h7` | Reportes | `http://localhost:8080/maderas-finas-api/docs/z3h7` |
| `m3p9` | Ofertas | `http://localhost:8080/maderas-finas-api/docs/m3p9` |

La página visible `/ofertas` es una ruta del frontend. Para consultar los productos en oferta, el frontend solicita `GET /maderas-finas-api/api/v1/m3p9` a través del Gateway. Cada producto muestra su descuento y permite agregarlo al carrito; el botón confirma la acción brevemente y vuelve a quedar disponible.

Las publicaciones del blog se pueden abrir desde sus tarjetas. Cada una tiene una página propia en `/blog/{slug}`.

En la demostración, abre las herramientas del navegador, selecciona **Network** y filtra por **Fetch/XHR**. Al entrar a Ofertas, debe aparecer la solicitud `m3p9` con respuesta `200`. La barra de dirección muestra la página del frontend; Network muestra la solicitud enmascarada que pasa por el Gateway.

En **Despachos**, el administrador y el vendedor pueden actualizar el estado y el transportista. El código de seguimiento se genera automáticamente al crear el despacho o al guardar uno antiguo que aún no tenga código.

Las solicitudes usan la forma:

```text
http://localhost:8080/maderas-finas-api/api/v1/{máscara}/...
```

## Probar la tienda

1. Inicia los microservicios y el Gateway desde el repositorio backend.
2. Inicia el frontend con `npm run dev`.
3. Registra una cuenta de cliente e inicia sesión.
4. En **Productos**, agrega muebles al carrito. Cambia cantidades, elimina artículos y actualiza la página para revisar que el carrito se conserve.
5. Abre Ofertas, revisa el descuento, agrega un producto y confirma que aparezca en el carrito.
6. Completa el **Checkout** con una dirección, región y comuna válidas. El pago es simulado.
7. Revisa el resultado de la compra y entra a **Mis despachos** para consultar el seguimiento.
8. Inicia sesión como vendedor para consultar pedidos, registrar pedidos y actualizar sus estados.
9. Inicia sesión como administrador y prueba las opciones del panel:
   - Productos y usuarios
   - Ventas y pagos
   - Inventario y movimientos
   - Proveedores, órdenes de compra y recepción de mercadería
   - Despachos y devoluciones
   - Reportes e historial de reportes

## Pruebas y compilación

```bash
npm run test
npm run test:coverage
npm run build
```

La cobertura está configurada para exigir al menos 80 % en sentencias, ramas, funciones y líneas.