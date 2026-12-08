import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  apiCreateShipment,
  apiDeleteShipment,
  apiOrders,
  apiShipments,
  apiUpdateShipment
} from '../../api';

const ESTADOS_DESPACHO = [
  'Preparando',
  'Despachado',
  'Entregado',
  'Anulado'
];

const FORMULARIO_VACIO = {
  ventaId: '',
  direccion: '',
  piso: '',
  region: '',
  comuna: '',
  indicaciones: ''
};

const moneda = valor =>
  Number(valor ?? 0).toLocaleString('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0
  });

const fecha = valor =>
  valor
    ? new Date(valor).toLocaleString('es-CL', {
        timeZone: 'America/Santiago'
      })
    : '-';

const camposEdicion = despacho => ({
  estado: despacho.estado || 'Preparando',
  transportista: despacho.transportista || '',
  codigoSeguimiento: despacho.codigoSeguimiento || '',
  observacion: despacho.observacion || ''
});

const idVentaNormalizado = valor =>
  String(valor ?? '').replace(/^PED-/i, '');

const estadoDespachoDesdePedido = estado => ({
  'Pendiente': 'Preparando',
  'En preparación': 'Preparando',
  'Despachado': 'Despachado',
  'Entregado': 'Entregado',
  'Anulado': 'Anulado'
}[estado]);

