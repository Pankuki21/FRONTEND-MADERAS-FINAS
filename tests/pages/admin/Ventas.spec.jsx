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
  within,
  waitFor,
  cleanup
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';

import Ventas from '../../../src/pages/admin/Ventas';

describe('Reportes de ventas - Maderas Finas', () => {

  let fetchMock;

  const reporte = {

    desde: '2026-12-01',
    hasta: '2026-12-05',

    fechaGeneracion: '2026-12-05T12:00:00Z',

    moneda: 'CLP',

    totalPedidos: 4,

    pedidosPendientes: 1,
    pedidosEnPreparacion: 0,
    pedidosDespachados: 1,
    pedidosEntregados: 1,
    pedidosAnulados: 1,

    unidadesVendidas: 6,

    montoTotalPedidos: 450000,
    montoEntregado: 200000,
    montoAnulado: 80000,
    ticketPromedio: 150000,

    ventasPorDia: [

      {
        fecha: '2026-12-01',
        cantidadPedidos: 1,
        unidadesVendidas: 2,
        montoTotal: 200000
      },

      {
        fecha: '2026-12-02',
        cantidadPedidos: 1,
        unidadesVendidas: 3,
        montoTotal: 150000
      },

      {
        fecha: '2026-12-03',
        cantidadPedidos: 0,
        unidadesVendidas: 0,
        montoTotal: 0
      },

      {
        fecha: '2026-12-04',
        cantidadPedidos: 1,
        unidadesVendidas: 1,
        montoTotal: 100000
      },

      {
        fecha: '2026-12-05',
        cantidadPedidos: 0,
        unidadesVendidas: 0,
        montoTotal: 0
      }

    ],

    productosMasVendidos: [

      {
        codigo: 'PR001',
        nombre: 'Mesa de comedor',
        cantidadVendida: 3,
        montoTotal: 300000
      },

      {
        codigo: 'PR002',
        nombre: 'Silla de madera',
        cantidadVendida: 3,
        montoTotal: 150000
      }

    ],

    pedidosPorEstado: [

      {
        estado: 'Pendiente',
        cantidad: 1,
        montoTotal: 150000
      },

      {
        estado: 'En preparación',
        cantidad: 0,
        montoTotal: 0
      },

      {
        estado: 'Despachado',
        cantidad: 1,
        montoTotal: 100000
      },

      {
        estado: 'Entregado',
        cantidad: 1,
        montoTotal: 200000
      },

      {
        estado: 'Anulado',
        cantidad: 1,
        montoTotal: 80000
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

    fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockImplementation(async () =>
        respuesta(reporte)
      );

  });

  afterEach(() => {

    cleanup();

    vi.restoreAllMocks();

  });

  const renderizar = () => {

    render(

      <MemoryRouter>

        <Ventas />

      </MemoryRouter>

    );

  };

  const montar = async () => {

    renderizar();

    await screen.findByRole('heading', {
      name: 'Productos más vendidos'
    });

  };

  const consultar = () => {

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Consultar'
      })
    );

  };

  const cambiarFechas = (desde, hasta) => {

    fireEvent.change(
      screen.getByLabelText('Desde'),
      {
        target: { value: desde }
      }
    );

    fireEvent.change(
      screen.getByLabelText('Hasta'),
      {
        target: { value: hasta }
      }
    );

  };

  const indicador = titulo =>

    screen.getByText(titulo, {
      exact: true
    }).closest('article');

  // PRUEBA 1: Estado de carga

  it('debe mostrar un estado de carga', async () => {

    let resolver;

    fetchMock.mockImplementationOnce(
      () => new Promise(resolve => {
        resolver = resolve;
      })
    );

    renderizar();

    expect(
      screen.getByRole('status').textContent
    ).toContain('Cargando reporte de ventas');

    expect(
      screen.getByRole('button', {
        name: 'Consultar'
      }).disabled
    ).toBe(true);

    resolver(respuesta(reporte));

    await screen.findByRole('heading', {
      name: 'Productos más vendidos'
    });

  });

  // PRUEBA 2: Consulta inicial

  it('debe consultar el reporte del periodo actual', async () => {

    await montar();

    const desde =
      screen.getByLabelText('Desde').value;

    const hasta =
      screen.getByLabelText('Hasta').value;

    expect(desde).toBe(
      `${hasta.slice(0, 7)}-01`
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url] = fetchMock.mock.calls[0];

    expect(String(url)).toContain(
      `/api/v1/z3h7/reports/sales?desde=${desde}&hasta=${hasta}`
    );

  });

  // PRUEBA 3: Metodo HTTP y cookies

  it('debe consultar mediante GET incluyendo credenciales', async () => {

    await montar();

    const [, opciones] = fetchMock.mock.calls[0];

    expect(
      opciones.method || 'GET'
    ).toBe('GET');

    expect(
      opciones.credentials
    ).toBe('include');

  });

  // PRUEBA 4: Navegacion administrativa

  it('debe permitir volver al panel administrativo', async () => {

    await montar();

    expect(
      screen.getByRole('link', {
        name: 'Volver al panel'
      }).getAttribute('href')
    ).toBe('/admin');

  });

  // PRUEBA 5: Indicadores comerciales

  it('debe mostrar los indicadores del reporte', async () => {

    await montar();

    const indicadores = [

      [
        'Monto de pedidos no anulados',
        moneda(450000)
      ],

      [
        'Pedidos registrados',
        '4'
      ],

      [
        'Unidades de pedidos no anulados',
        '6'
      ],

      [
        'Ticket promedio',
        moneda(150000)
      ],

      [
        'Monto entregado',
        moneda(200000)
      ],

      [
        'Monto anulado',
        moneda(80000)
      ],

      [
        'Pedidos entregados',
        '1'
      ],

      [
        'Pedidos anulados',
        '1'
      ]

    ];

    indicadores.forEach(([titulo, valor]) => {

      expect(
        indicador(titulo).querySelector('strong')
          .textContent
      ).toBe(valor);

    });

  });

  // PRUEBA 6: Evolucion diaria

  it('debe mostrar la evolucion diaria', async () => {

    await montar();

    const barras =
      screen.getAllByRole('progressbar');

    expect(barras.length).toBe(5);

    expect(

      screen.getByRole('progressbar', {

        name: 'Monto del 2026-12-01'

      }).getAttribute('aria-valuenow')

    ).toBe('200000');

    expect(

      screen.getByRole('progressbar', {

        name: 'Monto del 2026-12-03'

      }).getAttribute('aria-valuenow')

    ).toBe('0');

  });

  // PRUEBA 7: Ranking de productos

  it('debe mostrar los productos mas vendidos', async () => {

    await montar();

    const tabla =
      screen.getAllByRole('table')[0];

    const filas =
      within(tabla).getAllByRole('row');

    expect(filas.length).toBe(3);

    expect(
      within(filas[1]).getByText('PR001')
    ).toBeTruthy();

    expect(
      within(filas[1]).getByText('Mesa de comedor')
    ).toBeTruthy();

    expect(
      within(filas[2]).getByText('Silla de madera')
    ).toBeTruthy();

  });

  // PRUEBA 8: Pedidos por estado

  it('debe mostrar los cinco estados de pedidos', async () => {

    await montar();

    const tabla =
      screen.getAllByRole('table')[1];

    const estados = [

      'Pendiente',
      'En preparación',
      'Despachado',
      'Entregado',
      'Anulado'

    ];

    estados.forEach(estado => {

      expect(
        within(tabla).getByText(estado)
      ).toBeTruthy();

    });

  });

  // PRUEBA 9: Reporte vacio

  it('debe informar cuando no existen pedidos', async () => {

    fetchMock.mockImplementationOnce(async () =>

      respuesta({

        ...reporte,

        totalPedidos: 0,

        pedidosPendientes: 0,
        pedidosDespachados: 0,
        pedidosEntregados: 0,
        pedidosAnulados: 0,

        unidadesVendidas: 0,

        montoTotalPedidos: 0,
        montoEntregado: 0,
        montoAnulado: 0,
        ticketPromedio: 0,

        ventasPorDia: [],

        productosMasVendidos: [],

        pedidosPorEstado: []

      })

    );

    await montar();

    expect(

      screen.getByText(
        /no existen pedidos registrados/i
      )

    ).toBeTruthy();

    expect(

      screen.getByText(
        'No hay productos para este periodo.'
      )

    ).toBeTruthy();

  });

  // PRUEBA 10: Filtros por fecha

  it('debe enviar las fechas seleccionadas a la API', async () => {

    await montar();

    cambiarFechas(
      '2026-11-01',
      '2026-11-30'
    );

    consultar();

    await waitFor(() => {

      expect(fetchMock).toHaveBeenCalledTimes(2);

    });

    const [url] = fetchMock.mock.calls[1];

    expect(String(url)).toContain(
      'desde=2026-11-01&hasta=2026-11-30'
    );

    await screen.findByRole('heading', {
      name: 'Productos más vendidos'
    });

  });

  // PRUEBA 11: Fechas invertidas

  it('debe rechazar una fecha inicial posterior a la final', async () => {

    await montar();

    cambiarFechas(
      '2026-12-20',
      '2026-12-01'
    );

    consultar();

    expect(
      screen.getByRole('alert').textContent
    ).toContain(
      'La fecha desde no puede ser posterior a hasta.'
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);

  });

  // PRUEBA 12: Limite de fechas

  it('debe rechazar periodos superiores a 366 dias', async () => {

    await montar();

    cambiarFechas(
      '2025-01-01',
      '2026-12-31'
    );

    consultar();

    expect(
      screen.getByRole('alert').textContent
    ).toContain(
      'El periodo no puede superar los 366 dias.'
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);

  });

  // PRUEBA 13: Fechas obligatorias

  it('debe rechazar una fecha vacia', async () => {

    await montar();

    fireEvent.change(
      screen.getByLabelText('Desde'),
      {
        target: { value: '' }
      }
    );

    fireEvent.submit(
      screen.getByLabelText('Desde')
        .closest('form')
    );

    expect(
      screen.getByRole('alert').textContent
    ).toContain(
      'Debes seleccionar ambas fechas.'
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);

  });

  // PRUEBA 14: Restablecer filtros

  it('debe restablecer el periodo actual', async () => {

    await montar();

    const fechaInicial =
      screen.getByLabelText('Desde').value;

    const fechaFinal =
      screen.getByLabelText('Hasta').value;

    cambiarFechas(
      '2025-10-01',
      '2025-10-31'
    );

    fireEvent.click(

      screen.getByRole('button', {
        name: 'Restablecer'
      })

    );

    expect(
      screen.getByLabelText('Desde').value
    ).toBe(fechaInicial);

    expect(
      screen.getByLabelText('Hasta').value
    ).toBe(fechaFinal);

    expect(fetchMock).toHaveBeenCalledTimes(2);

    await screen.findByRole('heading', {
      name: 'Productos más vendidos'
    });

  });

  // PRUEBA 15: Error del servidor

  it('debe informar cuando el servidor no esta disponible', async () => {

    fetchMock.mockImplementationOnce(async () =>

      respuesta(
        {
          message: 'Servicio no disponible'
        },
        503
      )

    );

    renderizar();

    expect(

      (await screen.findByRole('alert')).textContent

    ).toContain('Servicio no disponible');

    expect(

      screen.queryByRole('heading', {
        name: 'Productos más vendidos'
      })

    ).toBeNull();

  });

  // PRUEBA 16: Recuperacion despues de error

  it('debe permitir reintentar una consulta fallida', async () => {

    fetchMock.mockRejectedValueOnce(
      new Error('Error de conexion')
    );

    renderizar();

    await screen.findByRole('alert');

    await waitFor(() => {

      expect(

        screen.getByRole('button', {
          name: 'Consultar'
        }).disabled

      ).toBe(false);

    });

    consultar();

    await screen.findByRole('heading', {
      name: 'Productos más vendidos'
    });

    expect(
      screen.queryByRole('alert')
    ).toBeNull();

    expect(fetchMock).toHaveBeenCalledTimes(2);

  });

});