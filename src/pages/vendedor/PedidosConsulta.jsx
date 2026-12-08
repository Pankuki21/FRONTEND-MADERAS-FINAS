import { useEffect, useState } from 'react';

import {
  apiOrders,
  apiProducts
} from '../../api';

// FORMATO MONETARIO

const moneda = valor =>
  Number(valor ?? 0).toLocaleString('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0
  });

const fecha = valor =>
  valor
    ? new Date(valor).toLocaleDateString('es-CL', {
        timeZone: 'America/Santiago'
      })
    : '-';

// ESTADOS DE PEDIDOS

const ESTADOS = [
  'Pendiente',
  'En preparación',
  'Despachado',
  'Entregado',
  'Anulado'
];

const coloresEstado = {
  'Pendiente': 'bg-warning text-dark',
  'En preparación': 'bg-info text-dark',
  'Despachado': 'bg-primary',
  'Entregado': 'bg-success',
  'Anulado': 'bg-danger'
};

// COMPONENTE DE SOLO LECTURA

export default function PedidosConsulta() {

  const [pedidos, setPedidos] = useState([]);
  const [productos, setProductos] = useState([]);

  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState('');
  const [codigo, setCodigo] = useState('');

  const [busquedaProducto, setBusquedaProducto] =
    useState('');

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [actualizacion, setActualizacion] =
    useState(0);

  // CONSULTAR DATOS REALES

  useEffect(() => {

    let activo = true;

    Promise.all([
      apiOrders(),
      apiProducts()
    ])

      .then(([datosPedidos, datosProductos]) => {

        if (!activo) return;

        setPedidos(datosPedidos);
        setProductos(datosProductos);
        setError('');

      })

      .catch(error => {

        if (!activo) return;

        setError(
          error.message ||
          'No fue posible consultar la información.'
        );

      })

      .finally(() => {

        if (activo) {
          setCargando(false);
        }

      });

    return () => {
      activo = false;
    };

  }, [actualizacion]);

  // ACTUALIZAR INFORMACION

  const actualizar = () => {

    setCargando(true);
    setError('');

    setActualizacion(valor => valor + 1);

  };

  // FILTRAR PEDIDOS

  const pedidosFiltrados = pedidos.filter(pedido => {

    const texto = busqueda.trim().toLowerCase();

    const coincideBusqueda = [
      pedido.id,
      pedido.cliente,
      pedido.email
    ].some(valor =>
      String(valor ?? '')
        .toLowerCase()
        .includes(texto)
    );

    const coincideEstado =
      !estado || pedido.estado === estado;

    const coincideProducto =
      !codigo ||
      (pedido.articulos ?? []).some(
        articulo => articulo.codigo === codigo
      );

    return (
      coincideBusqueda &&
      coincideEstado &&
      coincideProducto
    );

  });

  // FILTRAR PRODUCTOS

  const productosFiltrados = productos.filter(
    producto => {

      const texto =
        busquedaProducto.trim().toLowerCase();

      return [
        producto.codigo,
        producto.nombre,
        producto.categoria,
        producto.material
      ].some(valor =>
        String(valor ?? '')
          .toLowerCase()
          .includes(texto)
      );

    }
  );

  const restablecer = () => {

    setBusqueda('');
    setEstado('');
    setCodigo('');

  };

  return (

    <section className="container py-5 orders-page">

      <p className="eyebrow mb-1">
        Gestión comercial
      </p>

      <h1 className="orders-title">
        Pedidos
      </h1>

      <p className="text-muted">
        Consulta los pedidos registrados y los
        productos disponibles de Maderas Finas.
      </p>

      <div className="alert alert-info">

        <strong>Modo de solo lectura.</strong>

        {' '}

        Tu perfil permite consultar información,
        pero no crear, modificar ni eliminar registros.

      </div>

      <button
        type="button"
        className="btn btn-outline-madera mb-4"
        onClick={actualizar}
        disabled={cargando}
      >
        Actualizar información
      </button>

      {cargando && (

        <div className="alert alert-light" role="status">
          Cargando información...
        </div>

      )}

      {error && (

        <div className="alert alert-danger" role="alert">
          {error}
        </div>

      )}

      {!cargando && !error && (

        <>

          {/* INDICADORES */}

          <div className="row g-3 mb-4">

            {[
              {
                titulo: 'Pedidos registrados',
                valor: pedidos.length
              },
              {
                titulo: 'Pedidos pendientes',
                valor: pedidos.filter(
                  p => p.estado === 'Pendiente'
                ).length
              },
              {
                titulo: 'Pedidos entregados',
                valor: pedidos.filter(
                  p => p.estado === 'Entregado'
                ).length
              },
              {
                titulo: 'Productos disponibles',
                valor: productos.filter(
                  p => Number(p.stock) > 0
                ).length
              }
            ].map(indicador => (

              <div
                key={indicador.titulo}
                className="col-12 col-sm-6 col-lg-3"
              >

                <article className="card shadow-sm h-100">

                  <div className="card-body">

                    <p className="text-muted mb-2">
                      {indicador.titulo}
                    </p>

                    <strong className="fs-3">
                      {indicador.valor}
                    </strong>

                  </div>

                </article>

              </div>

            ))}

          </div>

          {/* CONSULTA DE PEDIDOS */}

          <article className="card shadow-sm mb-4">

            <div className="card-body">

              <h2 className="h5 mb-3">
                Pedidos registrados
              </h2>

              <div className="row g-3 mb-4">

                <div className="col-12 col-md-4">

                  <label
                    htmlFor="buscar-pedido"
                    className="form-label"
                  >
                    Buscar pedido
                  </label>

                  <input
                    id="buscar-pedido"
                    type="search"
                    className="form-control"
                    placeholder="Pedido o cliente"
                    value={busqueda}
                    onChange={e =>
                      setBusqueda(e.target.value)
                    }
                  />

                </div>

                <div className="col-12 col-md-3">

                  <label
                    htmlFor="filtrar-estado"
                    className="form-label"
                  >
                    Estado
                  </label>

                  <select
                    id="filtrar-estado"
                    className="form-select"
                    value={estado}
                    onChange={e =>
                      setEstado(e.target.value)
                    }
                  >

                    <option value="">
                      Todos los estados
                    </option>

                    {ESTADOS.map(item => (

                      <option key={item} value={item}>
                        {item}
                      </option>

                    ))}

                  </select>

                </div>

                <div className="col-12 col-md-3">

                  <label
                    htmlFor="filtrar-producto"
                    className="form-label"
                  >
                    Producto
                  </label>

                  <select
                    id="filtrar-producto"
                    className="form-select"
                    value={codigo}
                    onChange={e =>
                      setCodigo(e.target.value)
                    }
                  >

                    <option value="">
                      Todos los productos
                    </option>

                    {productos.map(producto => (

                      <option
                        key={producto.codigo}
                        value={producto.codigo}
                      >
                        {producto.nombre}
                      </option>

                    ))}

                  </select>

                </div>

                <div className="col-12 col-md-2 d-flex align-items-end">

                  <button
                    type="button"
                    className="btn btn-outline-secondary w-100"
                    onClick={restablecer}
                  >
                    Restablecer
                  </button>

                </div>

              </div>

              <div className="table-responsive">

                <table className="table table-hover align-middle">

                  <thead>

                    <tr>
                      <th>Pedido</th>
                      <th>Fecha</th>
                      <th>Cliente</th>
                      <th>Productos</th>
                      <th>Total</th>
                      <th>Estado</th>
                    </tr>

                  </thead>

                  <tbody>

                    {pedidosFiltrados.map(pedido => (

                      <tr key={pedido.id}>

                        <td>
                          <strong>{pedido.id}</strong>
                        </td>

                        <td>
                          {fecha(pedido.creadoEn)}
                        </td>

                        <td>
                          {pedido.cliente}

                          <div className="small text-muted">
                            {pedido.email}
                          </div>
                        </td>

                        <td>

                          {(pedido.articulos ?? []).map(
                            (articulo, indice) => (

                              <div
                                key={`${articulo.codigo}-${indice}`}
                              >
                                {articulo.nombre}
                                {' × '}
                                {articulo.cantidad}
                              </div>

                            )
                          )}

                        </td>

                        <td>
                          {moneda(pedido.total)}
                        </td>

                        <td>

                          <span
                            className={`badge ${
                              coloresEstado[pedido.estado] ||
                              'bg-secondary'
                            }`}
                          >
                            {pedido.estado}
                          </span>

                        </td>

                      </tr>

                    ))}

                    {pedidosFiltrados.length === 0 && (

                      <tr>

                        <td
                          colSpan={6}
                          className="text-center text-muted py-4"
                        >
                          No se encontraron pedidos.
                        </td>

                      </tr>

                    )}

                  </tbody>

                </table>

              </div>

            </div>

          </article>

          {/* CONSULTA DE PRODUCTOS */}

          <article className="card shadow-sm">

            <div className="card-body">

              <h2 className="h5 mb-3">
                Consulta de productos
              </h2>

              <input
                type="search"
                className="form-control mb-3"
                aria-label="Buscar productos"
                placeholder="Buscar por código, nombre o categoría"
                value={busquedaProducto}
                onChange={e =>
                  setBusquedaProducto(e.target.value)
                }
              />

              <div className="table-responsive">

                <table className="table table-hover align-middle">

                  <thead>

                    <tr>
                      <th>Código</th>
                      <th>Producto</th>
                      <th>Categoría</th>
                      <th>Material</th>
                      <th>Precio</th>
                      <th>Stock</th>
                      <th>Disponibilidad</th>
                    </tr>

                  </thead>

                  <tbody>

                    {productosFiltrados.map(producto => (

                      <tr key={producto.codigo}>

                        <td>{producto.codigo}</td>

                        <td>{producto.nombre}</td>

                        <td>{producto.categoria}</td>

                        <td>{producto.material}</td>

                        <td>{moneda(producto.precio)}</td>

                        <td>{producto.stock}</td>

                        <td>

                          <span
                            className={`badge ${
                              Number(producto.stock) > 0
                                ? 'bg-success'
                                : 'bg-danger'
                            }`}
                          >
                            {Number(producto.stock) > 0
                              ? 'Disponible'
                              : 'Sin stock'}
                          </span>

                        </td>

                      </tr>

                    ))}

                    {productosFiltrados.length === 0 && (

                      <tr>

                        <td
                          colSpan={7}
                          className="text-center text-muted py-4"
                        >
                          No se encontraron productos.
                        </td>

                      </tr>

                    )}

                  </tbody>

                </table>

              </div>

            </div>

          </article>

        </>

      )}

    </section>

  );

}
