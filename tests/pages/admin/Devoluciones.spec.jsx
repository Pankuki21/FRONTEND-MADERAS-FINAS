import React from 'react';

import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi
} from 'vitest';

import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';

import Devoluciones from '../../../src/pages/admin/Devoluciones';

describe('Devoluciones - Maderas Finas', () => {

  let fetchMock;
  let historial;
  let pedidos;
  let errorRegistro;

  const pedidoEntregado = {

    id: 'PED-1',

    cliente: 'Cliente Integracion',

    estado: 'Entregado',

    total: 500000,

    articulos: [
      {
        codigo: 'PR001',
        nombre: 'Mesa de comedor',
        cantidad: 2,
        precio: 250000
      }
    ]

  };

  const pedidoPendiente = {

    ...pedidoEntregado,

    id: 'PED-2',

    estado: 'Pendiente'

  };

  const devolucion = {

    id: 'DEV-1',

    pedidoId: 'PED-1',

    cliente: 'Cliente Integracion',

    motivo: 'Producto defectuoso',

    estado: 'Procesada',

    tipoDevolucion: 'Parcial',

    totalUnidades: 1,

    unidadesRepuestas: 1,

    montoDevolucion: 250000,

    moneda: 'CLP',

    registradoPor: 'admin@integration.test',

    fechaRegistro: '2026-12-04T12:00:00Z',

    articulos: [
      {
        codigo: 'PR001',
        nombre: 'Mesa de comedor',
        cantidadComprada: 2,
        cantidadDevuelta: 1,
        precioUnitario: 250000,
        subtotal: 250000,
        stockRepuesto: true
      }
    ]

  };

  const respuesta = (datos, status = 200) =>

    new Response(
      JSON.stringify(datos),
      {
        status,
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

  const moneda = valor =>

    Number(valor).toLocaleString('es-CL', {

      style: 'currency',

      currency: 'CLP',

      maximumFractionDigits: 0

    });

  beforeEach(() => {

    historial = [];

    pedidos = [
      pedidoEntregado,
      pedidoPendiente
    ];

    errorRegistro = false;

    fetchMock = vi.spyOn(globalThis, 'fetch')

      .mockImplementation(async (url, opciones = {}) => {

        const ruta = String(url);

        const metodo = opciones.method || 'GET';

        if (
          ruta.endsWith('/api/v1/r5d1/orders') &&
          metodo === 'GET'
        ) {

          return respuesta(pedidos);

        }

        if (
          ruta.endsWith('/api/v1/t8p2/returns') &&
          metodo === 'GET'
        ) {

          return respuesta(historial);

        }

        if (
          ruta.endsWith('/api/v1/t8p2/returns') &&
          metodo === 'POST'
        ) {

          if (errorRegistro) {

            return respuesta(
              {
                message: 'Servicio no disponible'
              },
              503
            );

          }

          const solicitud =
            JSON.parse(opciones.body);

          const articulo = solicitud.articulos[0];

          const resultado = {

            ...devolucion,

            motivo: solicitud.motivo,

            totalUnidades: articulo.cantidad,

            unidadesRepuestas:
              articulo.reponerStock
                ? articulo.cantidad
                : 0,

            montoDevolucion:
              articulo.cantidad * 250000,

            tipoDevolucion:
              articulo.cantidad === 2
                ? 'Total'
                : 'Parcial',

            articulos: [

              {

                ...devolucion.articulos[0],

                cantidadDevuelta: articulo.cantidad,

                subtotal:
                  articulo.cantidad * 250000,

                stockRepuesto: articulo.reponerStock

              }

            ]

          };

          historial = [resultado];

          return respuesta(resultado, 201);

        }

        return respuesta(
          { message: 'Ruta no encontrada' },
          404
        );

      });

  });

  afterEach(() => {

    cleanup();

    vi.restoreAllMocks();

  });

  const renderizar = () => {

    render(

      <MemoryRouter>

        <Devoluciones />

      </MemoryRouter>

    );

  };

  const montar = async () => {

    renderizar();

    await screen.findByText(
      'Devoluciones registradas',
      { exact: true }
    );

  };

  const seleccionarPedido = () => {

    fireEvent.change(

      screen.getByLabelText('Pedido entregado'),

      {
        target: {
          value: 'PED-1'
        }
      }

    );

  };

  const cantidad = () =>

    screen.getByLabelText(
      'Cantidad de Mesa de comedor'
    );

  const motivo = () =>

    screen.getByLabelText(
      'Motivo de la devolución'
    );

  const prepararFormulario = (
    unidades = '1',
    descripcion = 'Producto defectuoso'
  ) => {

    seleccionarPedido();

    fireEvent.change(cantidad(), {

      target: {
        value: unidades
      }

    });

    fireEvent.change(motivo(), {

      target: {
        value: descripcion
      }

    });

  };

  const registrar = () => {

    fireEvent.submit(

      screen.getByRole('button', {
        name: 'Registrar devolución'
      }).closest('form')

    );

  };

  const registrosPost = () =>

    fetchMock.mock.calls.filter(

      ([url, opciones]) =>

        String(url).endsWith('/api/v1/t8p2/returns') &&

        opciones?.method === 'POST'

    );

  const indicador = titulo =>

    screen.getByText(titulo, {
      exact: true
    }).closest('article')
      .querySelector('strong')
      .textContent;

  // PRUEBA 01: CARGA INICIAL

  it('debe mostrar el estado de carga', async () => {

    renderizar();

    expect(

      screen.getByRole('status').textContent

    ).toContain(
      'Cargando pedidos y devoluciones'
    );

    await screen.findByText(
      'Devoluciones registradas',
      { exact: true }
    );

  });

  // PRUEBA 02: CONSULTAS API

  it('debe consultar pedidos y devoluciones', async () => {

    await montar();

    const rutas = fetchMock.mock.calls.map(
      ([url]) => String(url)
    );

    expect(

      rutas.some(
        ruta => ruta.endsWith('/api/v1/r5d1/orders')
      )

    ).toBe(true);

    expect(

      rutas.some(
        ruta => ruta.endsWith('/api/v1/t8p2/returns')
      )

    ).toBe(true);

    expect(fetchMock).toHaveBeenCalledTimes(2);

  });

  // PRUEBA 03: CREDENCIALES

  it('debe incluir las credenciales de sesion', async () => {

    await montar();

    fetchMock.mock.calls.forEach(
      ([, opciones]) => {

        expect(opciones.credentials).toBe('include');

      }
    );

  });

  // PRUEBA 04: NAVEGACION

  it('debe permitir volver al panel', async () => {

    await montar();

    expect(

      screen.getByRole('link', {
        name: 'Volver al panel'
      }).getAttribute('href')

    ).toBe('/admin');

  });

  // PRUEBA 05: PEDIDOS ENTREGADOS

  it('debe mostrar solo pedidos entregados', async () => {

    await montar();

    const opciones = Array.from(

      screen.getByLabelText(
        'Pedido entregado'
      ).options

    ).map(opcion => opcion.value);

    expect(opciones).toContain('PED-1');

    expect(opciones).not.toContain('PED-2');

  });

  // PRUEBA 06: MOSTRAR PRODUCTOS

  it('debe mostrar los productos del pedido', async () => {

    await montar();

    seleccionarPedido();

    expect(

      screen.getByText(
        'Productos del pedido'
      )

    ).toBeTruthy();

    expect(

      cantidad().getAttribute('max')

    ).toBe('2');

  });

  // PRUEBA 07: HISTORIAL VACIO

  it('debe mostrar un historial vacio', async () => {

    await montar();

    expect(

      screen.getByText(
        'No se encontraron devoluciones.'
      )

    ).toBeTruthy();

    expect(
      indicador('Devoluciones registradas')
    ).toBe('0');

  });

  // PRUEBA 08: INDICADORES

  it('debe mostrar los indicadores del historial', async () => {

    historial = [devolucion];

    await montar();

    expect(
      indicador('Devoluciones registradas')
    ).toBe('1');

    expect(
      indicador('Monto registrado')
    ).toBe(moneda(250000));

    expect(
      indicador('Unidades devueltas')
    ).toBe('1');

    expect(
      indicador('Unidades repuestas')
    ).toBe('1');

  });

  // PRUEBA 09: HISTORIAL EXISTENTE

  it('debe mostrar las devoluciones registradas', async () => {

    historial = [devolucion];

    await montar();

    expect(
      screen.getByText('DEV-1', { exact: true })
    ).toBeTruthy();

    expect(
      screen.getByText('Parcial', { exact: true })
    ).toBeTruthy();

  });

  // PRUEBA 10: BUSCADOR

  it('debe filtrar el historial', async () => {

    historial = [devolucion];

    await montar();

    fireEvent.change(

      screen.getByLabelText(
        'Buscar devoluciones'
      ),

      {
        target: {
          value: 'DEV-999'
        }
      }

    );

    expect(

      screen.queryByText(
        'DEV-1',
        { exact: true }
      )

    ).toBeNull();

    expect(

      screen.getByText(
        'No se encontraron devoluciones.'
      )

    ).toBeTruthy();

  });

  // PRUEBA 11: CANTIDAD DISPONIBLE

  it('debe descontar las devoluciones anteriores', async () => {

    historial = [devolucion];

    await montar();

    seleccionarPedido();

    expect(

      cantidad().getAttribute('max')

    ).toBe('1');

  });

  // PRUEBA 12: PEDIDO COMPLETAMENTE DEVUELTO

  it('debe bloquear productos sin unidades disponibles', async () => {

    historial = [

      {

        ...devolucion,

        totalUnidades: 2,

        articulos: [

          {

            ...devolucion.articulos[0],

            cantidadDevuelta: 2

          }

        ]

      }

    ];

    await montar();

    seleccionarPedido();

    expect(cantidad().disabled).toBe(true);

    expect(

      screen.getByRole('button', {
        name: 'Registrar devolución'
      }).disabled

    ).toBe(true);

  });

  // PRUEBA 13: MONTO ESTIMADO

  it('debe calcular el monto estimado', async () => {

    await montar();

    prepararFormulario('2');

    const contenedor = screen.getByText(

      'Monto estimado de la devolución'

    ).parentElement;

    expect(

      contenedor.querySelector('strong').textContent

    ).toBe(moneda(500000));

  });

  // PRUEBA 14: MOTIVO INVALIDO

  it('debe rechazar motivos demasiado cortos', async () => {

    await montar();

    prepararFormulario('1', 'Mal');

    registrar();

    expect(

      screen.getByRole('alert').textContent

    ).toContain(
      'entre 5 y 500 caracteres'
    );

    expect(registrosPost().length).toBe(0);

  });

  // PRUEBA 15: CANTIDAD INVALIDA

  it('debe rechazar cantidades superiores a las disponibles', async () => {

    await montar();

    prepararFormulario('3');

    registrar();

    expect(

      screen.getByRole('alert').textContent

    ).toContain('Cantidad inválida');

    expect(registrosPost().length).toBe(0);

  });

  // PRUEBA 16: SIN PRODUCTOS

  it('debe exigir al menos un producto', async () => {

    await montar();

    prepararFormulario('0');

    registrar();

    expect(

      screen.getByRole('alert').textContent

    ).toContain(
      'Debes seleccionar entre 1 y 100 productos'
    );

    expect(registrosPost().length).toBe(0);

  });

  // PRUEBA 17: REGISTRO EXITOSO

  it('debe registrar una devolucion parcial', async () => {

    await montar();

    prepararFormulario();

    registrar();

    await screen.findByText(
      /Devolución DEV-1 registrada correctamente/
    );

    const registros = registrosPost();

    expect(registros.length).toBe(1);

    const [, opciones] = registros[0];

    expect(JSON.parse(opciones.body)).toEqual({

      pedidoId: 'PED-1',

      motivo: 'Producto defectuoso',

      articulos: [

        {

          codigo: 'PR001',

          cantidad: 1,

          reponerStock: true

        }

      ]

    });

    expect(

      opciones.headers.get('Idempotency-Key')

    ).toMatch(/^[A-Za-z0-9._:-]{1,64}$/);

    await screen.findByText(
      'DEV-1',
      { exact: true }
    );

  });

  // PRUEBA 18: DEVOLUCION SIN REPONER STOCK

  it('debe permitir devolver sin reponer inventario', async () => {

    await montar();

    prepararFormulario();

    fireEvent.click(

      screen.getByLabelText(
        'Reponer stock de Mesa de comedor'
      )

    );

    registrar();

    await screen.findByText(
      /Devolución DEV-1 registrada correctamente/
    );

    const [, opciones] = registrosPost()[0];

    const solicitud = JSON.parse(opciones.body);

    expect(

      solicitud.articulos[0].reponerStock

    ).toBe(false);

    await screen.findByText(
      'DEV-1',
      { exact: true }
    );

  });

  // PRUEBA 19: REINTENTO IDEMPOTENTE

  it('debe reutilizar la clave al reintentar', async () => {

    errorRegistro = true;

    await montar();

    prepararFormulario();

    registrar();

    await screen.findByText(
      'Solicitud pendiente de confirmación'
    );

    const [, primerIntento] = registrosPost()[0];

    const claveOriginal = primerIntento.headers.get(
      'Idempotency-Key'
    );

    errorRegistro = false;

    fireEvent.click(

      screen.getByRole('button', {
        name: 'Reintentar devolución'
      })

    );

    await screen.findByText(
      /Devolución DEV-1 registrada correctamente/
    );

    expect(registrosPost().length).toBe(2);

    const [, segundoIntento] = registrosPost()[1];

    expect(

      segundoIntento.headers.get('Idempotency-Key')

    ).toBe(claveOriginal);

    expect(segundoIntento.body).toBe(
      primerIntento.body
    );

    await screen.findByText(
      'DEV-1',
      { exact: true }
    );

  });

  // PRUEBA 20: ERROR Y RECUPERACION

  it('debe recuperar el historial despues de un error', async () => {

    fetchMock.mockRejectedValueOnce(

      new Error('Error de conexion')

    );

    renderizar();

    expect(

      (await screen.findByRole('alert')).textContent

    ).toContain('Error de conexion');

    await waitFor(() => {

      expect(

        screen.getByRole('button', {
          name: 'Actualizar historial'
        }).disabled

      ).toBe(false);

    });

    fireEvent.click(

      screen.getByRole('button', {
        name: 'Actualizar historial'
      })

    );

    await screen.findByText(

      'Devoluciones registradas',

      { exact: true }

    );

    expect(

      screen.queryByRole('alert')

    ).toBeNull();

  });

});
