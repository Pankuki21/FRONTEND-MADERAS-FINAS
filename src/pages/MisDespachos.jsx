import { useCallback, useEffect, useState } from 'react';

import { apiMyShipments } from '../api';

const fecha = valor => valor
  ? new Date(valor).toLocaleString('es-CL', { timeZone: 'America/Santiago' })
  : '—';

const pasos = ['Preparando', 'Despachado', 'Entregado'];

export default function MisDespachos() {
  const [despachos, setDespachos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargarDespachos = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const respuesta = await apiMyShipments();
      setDespachos(Array.isArray(respuesta) ? respuesta : []);
    } catch (solicitud) {
      setError(solicitud.message || 'No fue posible consultar tus despachos.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarDespachos();
  }, [cargarDespachos]);

  return (
    <main className="container py-5">
      <p className="eyebrow mb-1">Tu compra</p>
      <h1 className="orders-title mb-2">Seguimiento de mis despachos</h1>
      <p className="text-muted mb-4">Consulta el estado y los datos de entrega de tus pedidos.</p>

      <button className="btn btn-outline-madera mb-4" type="button" onClick={cargarDespachos} disabled={cargando}>
        Actualizar seguimiento
      </button>

      {cargando && <div className="alert alert-light" role="status">Cargando tus despachos...</div>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {!cargando && !error && despachos.length === 0 && (
        <div className="card shadow-sm"><div className="card-body text-muted">Aún no tienes despachos registrados.</div></div>
      )}

      <div className="row g-4">
        {despachos.map(despacho => {
          const pasoActual = pasos.indexOf(despacho.estado);
          return (
            <div className="col-12" key={despacho.id}>
              <article className="card shadow-sm">
                <div className="card-header d-flex flex-wrap justify-content-between gap-2">
                  <strong>Pedido {despacho.ventaId}</strong>
                  <span className={`badge ${despacho.estado === 'Anulado' ? 'bg-danger' : 'bg-info text-dark'}`}>{despacho.estado}</span>
                </div>
                <div className="card-body">
                  {despacho.estado === 'Anulado' ? (
                    <div className="alert alert-warning mb-3">Este despacho fue anulado.</div>
                  ) : (
                    <ol className="d-flex flex-wrap gap-4 ps-3 mb-4" aria-label={`Progreso del despacho ${despacho.id}`}>
                      {pasos.map((paso, indice) => (
                        <li key={paso} className={indice <= pasoActual ? 'fw-bold text-success' : 'text-muted'}>{paso}</li>
                      ))}
                    </ol>
                  )}
                  <div className="row g-3">
                    <div className="col-12 col-md-6"><span className="text-muted d-block">Dirección</span><strong>{[despacho.direccion, despacho.piso && `Piso ${despacho.piso}`, despacho.comuna, despacho.region].filter(Boolean).join(', ')}</strong></div>
                    <div className="col-12 col-md-6"><span className="text-muted d-block">Transportista</span><strong>{despacho.transportista || 'Aún no asignado'}</strong></div>
                    <div className="col-12 col-md-6"><span className="text-muted d-block">Código de seguimiento</span><strong>{despacho.codigoSeguimiento || 'Aún no disponible'}</strong></div>
                    <div className="col-12 col-md-6"><span className="text-muted d-block">Última actualización</span><strong>{fecha(despacho.actualizadoEn || despacho.creadoEn)}</strong></div>
                    {despacho.observacion && <div className="col-12"><span className="text-muted d-block">Información del despacho</span><strong>{despacho.observacion}</strong></div>}
                  </div>
                </div>
              </article>
            </div>
          );
        })}
      </div>
    </main>
  );
}
