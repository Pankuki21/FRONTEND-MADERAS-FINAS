import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiSalesReport, apiSaveReport } from '../../api';

// Formato monetario chileno

const formatoMoneda = (valor) =>
  Number(valor ?? 0).toLocaleString('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0
  });

const formatoNumero = (valor) =>
  Number(valor ?? 0).toLocaleString('es-CL');

// Obtener fecha actual en Chile

function fechaActual() {

  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());

  const obtener = (tipo) =>
    partes.find(parte => parte.type === tipo).value;

  return `${obtener('year')}-${obtener('month')}-${obtener('day')}`;

}

function periodoActual() {

  const hoy = fechaActual();

  return {
    desde: `${hoy.slice(0, 7)}-01`,
    hasta: hoy
  };

}

// Componente reutilizable para indicadores

function Indicador({ titulo, valor }) {

  return (
    <div className="col-12 col-sm-6 col-lg-3">
      <article className="card shadow-sm h-100">
        <div className="card-body">

          <p className="text-muted mb-2">
            {titulo}
          </p>

          <strong className="fs-3">
            {valor}
          </strong>

        </div>
      </article>
    </div>
  );

}

// Dashboard administrativo

export default function Ventas() {

  const [filtros, setFiltros] =
    useState(periodoActual);

  const [consulta, setConsulta] =
    useState(periodoActual);

  const [reporte, setReporte] =
    useState(null);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState('');

  const guardarReporte = async () => {
    const nombre = window.prompt('Nombre para guardar este reporte');
    if (!nombre?.trim()) return;
    try {
      await apiSaveReport(nombre.trim(), 'Reporte de ventas y pagos', consulta.desde, consulta.hasta);
      window.alert('Reporte guardado en el historial.');
    } catch (errorGuardado) {
      setError(errorGuardado.message || 'No se pudo guardar el reporte.');
    }
  };

  // Consultar datos reales

  useEffect(() => {

    let activo = true;

    apiSalesReport(
      consulta.desde,
      consulta.hasta
    )

      .then(datos => {

        if (!activo) return;

        setReporte(datos);
        setError('');

      })

      .catch(error => {

        if (!activo) return;

        setReporte(null);

        setError(
          error.message ||
          'No fue posible obtener el reporte de ventas.'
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

  }, [consulta]);

  // Actualizar filtros

  const cambiarFiltro = (evento) => {

    const { name, value } = evento.target;

    setFiltros(actual => ({
      ...actual,
      [name]: value
    }));

  };

  // Consultar periodo

  const consultar = (evento) => {

    evento.preventDefault();

    if (!filtros.desde || !filtros.hasta) {

      setError('Debes seleccionar ambas fechas.');
      return;

    }

    if (filtros.desde > filtros.hasta) {

      setError(
        'La fecha desde no puede ser posterior a hasta.'
      );

      return;

    }

    const dias = (
      Date.parse(filtros.hasta) -
      Date.parse(filtros.desde)
    ) / 86400000;

    if (dias > 365) {

      setError(
        'El periodo no puede superar los 366 dias.'
      );

      return;

    }

    setCargando(true);
    setError('');
    setReporte(null);
    setConsulta({ ...filtros });

  };

  // Restablecer periodo

  const restablecer = () => {

    const periodo = periodoActual();

    setFiltros(periodo);
    setCargando(true);
    setError('');
    setReporte(null);
    setConsulta(periodo);

  };

  const ventasDiarias =
    reporte?.ventasPorDia ?? [];

  const productos =
    reporte?.productosMasVendidos ?? [];

  const estados =
    reporte?.pedidosPorEstado ?? [];

  const montoMaximo = Math.max(
    1,
    ...ventasDiarias.map(
      dia => Number(dia.montoTotal)
    )
  );

  return (

    <section className="container py-5">

      <Link
        to="/admin"
        className="btn btn-outline-madera mb-3"
      >
        Volver al panel
      </Link>

      <p className="eyebrow mb-1">
        Administración
      </p>

      <h1 className="orders-title mb-2">
        Reporte de ventas
      </h1>

      <p className="text-muted mb-4">
        Consulta los indicadores comerciales
        y pedidos registrados de Maderas Finas.
      </p>

      <div className="d-flex gap-2 mb-3">
        <Link to="/admin/reportes/historial" className="btn btn-outline-madera">Historial de reportes</Link>
        {reporte && <button type="button" className="btn btn-madera" onClick={guardarReporte}>Guardar reporte</button>}
      </div>

      {/* FILTROS */}

      <div className="card shadow-sm mb-4">

        <div className="card-body">

          <h2 className="h5 mb-3">
            Filtrar por periodo
          </h2>

          <form onSubmit={consultar}>

            <div className="row g-3 align-items-end">

              <div className="col-12 col-md-4">

                <label
                  htmlFor="ventas-desde"
                  className="form-label"
                >
                  Desde
                </label>

                <input
                  id="ventas-desde"
                  type="date"
                  name="desde"
                  className="form-control"
                  value={filtros.desde}
                  onChange={cambiarFiltro}
                  required
                />

              </div>

              <div className="col-12 col-md-4">

                <label
                  htmlFor="ventas-hasta"
                  className="form-label"
                >
                  Hasta
                </label>

                <input
                  id="ventas-hasta"
                  type="date"
                  name="hasta"
                  className="form-control"
                  value={filtros.hasta}
                  onChange={cambiarFiltro}
                  required
                />

              </div>

              <div className="col-12 col-md-4">

                <div className="d-flex flex-wrap gap-2">

                  <button
                    type="submit"
                    className="btn btn-madera"
                    disabled={cargando}
                  >
                    Consultar
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={restablecer}
                    disabled={cargando}
                  >
                    Restablecer
                  </button>

                </div>

              </div>

            </div>

          </form>

        </div>

      </div>

      {/* ESTADOS DE CARGA Y ERROR */}

      {cargando && (

        <div
          className="text-center py-5"
          role="status"
        >

          <div
            className="spinner-border mb-3"
            aria-hidden="true"
          />

          <p>
            Cargando reporte de ventas...
          </p>

        </div>

      )}

      {error && (

        <div
          className="alert alert-danger"
          role="alert"
        >
          {error}
        </div>

      )}

      {/* RESULTADOS */}

      {!cargando && reporte && (

        <>

          <p className="text-muted">

            Periodo: {reporte.desde}
            {' al '}
            {reporte.hasta}

          </p>

          {reporte.totalPedidos === 0 && (

            <div className="alert alert-info">
              No existen pedidos registrados
              durante el periodo seleccionado.
            </div>

          )}

          {/* INDICADORES PRINCIPALES */}

          <div className="row g-3 mb-4">

            <Indicador
              titulo="Monto de pedidos no anulados"
              valor={formatoMoneda(
                reporte.montoTotalVentas ?? reporte.montoTotalPedidos
              )}
            />

            <Indicador
              titulo="Pedidos registrados"
              valor={formatoNumero(
                reporte.totalPedidos
              )}
            />

            <Indicador
              titulo="Unidades de pedidos no anulados"
              valor={formatoNumero(
                reporte.unidadesVendidas
              )}
            />

            <Indicador
              titulo="Ticket promedio"
              valor={formatoMoneda(
                reporte.ticketPromedio
              )}
            />

            <Indicador
              titulo="Monto entregado"
              valor={formatoMoneda(
                reporte.montoEntregado
              )}
            />

            <Indicador
              titulo="Monto anulado"
              valor={formatoMoneda(
                reporte.montoAnulado
              )}
            />

            <Indicador
              titulo="Pedidos entregados"
              valor={formatoNumero(
                reporte.pedidosEntregados
              )}
            />

            <Indicador
              titulo="Pedidos anulados"
              valor={formatoNumero(
                reporte.pedidosAnulados
              )}
            />

            <Indicador titulo="Pagos aprobados" valor={formatoNumero(reporte.pagosAprobados)} />
            <Indicador titulo="Monto pagado aprobado" valor={formatoMoneda(reporte.montoPagosAprobados)} />
            <Indicador titulo="Pagos rechazados" valor={formatoNumero(reporte.pagosRechazados)} />
            <Indicador titulo="Monto rechazado" valor={formatoMoneda(reporte.montoPagosRechazados)} />

          </div>

          {/* EVOLUCION DIARIA */}

          <div className="card shadow-sm mb-4">

            <div className="card-body">

              <h2 className="h5 mb-3">
                Evolución diaria de ventas
              </h2>

              {ventasDiarias.map(dia => (

                <div
                  key={dia.fecha}
                  className="mb-3"
                >

                  <div className="d-flex justify-content-between flex-wrap gap-2 mb-1">

                    <span>
                      {dia.fecha}
                    </span>

                    <strong>
                      {formatoMoneda(dia.montoTotal)}
                    </strong>

                  </div>

                  <div
                    className="progress"
                    style={{ height: '12px' }}
                    role="progressbar"
                    aria-label={`Monto del ${dia.fecha}`}
                    aria-valuemin={0}
                    aria-valuemax={montoMaximo}
                    aria-valuenow={Number(dia.montoTotal)}
                  >

                    <div
                      className="progress-bar bg-success"
                      style={{
                        width: `${
                          Number(dia.montoTotal) /
                          montoMaximo * 100
                        }%`
                      }}
                    />

                  </div>

                  <small className="text-muted">

                    {formatoNumero(dia.cantidadPedidos)}
                    {' pedidos · '}
                    {formatoNumero(dia.unidadesVendidas)}
                    {' unidades'}

                  </small>

                </div>

              ))}

            </div>

          </div>

          {/* RANKING DE PRODUCTOS */}

          <div className="card shadow-sm mb-4">

            <div className="card-body">

              <h2 className="h5 mb-3">
                Productos más vendidos
              </h2>

              <div className="table-responsive">

                <table className="table table-hover align-middle">

                  <thead>

                    <tr>

                      <th scope="col">Posición</th>

                      <th scope="col">Código</th>

                      <th scope="col">Producto</th>

                      <th scope="col">Unidades</th>

                      <th scope="col">Monto total</th>

                    </tr>

                  </thead>

                  <tbody>

                    {productos.map((producto, indice) => (

                      <tr key={producto.codigo}>

                        <td>{indice + 1}</td>

                        <td>{producto.codigo}</td>

                        <td>{producto.nombre}</td>

                        <td>
                          {formatoNumero(
                            producto.cantidadVendida
                          )}
                        </td>

                        <td>
                          {formatoMoneda(
                            producto.montoTotal
                          )}
                        </td>

                      </tr>

                    ))}

                    {productos.length === 0 && (

                      <tr>

                        <td
                          colSpan={5}
                          className="text-center text-muted"
                        >
                          No hay productos para este periodo.
                        </td>

                      </tr>

                    )}

                  </tbody>

                </table>

              </div>

            </div>

          </div>

          {/* DISTRIBUCION DE PEDIDOS */}

          <div className="card shadow-sm mb-4">

            <div className="card-body">

              <h2 className="h5 mb-3">
                Pedidos por estado
              </h2>

              <div className="table-responsive">

                <table className="table table-hover align-middle">

                  <thead>

                    <tr>

                      <th scope="col">Estado</th>

                      <th scope="col">Cantidad</th>

                      <th scope="col">Monto</th>

                    </tr>

                  </thead>

                  <tbody>

                    {estados.map(estado => (

                      <tr key={estado.estado}>

                        <td>{estado.estado}</td>

                        <td>
                          {formatoNumero(
                            estado.cantidad
                          )}
                        </td>

                        <td>
                          {formatoMoneda(
                            estado.montoTotal
                          )}
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            </div>

          </div>

          <p className="text-muted small">

            Los importes de pagos se obtienen del historial persistido
            por ventas-service. Las devoluciones no alteran el total
            original de la venta.

          </p>

        </>

      )}

    </section>

  );

}
