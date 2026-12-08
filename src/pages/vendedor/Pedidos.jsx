import React, { useEffect, useState } from 'react';
import {
  apiCreateOrder,
  apiCreateShipment,
  apiOrders,
  apiProducts,
  apiShipments,
  apiUpdateOrderStatus,
  apiUpdateShipment
} from '../../api';
import { correoValido } from '../../data/validaciones';

const ESTADOS_PEDIDO = ['Pendiente', 'En preparación', 'Despachado', 'Entregado', 'Anulado'];

const formatoPrecio = (valor) => `$${Number(valor).toLocaleString('es-CL')}`;

export default function Pedidos() {
  const [productos, setProductos] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [nuevoPedido, setNuevoPedido] = useState({ cliente: '', email: '', telefono: '', direccion: '', piso: '', region: '', comuna: '', indicaciones: '', codigoProducto: '', cantidad: '1' });
  const [articulos, setArticulos] = useState([]);
  const [errorCarga, setErrorCarga] = useState('');
  const [busquedaProducto, setBusquedaProducto] = useState('');
  const [busquedaPedido, setBusquedaPedido] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');

  useEffect(() => {
    Promise.all([apiProducts(), apiOrders()]).then(([ps, os]) => { setProductos(ps); setPedidos(os); }).catch(e => setErrorCarga(e.message || 'No se pudieron cargar los pedidos.'));
  }, []);

  const totalPedido = articulos.reduce((total, articulo) => total + articulo.precio * articulo.cantidad, 0);
  const pedidosFiltrados = pedidos.filter(pedido => {
    const texto = `${pedido.id} ${pedido.cliente} ${pedido.email} ${(pedido.articulos || []).map(item => item.nombre).join(' ')}`.toLowerCase();
    return texto.includes(busquedaPedido.trim().toLowerCase()) && (!filtroEstado || pedido.estado === filtroEstado);
  });

  const manejarCambio = (evento) => {
    const { name, value } = evento.target;
    setNuevoPedido(actual => ({ ...actual, [name]: value }));
  };

  const agregarArticulo = () => {
    const producto = productos.find(item => item.codigo === nuevoPedido.codigoProducto);
    const cantidad = Number(nuevoPedido.cantidad);

    if (!producto || !Number.isInteger(cantidad) || cantidad < 1) {
      alert('Selecciona un producto e ingresa una cantidad válida.');
      return;
    }

    setArticulos(actuales => {
      const existente = actuales.find(articulo => articulo.codigo === producto.codigo);
      if (existente) {
        return actuales.map(articulo => articulo.codigo === producto.codigo
          ? { ...articulo, cantidad: articulo.cantidad + cantidad }
          : articulo);
      }

      return [...actuales, {
        codigo: producto.codigo,
        nombre: producto.nombre,
        precio: producto.precio,
        cantidad,
      }];
    });
    setNuevoPedido(actual => ({ ...actual, codigoProducto: '', cantidad: '1' }));
  };

  const crearPedido = async (evento) => {
    evento.preventDefault();
    const cliente = nuevoPedido.cliente.trim();
    const email = nuevoPedido.email.trim().toLowerCase();

    if (!cliente || cliente.length > 100 || !correoValido(email) || email.length > 100) {
      alert('Ingresa el nombre del cliente y un correo válido (@duoc.cl, @profesor.duoc.cl o @gmail.com).');
      return;
    }

    if (articulos.length === 0) {
      alert('Añade al menos un producto al pedido.');
      return;
    }

    if (nuevoPedido.direccion.trim().length < 5 || !nuevoPedido.region.trim() || !nuevoPedido.comuna.trim()) {
      alert('Completa una dirección de al menos 5 caracteres, la región y la comuna para generar el despacho.');
      return;
    }

    try {
      const pedido = await apiCreateOrder({
        cliente,
        email,
        telefono: nuevoPedido.telefono.trim(),
        direccion: nuevoPedido.direccion.trim(),
        piso: nuevoPedido.piso.trim() || null,
        region: nuevoPedido.region.trim(),
        comuna: nuevoPedido.comuna.trim(),
        indicaciones: nuevoPedido.indicaciones.trim() || null,
        articulos: articulos.map(({ codigo, cantidad }) => ({ codigo, cantidad }))
      });
      setArticulos([]);

      try {
        await apiCreateShipment({
          ventaId: pedido.id,
          direccion: nuevoPedido.direccion.trim(),
          piso: nuevoPedido.piso.trim() || null,
          region: nuevoPedido.region.trim(),
          comuna: nuevoPedido.comuna.trim(),
          indicaciones: nuevoPedido.indicaciones.trim() || null,
          transportista: null,
          codigoSeguimiento: null
        });
        setPedidos(actuales => [
          { ...pedido, estado: 'En preparación' },
          ...actuales
        ]);
        alert(`Pedido ${pedido.id} registrado y despacho creado.`);
      } catch (errorDespacho) {
        setPedidos(actuales => [pedido, ...actuales]);
        alert(`El pedido ${pedido.id} se registró, pero no se pudo crear su despacho: ${errorDespacho.message || 'error desconocido'}. No vuelvas a registrar la venta; informa a administración para crear el despacho.`);
      }

      setNuevoPedido({ cliente: '', email: '', telefono: '', direccion: '', piso: '', region: '', comuna: '', indicaciones: '', codigoProducto: '', cantidad: '1' });
    } catch (error) { alert(error.message || 'No se pudo registrar el pedido.'); }

  };

  const cambiarEstado = async (id, estado) => {
    try {
      const pedido = await apiUpdateOrderStatus(id, estado);
      setPedidos(actuales => actuales.map(p => p.id === pedido.id ? pedido : p));

      const despachos = await apiShipments();
      const despacho = despachos.find(item =>
        String(item.ventaId).replace(/^PED-/i, '') === String(pedido.id).replace(/^PED-/i, '')
      );

      if (despacho) {
        const estadosDespacho = {
          'Pendiente': 'Preparando',
          'En preparación': 'Preparando',
          'Despachado': 'Despachado',
          'Entregado': 'Entregado',
          'Anulado': 'Anulado'
        };
        await apiUpdateShipment(despacho.id, {
          estado: estadosDespacho[estado] || 'Preparando',
          transportista: despacho.transportista || null,
          codigoSeguimiento: despacho.codigoSeguimiento || null,
          observacion: despacho.observacion || null
        });
        const estadoPedido = estado === 'Pendiente'
          ? 'En preparación'
          : estado;
        setPedidos(actuales => actuales.map(item =>
          item.id === pedido.id
            ? { ...pedido, estado: estadoPedido }
            : item
        ));
      }
    } catch (error) {
      alert(error.message || 'El pedido se actualizó, pero no fue posible sincronizar su despacho. Actualiza la información o avisa a administración.');
    }
  };

  return (
    <section className="container py-5 orders-page">
      {errorCarga && <div className="alert alert-danger" role="alert">{errorCarga}</div>}
      <div className="mb-4">
        <p className="eyebrow mb-1">Gestión de ventas</p>
        <h1 className="orders-title">Pedidos</h1>
        <p className="text-muted mb-0">Crea pedidos para clientes y actualiza su estado durante la preparación.</p>
      </div>

      <div className="card orders-panel shadow-sm mb-4">
        <div className="card-header fw-bold">Crear pedido</div>
        <div className="card-body">
          <form onSubmit={crearPedido}>
            <div className="row g-3">
              <div className="col-12 col-md-6">
                <label className="form-label" htmlFor="pedido-cliente">Nombre del cliente</label>
                <input id="pedido-cliente" className="form-control" name="cliente" value={nuevoPedido.cliente} onChange={manejarCambio} maxLength="100" required />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label" htmlFor="pedido-email">Correo del cliente</label>
                <input id="pedido-email" className="form-control" type="email" name="email" value={nuevoPedido.email} onChange={manejarCambio} maxLength="100" required />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label" htmlFor="pedido-telefono">Teléfono</label>
                <input id="pedido-telefono" className="form-control" name="telefono" value={nuevoPedido.telefono} onChange={manejarCambio} maxLength="20" />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label" htmlFor="pedido-direccion">Dirección de despacho</label>
                <input id="pedido-direccion" className="form-control" name="direccion" value={nuevoPedido.direccion} onChange={manejarCambio} maxLength="150" required />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label" htmlFor="pedido-piso">Piso / departamento</label>
                <input id="pedido-piso" className="form-control" name="piso" value={nuevoPedido.piso} onChange={manejarCambio} maxLength="50" />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label" htmlFor="pedido-region">Región</label>
                <input id="pedido-region" className="form-control" name="region" value={nuevoPedido.region} onChange={manejarCambio} maxLength="80" required />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label" htmlFor="pedido-comuna">Comuna</label>
                <input id="pedido-comuna" className="form-control" name="comuna" value={nuevoPedido.comuna} onChange={manejarCambio} maxLength="80" required />
              </div>
              <div className="col-12">
                <label className="form-label" htmlFor="pedido-indicaciones">Indicaciones de entrega</label>
                <input id="pedido-indicaciones" className="form-control" name="indicaciones" value={nuevoPedido.indicaciones} onChange={manejarCambio} maxLength="250" />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label" htmlFor="pedido-producto">Producto</label>
                <select id="pedido-producto" className="form-select" name="codigoProducto" value={nuevoPedido.codigoProducto} onChange={manejarCambio}>
                  <option value="">Selecciona un producto</option>
                  {productos.map(producto => <option key={producto.codigo} value={producto.codigo}>{producto.nombre} — {formatoPrecio(producto.precio)}</option>)}
                </select>
              </div>
              <div className="col-12 col-md-3">
                <label className="form-label" htmlFor="pedido-cantidad">Cantidad</label>
                <input id="pedido-cantidad" className="form-control" type="number" name="cantidad" value={nuevoPedido.cantidad} onChange={manejarCambio} min="1" step="1" required />
              </div>
              <div className="col-12 col-md-3 d-flex align-items-end">
                <button type="button" className="btn btn-outline-madera w-100" onClick={agregarArticulo}>Añadir producto</button>
              </div>
            </div>
            {articulos.length > 0 && (
              <div className="orders-draft mt-4">
                <h3 className="h6 fw-bold">Productos del pedido</h3>
                <ul className="list-group">
                  {articulos.map(articulo => (
                    <li key={articulo.codigo} className="list-group-item d-flex justify-content-between align-items-center gap-3">
                      <span>{articulo.nombre} × {articulo.cantidad}</span>
                      <span className="text-nowrap">{formatoPrecio(articulo.precio * articulo.cantidad)}</span>
                      <button type="button" className="btn btn-sm btn-outline-danger" aria-label={`Quitar ${articulo.nombre}`} onClick={() => setArticulos(actuales => actuales.filter(item => item.codigo !== articulo.codigo))}>Quitar</button>
                    </li>
                  ))}
                </ul>
                <p className="orders-total mt-3 mb-0" aria-live="polite">Total del pedido: {formatoPrecio(totalPedido)}</p>
              </div>
            )}
            <button type="submit" className="btn btn-madera mt-4">Registrar pedido</button>
          </form>
        </div>
      </div>

      <article className="card orders-panel shadow-sm">
        <div className="card-header"><h2 className="h6 fw-bold mb-0">Pedidos registrados</h2></div>
        <div className="card-body">
          <div className="row g-3 mb-3">
            <div className="col-12 col-md-8">
              <label className="form-label" htmlFor="buscar-pedido">Buscar pedido</label>
              <input id="buscar-pedido" className="form-control" value={busquedaPedido} onChange={evento => setBusquedaPedido(evento.target.value)} placeholder="Pedido o cliente" />
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label" htmlFor="filtro-estado-pedido">Estado</label>
              <select id="filtro-estado-pedido" className="form-select" value={filtroEstado} onChange={evento => setFiltroEstado(evento.target.value)}>
                <option value="">Todos los estados</option>
                {ESTADOS_PEDIDO.map(estado => <option key={estado} value={estado}>{estado}</option>)}
              </select>
            </div>
          </div>
          {pedidos.length === 0 ? (
            <p className="text-muted mb-0">Aún no hay pedidos registrados.</p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle">
                <thead>
                  <tr><th>Pedido</th><th>Cliente</th><th>Productos</th><th>Total</th><th>Estado</th></tr>
                </thead>
                <tbody>
                  {pedidosFiltrados.map(pedido => (
                    <tr key={pedido.id}>
                      <td><strong>{pedido.id}</strong><br /><small>{new Date(pedido.creadoEn).toLocaleDateString('es-CL')}</small></td>
                      <td>{pedido.cliente}<br /><small>{pedido.email}</small>{pedido.telefono && <><br /><small>{pedido.telefono}</small></>}</td>
                      <td>{(pedido.articulos || (pedido.producto ? [{ ...pedido.producto, cantidad: pedido.cantidad }] : [])).map(articulo => <div key={articulo.codigo}>{articulo.nombre} × {articulo.cantidad}</div>)}</td>
                      <td>{formatoPrecio(pedido.total)}</td>
                      <td>
                        <select className="form-select form-select-sm order-status" aria-label={`Estado del pedido ${pedido.id}`} value={pedido.estado} onChange={evento => cambiarEstado(pedido.id, evento.target.value)}>
                          {ESTADOS_PEDIDO.map(estado => <option key={estado} value={estado}>{estado}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                  {pedidosFiltrados.length === 0 && <tr><td colSpan="5" className="text-center text-muted">No se encontraron pedidos.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </article>

      <article className="card orders-panel shadow-sm mt-4">
        <div className="card-body">
          <h2 className="h5 mb-3">Consulta de productos</h2>
          <label className="visually-hidden" htmlFor="buscar-productos-pedido">Buscar productos</label>
          <input id="buscar-productos-pedido" className="form-control mb-3" placeholder="Buscar por código, nombre o categoría" value={busquedaProducto} onChange={evento => setBusquedaProducto(evento.target.value)} />
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead><tr><th>Código</th><th>Producto</th><th>Categoría</th><th>Precio</th><th>Stock</th><th>Disponibilidad</th></tr></thead>
              <tbody>
                {productos.filter(producto => `${producto.codigo} ${producto.nombre} ${producto.categoria}`.toLowerCase().includes(busquedaProducto.trim().toLowerCase())).map(producto => <tr key={producto.codigo}><td>{producto.codigo}</td><td>{producto.nombre}</td><td>{producto.categoria || '—'}</td><td>{formatoPrecio(producto.precio)}</td><td>{producto.stock}</td><td><span className={`badge ${Number(producto.stock) > 0 ? 'bg-success' : 'bg-danger'}`}>{Number(producto.stock) > 0 ? 'Disponible' : 'Sin stock'}</span></td></tr>)}
                {!productos.length && <tr><td colSpan="6" className="text-center text-muted">No hay productos disponibles.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </article>
    </section>
  );
}
