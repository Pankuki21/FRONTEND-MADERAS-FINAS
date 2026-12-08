import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  apiOrders,
  apiReturns,
  apiCreateReturn,
  generarClaveDevolucion
} from '../../api';

// FORMATO MONETARIO

const moneda = valor =>
  Number(valor ?? 0).toLocaleString('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0
  });

const formatoFecha = valor =>
  valor
    ? new Date(valor).toLocaleString('es-CL', {
        timeZone: 'America/Santiago'
      })
    : '-';

const normalizarCodigo = codigo =>
  String(codigo ?? '').trim().toUpperCase();

// COMPONENTE PRINCIPAL

export default function Devoluciones() {

  const [pedidos, setPedidos] = useState([]);
  const [devoluciones, setDevoluciones] = useState([]);

  const [pedidoId, setPedidoId] = useState('');
  const [motivo, setMotivo] = useState('');
  const [seleccion, setSeleccion] = useState({});

  const [busqueda, setBusqueda] = useState('');
  const [actualizacion, setActualizacion] = useState(0);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [errorCarga, setErrorCarga] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const [pendiente, setPendiente] = useState(null);

  const bloqueo = useRef(false);

  // CARGAR PEDIDOS Y DEVOLUCIONES REALES

  useEffect(() => {

    let activo = true;

    Promise.all([
      apiOrders(),
      apiReturns()
    ])

      .then(([datosPedidos, datosDevoluciones]) => {

        if (!activo) return;

        setPedidos(datosPedidos);
        setDevoluciones(datosDevoluciones);
        setErrorCarga('');

      })

      .catch(error => {

        if (!activo) return;

        setErrorCarga(
          error.message ||
          'No fue posible cargar las devoluciones.'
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

  // ADVERTIR SI HAY UNA SOLICITUD PENDIENTE

  useEffect(() => {

    if (!pendiente) return;

    const advertir = evento => {

      evento.preventDefault();

      evento.returnValue = '';

    };

    window.addEventListener(
      'beforeunload',
      advertir
    );

    return () => {

      window.removeEventListener(
        'beforeunload',
        advertir
      );

    };

  }, [pendiente]);

  // ACTUALIZAR INFORMACION

  const actualizar = () => {

    setCargando(true);
    setErrorCarga('');

    setActualizacion(valor => valor + 1);

  };

  // PEDIDOS ENTREGADOS

  const pedidosEntregados = useMemo(() =>

    pedidos.filter(
      pedido => pedido.estado === 'Entregado'
    ),

    [pedidos]

  );

  const pedidoSeleccionado = pedidosEntregados.find(
    pedido => pedido.id === pedidoId
  );

  // CALCULAR PRODUCTOS DISPONIBLES PARA DEVOLVER

  const productos = useMemo(() => {

    if (!pedidoSeleccionado) return [];

    const comprados = new Map();
    const devueltos = new Map();

    for (
      const articulo of pedidoSeleccionado.articulos ?? []
    ) {

      const codigo =
        normalizarCodigo(articulo.codigo);

      const anterior = comprados.get(codigo);

      const cantidad = Number(articulo.cantidad);
      const precio = Number(articulo.precio);

      if (anterior) {

        anterior.comprados += cantidad;

        if (anterior.precio !== precio) {

          anterior.ambiguo = true;

        }

      } else {

        comprados.set(codigo, {
          codigo,
          nombre: articulo.nombre,
          comprados: cantidad,
          precio,
          ambiguo: false
        });

      }

    }

    for (const devolucion of devoluciones) {

      if (devolucion.pedidoId !== pedidoId) {
        continue;
      }

      for (const articulo of devolucion.articulos ?? []) {

        const codigo =
          normalizarCodigo(articulo.codigo);

        devueltos.set(
          codigo,
          (devueltos.get(codigo) ?? 0) +
          Number(articulo.cantidadDevuelta)
        );

      }

    }

    return Array.from(comprados.values()).map(
      producto => {

        const cantidadDevuelta =
          devueltos.get(producto.codigo) ?? 0;

        return {
          ...producto,
          devueltos: cantidadDevuelta,
          disponible: Math.max(
            0,
            producto.comprados - cantidadDevuelta
          )
        };

      }
    );

  }, [
    pedidoSeleccionado,
    pedidoId,
    devoluciones
  ]);

  // CAMBIAR PEDIDO

  const cambiarPedido = evento => {

    setPedidoId(evento.target.value);
    setSeleccion({});
    setMotivo('');
    setError('');
    setMensaje('');

  };

  // ACTUALIZAR PRODUCTO SELECCIONADO

  const cambiarProducto = (
    codigo,
    campo,
    valor
  ) => {

    setSeleccion(anterior => ({
      ...anterior,
      [codigo]: {
        cantidad: '',
        reponerStock: true,
        ...anterior[codigo],
        [campo]: valor
      }
    }));

    setError('');
    setMensaje('');

  };

  // CALCULAR MONTO ESTIMADO

  const montoEstimado = productos.reduce(
    (total, producto) => {

      const cantidad = Number(
        seleccion[producto.codigo]?.cantidad || 0
      );

      return total +
        cantidad * producto.precio;

    },
    0
  );

  // REGISTRAR O REINTENTAR LA DEVOLUCION

  const enviarSolicitud = async operacion => {

    if (bloqueo.current) return;

    bloqueo.current = true;

    setGuardando(true);
    setError('');
    setMensaje('');
    setPendiente(operacion);

    try {

      const respuesta = await apiCreateReturn(
        operacion.solicitud,
        operacion.clave
      );

      setMensaje(
        `Devolución ${respuesta.id} registrada correctamente. ` +
        `Monto registrado: ${moneda(respuesta.montoDevolucion)}.`
      );

      setPendiente(null);
      setSeleccion({});
      setMotivo('');

      actualizar();

    } catch (error) {

      setError(
        (error.message ||
          'No fue posible confirmar la devolución.') +
        ' Si reintentas, se utilizará la misma clave para evitar duplicados.'
      );

    } finally {

      bloqueo.current = false;

      setGuardando(false);

    }

  };

  // VALIDAR FORMULARIO

  const registrar = async evento => {

    evento.preventDefault();

    if (
      bloqueo.current ||
      pendiente ||
      cargando ||
      errorCarga
    ) {
      return;
    }

    setError('');
    setMensaje('');

    if (!pedidoSeleccionado) {

      setError('Debes seleccionar un pedido entregado.');

      return;

    }

    const motivoValidado = motivo.trim();

    if (
      motivoValidado.length < 5 ||
      motivoValidado.length > 500
    ) {

      setError(
        'El motivo debe contener entre 5 y 500 caracteres.'
      );

      return;

    }

    const articulos = [];

    for (const producto of productos) {

      const datos =
        seleccion[producto.codigo];

      const cantidad =
        Number(datos?.cantidad || 0);

      if (cantidad === 0) continue;

      if (
        producto.ambiguo ||
        !Number.isInteger(cantidad) ||
        cantidad < 1 ||
        cantidad > producto.disponible
      ) {

        setError(
          `Cantidad inválida para ${producto.nombre}.`
        );

        return;

      }

      articulos.push({

        codigo: producto.codigo,

        cantidad,

        reponerStock:
          datos?.reponerStock ?? true

      });

    }

    if (
      articulos.length === 0 ||
      articulos.length > 100
    ) {

      setError(
        'Debes seleccionar entre 1 y 100 productos.'
      );

      return;

    }

    try {

      const clave = generarClaveDevolucion();

      await enviarSolicitud({

        clave,

        solicitud: {
          pedidoId,
          motivo: motivoValidado,
          articulos
        }

      });

    } catch (error) {

      setError(
        error.message ||
        'No fue posible preparar la devolución.'
      );

    }

  };

  // DESCARTAR INTENTO PENDIENTE

  const descartarPendiente = () => {

    const confirmado = window.confirm(
      'La devolución podría haberse registrado. ' +
      'Antes de crear otra, verifica el historial. ' +
      '¿Deseas descartar este intento?'
    );

    if (!confirmado) return;

    setPendiente(null);
    setSeleccion({});
    setMotivo('');
    setError('');
    setMensaje('');

    actualizar();

  };

  // FILTRAR HISTORIAL

  const historial = useMemo(() => {

    const texto =
      busqueda.trim().toLowerCase();

    return devoluciones.filter(devolucion =>

      [
        devolucion.id,
        devolucion.pedidoId,
        devolucion.cliente,
        devolucion.motivo,
        devolucion.tipoDevolucion
      ]

        .some(valor =>

          String(valor ?? '')
            .toLowerCase()
            .includes(texto)

        )

    );

  }, [devoluciones, busqueda]);

  // INDICADORES

  const montoTotal = devoluciones.reduce(
    (total, devolucion) =>
      total + Number(
        devolucion.montoDevolucion ?? 0
      ),
    0
  );

  const unidadesDevueltas = devoluciones.reduce(
    (total, devolucion) =>
      total + Number(
        devolucion.totalUnidades ?? 0
      ),
    0
  );

  const unidadesRepuestas = devoluciones.reduce(
    (total, devolucion) =>
      total + Number(
        devolucion.unidadesRepuestas ?? 0
      ),
    0
  );

  const formularioBloqueado =
    cargando ||
    guardando ||
    Boolean(pendiente) ||
    Boolean(errorCarga);

  return (

    <section className="container py-5">

      {!pendiente && !guardando && (

        <Link
          to="/admin"
          className="btn btn-outline-madera mb-3"
        >
          Volver al panel
        </Link>

      )}

      <p className="eyebrow mb-1">
        Administración
      </p>

      <h1 className="orders-title mb-2">
        Devoluciones de productos
      </h1>

      <p className="text-muted mb-4">
        Registra devoluciones parciales o totales,
        consulta el historial y administra la
        reposición de inventario.
      </p>

      {cargando && (

        <div className="alert alert-info" role="status">
          Cargando pedidos y devoluciones...
        </div>

      )}

      {errorCarga && (

        <div className="alert alert-danger" role="alert">
          {errorCarga}
        </div>

      )}

      {error && (

        <div className="alert alert-danger" role="alert">
          {error}
        </div>

      )}

      {mensaje && (

        <div className="alert alert-success" role="status">
          {mensaje}
        </div>

      )}

      {/* INDICADORES */}

      {!cargando && !errorCarga && (

        <div className="row g-3 mb-4">

          {[
            {
              titulo: 'Devoluciones registradas',
              valor: devoluciones.length
            },
            {
              titulo: 'Monto registrado',
              valor: moneda(montoTotal)
            },
            {
              titulo: 'Unidades devueltas',
              valor: unidadesDevueltas
            },
            {
              titulo: 'Unidades repuestas',
              valor: unidadesRepuestas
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

      )}

      {/* FORMULARIO DE DEVOLUCION */}

      <article className="card shadow-sm mb-4">

        <div className="card-body">

          <h2 className="h5 mb-3">
            Registrar nueva devolución
          </h2>

          <form onSubmit={registrar}>

            <fieldset disabled={formularioBloqueado}>

              <div className="mb-3">

                <label
                  htmlFor="devolucion-pedido"
                  className="form-label"
                >
                  Pedido entregado
                </label>

                <select
                  id="devolucion-pedido"
                  className="form-select"
                  value={pedidoId}
                  onChange={cambiarPedido}
                  required
                >

                  <option value="">
                    Selecciona un pedido
                  </option>

                  {pedidosEntregados.map(pedido => (

                    <option
                      key={pedido.id}
                      value={pedido.id}
                    >
                      {pedido.id} - {pedido.cliente}
                      {' - '}
                      {moneda(pedido.total)}
                    </option>

                  ))}

                </select>

                {!cargando &&
                  !errorCarga &&
                  pedidosEntregados.length === 0 && (

                  <small className="text-muted">
                    No existen pedidos entregados.
                  </small>

                )}

              </div>

              {pedidoSeleccionado && (

                <>

                  <div className="alert alert-light border">

                    <strong>
                      {pedidoSeleccionado.cliente}
                    </strong>

                    <p className="mb-0">
                      Pedido: {pedidoSeleccionado.id}
                      {' · Total original: '}
                      {moneda(pedidoSeleccionado.total)}
                    </p>

                  </div>

                  <h3 className="h6">
                    Productos del pedido
                  </h3>

                  <div className="table-responsive mb-3">

                    <table className="table table-hover align-middle">

                      <thead>
                        <tr>
                          <th>Producto</th>
                          <th>Comprados</th>
                          <th>Devueltos</th>
                          <th>Disponible</th>
                          <th>Cantidad</th>
                          <th>Reponer stock</th>
                          <th>Precio</th>
                        </tr>
                      </thead>

                      <tbody>

                        {productos.map((producto, indice) => (

                          <tr key={producto.codigo}>

                            <td>

                              <strong>
                                {producto.nombre}
                              </strong>

                              <div className="small text-muted">
                                {producto.codigo}
                              </div>

                              {producto.ambiguo && (
                                <small className="text-danger">
                                  Precios históricos diferentes.
                                </small>
                              )}

                            </td>

                            <td>{producto.comprados}</td>

                            <td>{producto.devueltos}</td>

                            <td>{producto.disponible}</td>

                            <td>

                              <input

                                id={`cantidad-${indice}`}

                                aria-label={
                                  `Cantidad de ${producto.nombre}`
                                }

                                type="number"

                                className="form-control"

                                min="0"

                                max={producto.disponible}

                                step="1"

                                style={{ minWidth: '85px' }}

                                value={
                                  seleccion[producto.codigo]?.cantidad ??
                                  ''
                                }

                                onChange={evento =>
                                  cambiarProducto(
                                    producto.codigo,
                                    'cantidad',
                                    evento.target.value
                                  )
                                }

                                disabled={
                                  producto.disponible === 0 ||
                                  producto.ambiguo
                                }

                              />

                            </td>

                            <td>

                              <input

                                type="checkbox"

                                className="form-check-input"

                                aria-label={
                                  `Reponer stock de ${producto.nombre}`
                                }

                                checked={
                                  seleccion[producto.codigo]?.reponerStock ??
                                  true
                                }

                                onChange={evento =>
                                  cambiarProducto(
                                    producto.codigo,
                                    'reponerStock',
                                    evento.target.checked
                                  )
                                }

                                disabled={
                                  producto.disponible === 0 ||
                                  producto.ambiguo
                                }

                              />

                            </td>

                            <td>
                              {moneda(producto.precio)}
                            </td>

                          </tr>

                        ))}

                      </tbody>

                    </table>

                  </div>

                  <div className="mb-3">

                    <label
                      htmlFor="devolucion-motivo"
                      className="form-label"
                    >
                      Motivo de la devolución
                    </label>

                    <textarea

                      id="devolucion-motivo"

                      className="form-control"

                      rows={3}

                      minLength={5}

                      maxLength={500}

                      value={motivo}

                      onChange={evento =>
                        setMotivo(evento.target.value)
                      }

                      required

                      placeholder="Describe el motivo de la devolución"

                    />

                    <small className="text-muted">
                      {motivo.length}/500 caracteres
                    </small>

                  </div>

                  <div className="border rounded p-3 mb-3">

                    <p className="text-muted mb-1">
                      Monto estimado de la devolución
                    </p>

                    <strong className="fs-3">
                      {moneda(montoEstimado)}
                    </strong>

                    <p className="small text-muted mb-0 mt-2">
                      El monto definitivo será calculado
                      por el backend.
                    </p>

                  </div>

                  <button

                    type="submit"

                    className="btn btn-madera"

                    disabled={
                      !productos.some(producto =>
                        producto.disponible > 0 &&
                        !producto.ambiguo
                      )
                    }

                  >

                    Registrar devolución

                  </button>

                </>

              )}

            </fieldset>

          </form>

          {guardando && (

            <p className="mt-3" role="status">

              Procesando devolución...

            </p>

          )}

          {pendiente && !guardando && (

            <div className="border rounded p-3 mt-3">

              <strong>
                Solicitud pendiente de confirmación
              </strong>

              <p className="small mt-2">

                Puedes reintentar la misma operación
                sin generar una nueva clave.

              </p>

              <div className="d-flex flex-wrap gap-2">

                <button

                  type="button"

                  className="btn btn-madera"

                  onClick={() =>
                    enviarSolicitud(pendiente)
                  }

                >

                  Reintentar devolución

                </button>

                <button

                  type="button"

                  className="btn btn-outline-secondary"

                  onClick={descartarPendiente}

                >

                  Descartar intento

                </button>

              </div>

            </div>

          )}

          <p className="small text-muted mt-3 mb-0">

            Desmarca la reposición de stock cuando
            el producto no esté en condiciones
            de volver al inventario.

          </p>

        </div>

      </article>

      {/* HISTORIAL */}

      <article className="card shadow-sm mb-4">

        <div className="card-body">

          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">

            <h2 className="h5 mb-0">
              Historial de devoluciones
            </h2>

            <button

              type="button"

              className="btn btn-outline-madera"

              onClick={actualizar}

              disabled={cargando || guardando}

            >

              Actualizar historial

            </button>

          </div>

          <input

            type="search"

            className="form-control mb-3"

            aria-label="Buscar devoluciones"

            placeholder="Buscar por devolución, pedido o cliente"

            value={busqueda}

            onChange={evento =>
              setBusqueda(evento.target.value)
            }

          />

          {!cargando && !errorCarga && (

            <div className="table-responsive">

              <table className="table table-hover align-middle">

                <thead>

                  <tr>
                    <th>Devolución</th>
                    <th>Pedido</th>
                    <th>Cliente</th>
                    <th>Tipo</th>
                    <th>Unidades</th>
                    <th>Stock repuesto</th>
                    <th>Monto</th>
                    <th>Fecha</th>
                    <th>Detalle</th>
                  </tr>

                </thead>

                <tbody>

                  {historial.map(devolucion => (

                    <tr key={devolucion.id}>

                      <td>
                        <strong>{devolucion.id}</strong>
                      </td>

                      <td>{devolucion.pedidoId}</td>

                      <td>{devolucion.cliente}</td>

                      <td>

                        <span className="badge bg-secondary">

                          {devolucion.tipoDevolucion}

                        </span>

                      </td>

                      <td>{devolucion.totalUnidades}</td>

                      <td>{devolucion.unidadesRepuestas}</td>

                      <td>
                        {moneda(devolucion.montoDevolucion)}
                      </td>

                      <td>
                        {formatoFecha(devolucion.fechaRegistro)}
                      </td>

                      <td>

                        <details>

                          <summary>
                            Ver detalle
                          </summary>

                          <div className="mt-2 small">

                            <p>

                              <strong>Motivo: </strong>

                              {devolucion.motivo}

                            </p>

                            <p>

                              <strong>Estado: </strong>

                              {devolucion.estado}

                            </p>

                            <p>

                              <strong>Registrado por: </strong>

                              {devolucion.registradoPor}

                            </p>

                            {(devolucion.articulos ?? []).map(
                              articulo => (

                                <div

                                  key={articulo.codigo}

                                  className="border-top py-2"

                                >

                                  <strong>

                                    {articulo.nombre}

                                  </strong>

                                  <div>
                                    Código: {articulo.codigo}
                                  </div>

                                  <div>
                                    Cantidad: {articulo.cantidadDevuelta}
                                  </div>

                                  <div>
                                    Subtotal: {moneda(articulo.subtotal)}
                                  </div>

                                  <div>
                                    Stock repuesto:
                                    {' '}
                                    {articulo.stockRepuesto
                                      ? 'Sí'
                                      : 'No'}
                                  </div>

                                </div>

                              )
                            )}

                          </div>

                        </details>

                      </td>

                    </tr>

                  ))}

                  {historial.length === 0 && (
              
                    <tr>
                      
                      <td
                        
                        colSpan={9}
                        className="text-center text-muted py-4"
                        
                      >
                        
                        No se encontraron devoluciones.
                        
                      </td>
                      
                    </tr>
              
                  )}
                  
                </tbody>
                
              </table>
              
            </div>
      
          )}
          
        </div>
        
      </article>
      
      <p className="small text-muted">
        Los montos corresponden a devoluciones
        registradas en el sistema.
        No representan transferencias ni reembolsos
        bancarios ejecutados.
      </p>
      
    </section>
  );
}
