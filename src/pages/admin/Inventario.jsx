import { useEffect, useState } from 'react';
import { apiCreateInventoryMovement, apiInventory, apiInventoryMovements } from '../../api';

export default function Inventario() {
  const [stock, setStock] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [formulario, setFormulario] = useState({ codigoProducto: '', tipo: 'ENTRADA', cantidad: 1, motivo: '' });
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const cargar = async () => {
    setCargando(true); setError('');
    try { const [existencias, historial] = await Promise.all([apiInventory(), apiInventoryMovements()]); setStock(existencias); setMovimientos(historial); }
    catch (e) { setError(e.message); }
    finally { setCargando(false); }
  };
  useEffect(() => { cargar(); }, []);
  const enviar = async e => {
    e.preventDefault(); setError('');
    try { await apiCreateInventoryMovement({ ...formulario, cantidad: Number(formulario.cantidad) }); setFormulario({ ...formulario, cantidad: 1, motivo: '' }); await cargar(); }
    catch (err) { setError(err.message); }
  };

  return <section className="container py-4">
    <p className="text-uppercase small text-warning fw-bold mb-1">Operaciones de bodega</p><h1>Inventario</h1>
    <p className="text-muted">Consulta existencias y registra ajustes trazables, entradas y salidas.</p>
    {error && <div className="alert alert-danger">{error}</div>}
    <article className="card mb-4"><div className="card-header fw-bold">Registrar movimiento</div><div className="card-body">
      <form className="row g-3" onSubmit={enviar}>
        <div className="col-md-3"><label className="form-label" htmlFor="inventario-producto">Producto</label><select id="inventario-producto" className="form-select" value={formulario.codigoProducto} onChange={e => setFormulario({ ...formulario, codigoProducto: e.target.value })} required><option value="">Seleccionar</option>{stock.map(x => <option key={x.codigoProducto}>{x.codigoProducto}</option>)}</select></div>
        <div className="col-md-2"><label className="form-label" htmlFor="inventario-tipo">Tipo</label><select id="inventario-tipo" className="form-select" value={formulario.tipo} onChange={e => setFormulario({ ...formulario, tipo: e.target.value })}><option>ENTRADA</option><option>SALIDA</option><option>AJUSTE</option></select></div>
        <div className="col-md-2"><label className="form-label" htmlFor="inventario-cantidad">Cantidad / stock final</label><input id="inventario-cantidad" className="form-control" type="number" min="0" value={formulario.cantidad} onChange={e => setFormulario({ ...formulario, cantidad: e.target.value })} required /></div>
        <div className="col-md-3"><label className="form-label" htmlFor="inventario-motivo">Motivo</label><input id="inventario-motivo" className="form-control" maxLength="250" value={formulario.motivo} onChange={e => setFormulario({ ...formulario, motivo: e.target.value })} required /></div>
        <div className="col-md-2 d-flex align-items-end"><button className="btn btn-madera w-100" disabled={cargando}>Registrar</button></div>
      </form></div></article>
    <article className="card mb-4"><div className="card-header fw-bold d-flex justify-content-between">Existencias <button className="btn btn-outline-secondary btn-sm" onClick={cargar}>Actualizar</button></div><div className="table-responsive"><table className="table table-hover align-middle mb-0"><thead><tr><th>Producto</th><th>Stock</th><th>Stock crítico</th><th>Estado</th></tr></thead><tbody>{stock.map(x => <tr key={x.codigoProducto}><td>{x.codigoProducto}</td><td>{x.stockActual}</td><td>{x.stockCritico}</td><td><span className={`badge ${x.stockBajo ? 'bg-danger' : 'bg-success'}`}>{x.stockBajo ? 'Reponer' : 'Disponible'}</span></td></tr>)}{!stock.length && <tr><td colSpan="4" className="text-center">Sin existencias</td></tr>}</tbody></table></div></article>
    <article className="card"><div className="card-header fw-bold">Movimientos recientes</div><div className="table-responsive"><table className="table table-striped align-middle mb-0"><thead><tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th>Cantidad</th><th>Antes</th><th>Después</th><th>Motivo</th></tr></thead><tbody>{movimientos.map(x => <tr key={x.id}><td>{x.fechaMovimiento ? new Date(x.fechaMovimiento).toLocaleString('es-CL') : '—'}</td><td>{x.codigoProducto}</td><td>{x.tipo}</td><td>{x.cantidad}</td><td>{x.stockAnterior}</td><td>{x.stockPosterior}</td><td>{x.motivo}</td></tr>)}{!movimientos.length && <tr><td colSpan="7" className="text-center">Sin movimientos</td></tr>}</tbody></table></div></article>
  </section>;
}
