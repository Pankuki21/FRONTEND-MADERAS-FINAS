import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiOffers } from '../api';
import { obtenerOfertas, calcularDescuento } from '../data/ofertas';
import { guardarCarrito, obtenerCarrito } from '../data/mockData';

export default function Ofertas({ setCarrito }) {
  const [ofertas, setOfertas] = useState(() => obtenerOfertas());
  const [errorCarga, setErrorCarga] = useState('');
  const [mensajeCarrito, setMensajeCarrito] = useState('');
  const [productoAgregado, setProductoAgregado] = useState('');
  const temporizadorAgregado = useRef(null);

  useEffect(() => () => window.clearTimeout(temporizadorAgregado.current), []);

  useEffect(() => {
    apiOffers()
      .then(productos => {
        const ofertasApi = (Array.isArray(productos) ? productos : [])
          .filter(producto => Number(producto.stock) > 0 && Number(producto.precioAnterior) > Number(producto.precio))
          .map(producto => ({
            ...producto,
            precioOferta: Number(producto.precio),
            precioAnterior: Number(producto.precioAnterior),
            descuento: calcularDescuento(Number(producto.precioAnterior), Number(producto.precio))
          }));
        setOfertas(ofertasApi);
        setErrorCarga('');
      })
      .catch(() => {
        setOfertas(obtenerOfertas());
        setErrorCarga('No se pudieron actualizar las ofertas desde el catálogo.');
      });
  }, []);

  const agregarAlCarrito = producto => {
    const carritoActual = obtenerCarrito();
    const existente = carritoActual.find(item => item.codigo === producto.codigo);

    if (Number(producto.stock) <= 0) {
      setMensajeCarrito(`Lo sentimos, "${producto.nombre}" está agotado.`);
      return;
    }
    if (existente && Number(existente.cantidad || 1) >= Number(producto.stock)) {
      setMensajeCarrito(`No puedes agregar más unidades de "${producto.nombre}". Stock máximo alcanzado.`);
      return;
    }

    const nuevoCarrito = existente
      ? carritoActual.map(item => item.codigo === producto.codigo
          ? {
              ...item,
              precio: Number(producto.precioOferta),
              cantidad: Number(item.cantidad || 1) + 1
            }
          : item)
      : [...carritoActual, {
          ...producto,
          precio: Number(producto.precioOferta),
          cantidad: 1
        }];

    guardarCarrito(nuevoCarrito);
    setCarrito?.(nuevoCarrito);
    setProductoAgregado(producto.codigo);
    setMensajeCarrito(`"${producto.nombre}" se agregó correctamente al carrito.`);
    window.clearTimeout(temporizadorAgregado.current);
    temporizadorAgregado.current = window.setTimeout(
      () => setProductoAgregado(''),
      2200
    );
  };

  return (
    <div className="offers-page">
      <section className="offers-hero py-5">
        <div className="container">
          <p className="eyebrow mb-2">Oportunidades por tiempo limitado</p>
          <h1>Ofertas para tu hogar</h1>
          <p className="lead mb-0">
            Encuentra muebles seleccionados de Maderas Finas a un precio especial.
          </p>
        </div>
      </section>

      <section className="container py-5" aria-labelledby="offers-heading">
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
          <div>
            <p className="eyebrow mb-1">Selección especial</p>
            <h2 id="offers-heading" className="mb-0">Promociones disponibles</h2>
          </div>
          <Link to="/productos" className="btn btn-outline-madera">
            Ver catálogo completo
          </Link>
        </div>

        {errorCarga && <div className="alert alert-warning" role="status">{errorCarga}</div>}
        {mensajeCarrito && (
          <div className="alert alert-info alert-dismissible fade show" role="status" aria-live="polite">
            {mensajeCarrito}
            <button type="button" className="btn-close" aria-label="Cerrar mensaje" onClick={() => setMensajeCarrito('')} />
          </div>
        )}

        {ofertas.length > 0 ? (
          <div className="row g-4">
            {ofertas.map((producto) => (
              <div className="col-12 col-md-6 col-lg-4" key={producto.codigo}>
                <article className="card offer-card h-100 shadow-sm">
                  <div className="offer-image-wrap">
                    <img
                      className="card-img-top"
                      src={`/img/productos/${producto.imagen}`}
                      alt={producto.nombre}
                      loading="lazy"
                    />
                    <span className="offer-badge">-{producto.descuento}%</span>
                  </div>
                  <div className="card-body d-flex flex-column">
                    <p className="product-category mb-1">
                      {producto.categoria} · {producto.material}
                    </p>
                    <h3 className="card-title">{producto.nombre}</h3>
                    <p className="mb-0">
                      <span className="visually-hidden">Precio anterior: </span>
                      <del className="text-muted">
                        ${producto.precioAnterior.toLocaleString('cl-CL')}
                      </del>
                    </p>
                    <p className="offer-price fw-bold fs-4 mb-3">
                      <span className="visually-hidden">Precio oferta: </span>
                      ${producto.precioOferta.toLocaleString('cl-CL')}
                    </p>
                    <Link to={`/productos/${producto.codigo}`} className="btn btn-outline-madera mb-2">
                      Ver detalle
                    </Link>
                    <button
                      type="button"
                      className={`btn btn-agregar-carrito mt-auto ${productoAgregado === producto.codigo ? 'is-added' : ''}`}
                      disabled={Number(producto.stock) <= 0}
                      onClick={() => agregarAlCarrito(producto)}
                      aria-live="polite"
                    >
                      {Number(producto.stock) <= 0
                        ? 'Producto agotado'
                        : productoAgregado === producto.codigo
                          ? 'Agregado al carrito ✓'
                          : 'Agregar al carrito'}
                    </button>
                  </div>
                </article>
              </div>
            ))}
          </div>
        ) : (
          <p className="alert alert-info mb-0">No hay ofertas disponibles en este momento.</p>
        )}
      </section>
    </div>
  );
}