export default function Despachos({ modoVendedor = false }) {
  const [despachos, setDespachos] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [ediciones, setEdiciones] = useState({});
  const [busqueda, setBusqueda] = useState('');
  const [actualizacion, setActualizacion] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    let activo = true;

    Promise.all([apiShipments(), apiOrders()])
      .then(async ([datosDespachos, datosPedidos]) => {
        if (!activo) return;

        const despachosIniciales = Array.isArray(datosDespachos)
          ? datosDespachos
          : [];
        const listaPedidos = Array.isArray(datosPedidos) ? datosPedidos : [];
        const pedidosPorId = new Map(
          listaPedidos.map(pedido => [idVentaNormalizado(pedido.id), pedido])
        );
        const listaDespachos = await Promise.all(despachosIniciales.map(async despacho => {
          const pedido = pedidosPorId.get(idVentaNormalizado(despacho.ventaId));
          const estadoEsperado = pedido
            ? estadoDespachoDesdePedido(pedido.estado)
            : null;

          if (!estadoEsperado || estadoEsperado === despacho.estado
            || ['Entregado', 'Anulado'].includes(despacho.estado)) {
            return despacho;
          }

          try {
            return await apiUpdateShipment(despacho.id, {
              ...camposEdicion(despacho),
              estado: estadoEsperado
            });
          } catch {
            return despacho;
          }
        }));

        if (!activo) return;
        setDespachos(listaDespachos);
        setPedidos(listaPedidos);
        setEdiciones(Object.fromEntries(
          listaDespachos.map(despacho => [
            despacho.id,
            camposEdicion(despacho)
          ])
        ));
        setErrorCarga('');
      })
      .catch(errorSolicitud => {
        if (!activo) return;
        setErrorCarga(
          errorSolicitud.message ||
          'No fue posible cargar los despachos.'
        );
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [actualizacion]);

  const pedidosSinDespacho = useMemo(() => {
    const ventasConDespacho = new Set(
      despachos.map(despacho => despacho.ventaId)
    );

    return pedidos.filter(pedido =>
      !ventasConDespacho.has(pedido.id) && pedido.estado !== 'Anulado'
    );
  }, [despachos, pedidos]);

  const despachosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();

    if (!texto) return despachos;

    return despachos.filter(despacho => [
      despacho.id,
      despacho.ventaId,
      despacho.cliente,
      despacho.email,
      despacho.direccion,
      despacho.region,
      despacho.comuna,
      despacho.estado,
      despacho.codigoSeguimiento
    ].some(valor => String(valor ?? '').toLowerCase().includes(texto)));
  }, [busqueda, despachos]);

  const cambiarFormulario = evento => {
    const { name, value } = evento.target;
    setError('');
    setMensaje('');

    if (name === 'ventaId') {
      const pedido = pedidos.find(item => item.id === value);
      setFormulario(actual => ({
        ...actual,
        ventaId: value,
        direccion: pedido?.direccion || '',
        piso: pedido?.piso || '',
        region: pedido?.region || '',
        comuna: pedido?.comuna || '',
        indicaciones: pedido?.indicaciones || ''
      }));
      return;
    }

    setFormulario(actual => ({ ...actual, [name]: value }));
  };

  const actualizarInformacion = () => {
    setCargando(true);
    setErrorCarga('');
    setActualizacion(valor => valor + 1);
  };

  const crearDespacho = async evento => {
    evento.preventDefault();
    setError('');
    setMensaje('');

    if (!formulario.ventaId) {
      setError('Selecciona una venta para crear el despacho.');
      return;
    }
    if (formulario.direccion.trim().length < 5) {
      setError('Ingresa una dirección válida de al menos 5 caracteres.');
      return;
    }
    if (!formulario.region || !formulario.comuna) {
      setError('Completa la región y la comuna de entrega.');
      return;
    }

    setGuardando(true);
    try {
      const creado = await apiCreateShipment({
        ventaId: formulario.ventaId,
        direccion: formulario.direccion.trim(),
        piso: formulario.piso.trim() || null,
        region: formulario.region.trim(),
        comuna: formulario.comuna.trim(),
        indicaciones: formulario.indicaciones.trim() || null,
        transportista: null,
        codigoSeguimiento: null
      });

      setDespachos(actuales => [creado, ...actuales]);
      setEdiciones(actuales => ({
        ...actuales,
        [creado.id]: camposEdicion(creado)
      }));
      setFormulario(FORMULARIO_VACIO);
      setMensaje(`Se creó el despacho ${creado.id}.`);
    } catch (errorSolicitud) {
      setError(errorSolicitud.message || 'No se pudo crear el despacho.');
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEdicion = (id, campo, valor) => {
    setEdiciones(actuales => ({
      ...actuales,
      [id]: {
        ...camposEdicion(despachos.find(item => item.id === id) || {}),
        ...actuales[id],
        [campo]: valor
      }
    }));
    setError('');
    setMensaje('');
  };

  const guardarCambios = async despacho => {
    const actualizacionDespacho = ediciones[despacho.id]
      || camposEdicion(despacho);

    setGuardando(true);
    setError('');
    setMensaje('');

    try {
      const actualizado = await apiUpdateShipment(
        despacho.id,
        {
          estado: actualizacionDespacho.estado,
          transportista: actualizacionDespacho.transportista.trim() || null,
          codigoSeguimiento:
            actualizacionDespacho.codigoSeguimiento.trim() || null,
          observacion: actualizacionDespacho.observacion.trim() || null
        }
      );

      setDespachos(actuales => actuales.map(item =>
        item.id === actualizado.id ? actualizado : item
      ));
      setEdiciones(actuales => ({
        ...actuales,
        [actualizado.id]: camposEdicion(actualizado)
      }));
      setMensaje(`Se actualizaron los datos de ${actualizado.id}.`);
    } catch (errorSolicitud) {
      setError(errorSolicitud.message || 'No se pudo actualizar el despacho.');
    } finally {
      setGuardando(false);
    }
  };

  const eliminarDespacho = async despacho => {
    if (!['Preparando', 'Anulado'].includes(despacho.estado)) {
      setError('Solo se puede eliminar un despacho en preparación o anulado.');
      return;
    }

    if (!window.confirm(`¿Deseas eliminar el despacho ${despacho.id}?`)) {
      return;
    }

    setGuardando(true);
    setError('');
    setMensaje('');

    try {
      await apiDeleteShipment(despacho.id);
      setDespachos(actuales => actuales.filter(
        item => item.id !== despacho.id
      ));
      setEdiciones(actuales => {
        const siguientes = { ...actuales };
        delete siguientes[despacho.id];
        return siguientes;
      });
      setMensaje(`Se eliminó el despacho ${despacho.id}.`);
    } catch (errorSolicitud) {
      setError(errorSolicitud.message || 'No se pudo eliminar el despacho.');
    } finally {
      setGuardando(false);
    }
  };

  const preparacion = despachos.filter(
    despacho => despacho.estado === 'Preparando'
  ).length;
  const enRuta = despachos.filter(
    despacho => despacho.estado === 'Despachado'
  ).length;
  const entregados = despachos.filter(
    despacho => despacho.estado === 'Entregado'
  ).length;

  return (
    <section className="container py-5">
      <Link
        to={modoVendedor ? '/pedidos' : '/admin'}
        className="btn btn-outline-madera mb-3"
      >
        {modoVendedor ? 'Volver a pedidos' : 'Volver al panel'}
      </Link>

      <p className="eyebrow mb-1">
        {modoVendedor ? 'Gestión comercial' : 'Administración'}
      </p>
      <h1 className="orders-title mb-2">Gestión de despachos</h1>
      <p className="text-muted mb-4">
        Consulta envíos, asigna transportistas y actualiza su seguimiento.
      </p>

      {modoVendedor && (
        <div className="alert alert-info" role="status">
          Puedes actualizar el estado y seguimiento de los despachos.
        </div>
      )}

      {errorCarga && <div className="alert alert-danger" role="alert">{errorCarga}</div>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {mensaje && <div className="alert alert-success" role="status">{mensaje}</div>}

      <div className="row g-3 mb-4">
        {[
          { titulo: 'Despachos registrados', valor: despachos.length },
          { titulo: 'En preparación', valor: preparacion },
          { titulo: 'En ruta', valor: enRuta },
          { titulo: 'Entregados', valor: entregados }
        ].map(indicador => (
          <div key={indicador.titulo} className="col-12 col-sm-6 col-lg-3">
            <article className="card shadow-sm h-100">
              <div className="card-body">
                <p className="text-muted mb-2">{indicador.titulo}</p>
                <strong className="fs-3">{indicador.valor}</strong>
              </div>
            </article>
          </div>
        ))}
      </div>

      <article className="card shadow-sm mb-4">
        <div className="card-header fw-bold">Crear despacho</div>
        <div className="card-body">
          <form onSubmit={crearDespacho}>
            <div className="row g-3">
              <div className="col-12 col-md-6">
                <label className="form-label" htmlFor="despacho-venta">
                  Venta sin despacho
                </label>
                <select
                  id="despacho-venta"
                  className="form-select"
                  name="ventaId"
                  value={formulario.ventaId}
                  onChange={cambiarFormulario}
                  required
                >
                  <option value="">Selecciona una venta</option>
                  {pedidosSinDespacho.map(pedido => (
                    <option key={pedido.id} value={pedido.id}>
                      {pedido.id} — {pedido.cliente} — {moneda(pedido.total)}
                    </option>
                  ))}
                </select>
                {!pedidosSinDespacho.length && !cargando && (
                  <small className="text-muted">
                    No hay ventas disponibles para crear un despacho.
                  </small>
                )}
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label" htmlFor="despacho-direccion">
                  Dirección
                </label>
                <input
                  id="despacho-direccion"
                  className="form-control"
                  name="direccion"
                  value={formulario.direccion}
                  onChange={cambiarFormulario}
                  maxLength="180"
                  required
                />
              </div>
              <div className="col-12 col-md-3">
                <label className="form-label" htmlFor="despacho-piso">Piso</label>
                <input
                  id="despacho-piso"
                  className="form-control"
                  name="piso"
                  value={formulario.piso}
                  onChange={cambiarFormulario}
                  maxLength="50"
                />
              </div>
              <div className="col-12 col-md-3">
                <label className="form-label" htmlFor="despacho-region">Región</label>
                <input
                  id="despacho-region"
                  className="form-control"
                  name="region"
                  value={formulario.region}
                  onChange={cambiarFormulario}
                  maxLength="80"
                  required
                />
              </div>
              <div className="col-12 col-md-3">
                <label className="form-label" htmlFor="despacho-comuna">Comuna</label>
                <input
                  id="despacho-comuna"
                  className="form-control"
                  name="comuna"
                  value={formulario.comuna}
                  onChange={cambiarFormulario}
                  maxLength="80"
                  required
                />
              </div>
              <div className="col-12 col-md-3">
                <label className="form-label" htmlFor="despacho-indicaciones">
                  Indicaciones
                </label>
                <input
                  id="despacho-indicaciones"
                  className="form-control"
                  name="indicaciones"
                  value={formulario.indicaciones}
                  onChange={cambiarFormulario}
                  maxLength="250"
                />
              </div>
            </div>
            <div className="d-flex flex-wrap gap-2 mt-4">
              <button
                className="btn btn-madera"
                type="submit"
                disabled={guardando || !pedidosSinDespacho.length}
              >
                Crear despacho
              </button>
              <button
                className="btn btn-outline-madera"
                type="button"
                onClick={actualizarInformacion}
                disabled={cargando || guardando}
              >
                Actualizar información
              </button>
            </div>
          </form>
        </div>
      </article>

      <article className="card shadow-sm">
        <div className="card-header fw-bold">Despachos registrados</div>
        <div className="card-body">
          <label className="form-label" htmlFor="buscar-despacho">
            Buscar despacho
          </label>
          <input
            id="buscar-despacho"
            type="search"
            className="form-control mb-3"
            placeholder="Código, venta, cliente, comuna o seguimiento"
            value={busqueda}
            onChange={evento => setBusqueda(evento.target.value)}
          />

          {cargando && <div className="alert alert-light" role="status">Cargando despachos...</div>}

          {!cargando && !errorCarga && (
            <div className="table-responsive">
              <table className="table table-striped table-hover align-middle">
                <thead className="table-dark">
                  <tr>
                    <th>Despacho / venta</th>
                    <th>Cliente y entrega</th>
                    <th>Estado</th>
                    <th>Transportista y seguimiento</th>
                    <th>Observación</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {despachosFiltrados.map(despacho => {
                    const edicion = ediciones[despacho.id]
                      || camposEdicion(despacho);
                    const sePuedeEliminar = [
                      'Preparando',
                      'Anulado'
                    ].includes(despacho.estado);

                    return (
                      <tr key={despacho.id}>
                        <td>
                          <strong>{despacho.id}</strong>
                          <div className="small text-muted">{despacho.ventaId}</div>
                          <div className="small text-muted">{fecha(despacho.creadoEn)}</div>
                        </td>
                        <td>
                          <strong>{despacho.cliente}</strong>
                          <div className="small text-muted">{despacho.email}</div>
                          <div>{despacho.direccion}{despacho.piso ? `, piso ${despacho.piso}` : ''}</div>
                          <div className="small text-muted">
                            {despacho.comuna}, {despacho.region}
                          </div>
                          {despacho.indicaciones && (
                            <div className="small text-muted">{despacho.indicaciones}</div>
                          )}
                        </td>
                        <td>
                          <label className="visually-hidden" htmlFor={`estado-${despacho.id}`}>
                            Estado del despacho {despacho.id}
                          </label>
                          <select
                            id={`estado-${despacho.id}`}
                            className="form-select form-select-sm"
                            value={edicion.estado}
                            onChange={evento => cambiarEdicion(
                              despacho.id,
                              'estado',
                              evento.target.value
                            )}
                            disabled={guardando || ['Entregado', 'Anulado'].includes(despacho.estado)}
                          >
                            {ESTADOS_DESPACHO.map(estado => (
                              <option key={estado} value={estado}>{estado}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <label className="visually-hidden" htmlFor={`transportista-${despacho.id}`}>
                            Transportista del despacho {despacho.id}
                          </label>
                          <input
                            id={`transportista-${despacho.id}`}
                            className="form-control form-control-sm mb-2"
                            placeholder="Transportista"
                            maxLength="80"
                            value={edicion.transportista}
                            onChange={evento => cambiarEdicion(
                              despacho.id,
                              'transportista',
                              evento.target.value
                            )}
                            disabled={guardando || ['Entregado', 'Anulado'].includes(despacho.estado)}
                          />
                          <label className="visually-hidden" htmlFor={`seguimiento-${despacho.id}`}>
                            Código de seguimiento {despacho.id}
                          </label>
                          <input
                            id={`seguimiento-${despacho.id}`}
                            className="form-control form-control-sm"
                            placeholder="Código de seguimiento"
                            maxLength="80"
                            value={edicion.codigoSeguimiento}
                            onChange={evento => cambiarEdicion(
                              despacho.id,
                              'codigoSeguimiento',
                              evento.target.value
                            )}
                            disabled={guardando || ['Entregado', 'Anulado'].includes(despacho.estado)}
                          />
                        </td>
                        <td>
                          <label className="visually-hidden" htmlFor={`observacion-${despacho.id}`}>
                            Observación del despacho {despacho.id}
                          </label>
                          <textarea
                            id={`observacion-${despacho.id}`}
                            className="form-control form-control-sm"
                            rows="2"
                            maxLength="250"
                            value={edicion.observacion}
                            onChange={evento => cambiarEdicion(
                              despacho.id,
                              'observacion',
                              evento.target.value
                            )}
                            disabled={guardando || ['Entregado', 'Anulado'].includes(despacho.estado)}
                          />
                        </td>
                        <td>
                          <div className="d-flex flex-column gap-2">
                            <button
                              className="btn btn-madera btn-sm"
                              type="button"
                              onClick={() => guardarCambios(despacho)}
                              disabled={guardando || ['Entregado', 'Anulado'].includes(despacho.estado)}
                            >
                              Guardar cambios
                            </button>
                            {!modoVendedor && (
                              <button
                                className="btn btn-outline-danger btn-sm"
                                type="button"
                                onClick={() => eliminarDespacho(despacho)}
                                disabled={guardando || !sePuedeEliminar}
                              >
                                Eliminar
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!despachosFiltrados.length && (
                    <tr>
                      <td colSpan="6" className="text-center text-muted py-4">
                        No se encontraron despachos.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </article>
    </section>
  );
}
