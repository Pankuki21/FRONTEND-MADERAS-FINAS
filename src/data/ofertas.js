import { obtenerProductos } from './mockData';

export function calcularDescuento(
  precioAnterior,
  precioOferta
) {
  if (
    precioAnterior <= 0 ||
    precioOferta < 0 ||
    precioOferta >= precioAnterior
  ) {
    return 0;
  }

  return Math.round(
    ((precioAnterior - precioOferta) /
      precioAnterior) * 100
  );
}

export function obtenerOfertas() {
  const productos = obtenerProductos();

  return productos
    .filter(producto => {
      const precioAnterior = Number(
        producto.precioAnterior
      );

      const precioOferta = Number(
        producto.precioOferta ?? producto.precio
      );

      return (
        Number(producto.stock) > 0 &&
        Number.isFinite(precioAnterior) &&
        Number.isFinite(precioOferta) &&
        precioOferta >= 0 &&
        precioAnterior > precioOferta
      );
    })
    .map(producto => {
      const precioAnterior = Number(
        producto.precioAnterior
      );

      const precioOferta = Number(
        producto.precioOferta ?? producto.precio
      );

      return {
        ...producto,
        precioAnterior,
        precioOferta,
        descuento: calcularDescuento(
          precioAnterior,
          precioOferta
        )
      };
    })
    .sort(
      (a, b) => b.descuento - a.descuento
    );
}

export function obtenerOfertaPorCodigo(codigo) {
  return obtenerOfertas().find(
    producto =>
      producto.codigo.toUpperCase() ===
      String(codigo ?? '').trim().toUpperCase()
  ) || null;
}

export default obtenerOfertas;