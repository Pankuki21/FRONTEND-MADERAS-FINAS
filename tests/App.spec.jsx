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
  cleanup
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';

import { RutasApp } from '../src/App';

describe('Rutas protegidas - Maderas Finas', () => {

  const administrador = {
    id: 1,
    nombre: 'Ana',
    tipo: 'Admin'
  };

  const vendedor = {
    id: 2,
    nombre: 'Pedro',
    tipo: 'Vendedor'
  };

  const cliente = {
    id: 3,
    nombre: 'Maria',
    tipo: 'Cliente'
  };

  const producto = {
    codigo: 'PR001',
    nombre: 'Mesa de comedor',
    categoria: 'Muebles',
    material: 'Roble',
    precio: 250000,
    stock: 25,
    stockCritico: 5,
    tiempo: 8,
    imagen: 'mesa-comedor.jpg'
  };

  const reporte = {

    desde: '2026-12-01',
    hasta: '2026-12-05',

    moneda: 'CLP',

    totalPedidos: 1,

    pedidosPendientes: 0,
    pedidosEnPreparacion: 0,
    pedidosDespachados: 0,
    pedidosEntregados: 1,
    pedidosAnulados: 0,

    unidadesVendidas: 1,

    montoTotalPedidos: 250000,
    montoEntregado: 250000,
    montoAnulado: 0,
    ticketPromedio: 250000,

    ventasPorDia: [],

    productosMasVendidos: [

      {
        codigo: 'PR001',
        nombre: 'Mesa de comedor',
        cantidadVendida: 1,
        montoTotal: 250000
      }

    ],

    pedidosPorEstado: [

      {
        estado: 'Entregado',
        cantidad: 1,
        montoTotal: 250000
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

  beforeEach(() => {

    localStorage.clear();

    vi.spyOn(globalThis, 'fetch')
      .mockImplementation(async (url) => {

        const ruta = String(url);

        if (
          ruta.includes('/api/v1/reports/sales')
        ) {

          return respuesta(reporte);

        }

        if (ruta.endsWith('/products')) {

          return respuesta([producto]);

        }

        if (ruta.endsWith('/orders')) {

          return respuesta([]);

        }

        if (ruta.endsWith('/users')) {

          return respuesta([]);

        }

        return respuesta(
          {
            message: 'Recurso no encontrado'
          },
          404
        );

      });

  });

  afterEach(() => {

    cleanup();

    localStorage.clear();

    vi.restoreAllMocks();

  });

  const montar = (
    ruta,
    usuarioActual = null,
    carrito = []
  ) => {

    return render(

      <MemoryRouter initialEntries={[ruta]}>

        <RutasApp

          usuarioActual={usuarioActual}

          iniciarSesion={vi.fn()}

          carrito={carrito}

          setCarrito={vi.fn()}

        />

      </MemoryRouter>

    );

  };

  const comprobarLogin = () => {

    expect(

      screen.getByRole('button', {

        name: /iniciar sesión/i

      })

    ).toBeTruthy();

  };

  const comprobarAdmin = () => {

    expect(

      screen.getByRole('heading', {

        name: 'Panel de administración'

      })

    ).toBeTruthy();

  };

  const comprobarVendedor = () => {

    expect(

      screen.getByRole('heading', {

        name: /^pedidos$/i

      })

    ).toBeTruthy();

  };

  const comprobarInicio = () => {

    expect(

      screen.getByRole('heading', {

        name: 'Maderas Finas',

        level: 1

      })

    ).toBeTruthy();

  };

  const solicitudesReporte = () =>

    globalThis.fetch.mock.calls.filter(

      ([url]) => String(url)
        .includes('/api/v1/reports/sales')

    );

  // PRUEBA 1

  it('debe permitir el acceso a la página principal', () => {

    montar('/');

    comprobarInicio();

  });

  // PRUEBA 2

  it('debe permitir consultar productos sin iniciar sesión', async () => {

    montar('/productos');

    expect(

      await screen.findByText(
        'Mesa de comedor'
      )

    ).toBeTruthy();

  });

  // PRUEBA 3

  it('debe solicitar inicio de sesión para acceder al panel', () => {

    montar('/admin');

    comprobarLogin();

  });

  // PRUEBA 4

  it('debe permitir el acceso al administrador', () => {

    montar('/admin', administrador);

    comprobarAdmin();

  });

  // PRUEBA 5

  it('debe impedir al cliente acceder a administración', () => {

    montar('/admin', cliente);

    comprobarInicio();

    expect(

      screen.queryByRole('heading', {

        name: 'Panel de administración'

      })

    ).toBeNull();

  });

  // PRUEBA 6

  it('debe impedir al vendedor acceder a administración', () => {

    montar('/admin', vendedor);

    comprobarInicio();

    expect(

      screen.queryByRole('link', {

        name: 'Ver catálogo completo'

      })

    ).toBeNull();

  });

  // PRUEBA 7

  it('debe permitir al administrador acceder a usuarios', async () => {

    montar(
      '/admin/usuarios',
      administrador
    );

    expect(

      await screen.findByRole('heading', {

        name: /gestión de usuarios/i

      })

    ).toBeTruthy();

  });

  // PRUEBA 8

  it('debe permitir al administrador gestionar productos', async () => {

    montar(
      '/admin/productos',
      administrador
    );

    expect(

      await screen.findByText('PR001')

    ).toBeTruthy();

    expect(

      screen.getByRole('heading', {

        name: /gestión de productos/i

      })

    ).toBeTruthy();

  });

  // PRUEBA 9

  it('debe impedir al cliente administrar usuarios', () => {

    montar(
      '/admin/usuarios',
      cliente
    );

    comprobarInicio();

  });

  // PRUEBA 10

  it('debe impedir al vendedor administrar productos', () => {

    montar(
      '/admin/productos',
      vendedor
    );

    comprobarInicio();

  });

  // PRUEBA 11

  it('debe permitir al vendedor consultar pedidos', async () => {

    montar('/pedidos', vendedor);

    comprobarVendedor();

    expect(

      await screen.findByRole('option', {

        name: /mesa de comedor/i

      })

    ).toBeTruthy();

  });

  // PRUEBA 12

  it('debe permitir al administrador acceder a pedidos', async () => {

    montar(
      '/pedidos',
      administrador
    );

    comprobarVendedor();

    expect(

      await screen.findByRole('option', {

        name: /mesa de comedor/i

      })

    ).toBeTruthy();

  });

  // PRUEBA 13

  it('debe bloquear pedidos para visitantes', () => {

    montar('/pedidos');

    comprobarLogin();

  });

  // PRUEBA 14

  it('debe impedir al cliente acceder a la gestión de pedidos', () => {

    montar('/pedidos', cliente);

    comprobarInicio();

  });

  // PRUEBA 15

  it('debe redirigir al administrador hacia su panel', () => {

    const rutas = [

      '/productos',

      '/productos/PR001',

      '/categorias',

      '/ofertas',

      '/carrito',

      '/checkout',

      '/resultado-pago/exitosa'

    ];

    rutas.forEach(ruta => {

      const vista = montar(
        ruta,
        administrador
      );

      comprobarAdmin();

      vista.unmount();

    });

  });

  // PRUEBA 16

  it('debe redirigir al vendedor hacia pedidos', async () => {

    const rutas = [

      '/productos',

      '/productos/PR001',

      '/categorias',

      '/ofertas',

      '/carrito',

      '/checkout',

      '/resultado-pago/exitosa'

    ];

    for (const ruta of rutas) {

      const vista = montar(
        ruta,
        vendedor
      );

      comprobarVendedor();

      await screen.findByRole('option', {

        name: /mesa de comedor/i

      });

      vista.unmount();

    }

  });

  // PRUEBA 17

  it('debe solicitar autenticación antes de comprar', () => {

    montar('/checkout');

    comprobarLogin();

  });

  // PRUEBA 18

  it('debe permitir al cliente finalizar su compra', () => {

    montar(

      '/checkout',

      cliente,

      [

        {

          codigo: 'PR001',

          cantidad: 1

        }

      ]

    );

    expect(

      screen.getByRole('heading', {

        name: 'Checkout'

      })

    ).toBeTruthy();

    expect(

      screen.getByRole('button', {

        name: /pagar ahora/i

      })

    ).toBeTruthy();

  });

  // PRUEBA 19: Administrador autorizado

  it('debe permitir al administrador acceder al reporte de ventas', async () => {

    montar(

      '/admin/ventas',

      administrador

    );

    expect(

      screen.getByRole('heading', {

        name: 'Reporte de ventas',

        level: 1

      })

    ).toBeTruthy();

    expect(

      await screen.findByText(
        'Mesa de comedor'
      )

    ).toBeTruthy();

    expect(

      solicitudesReporte().length

    ).toBe(1);

  });

  // PRUEBA 20: Visitante sin autenticacion

  it('debe solicitar autenticación para acceder al reporte de ventas', () => {

    montar('/admin/ventas');

    comprobarLogin();

    expect(

      screen.queryByRole('heading', {

        name: 'Reporte de ventas'

      })

    ).toBeNull();

    expect(

      solicitudesReporte().length

    ).toBe(0);

  });

  // PRUEBA 21: Cliente sin permisos

  it('debe impedir al cliente acceder al reporte de ventas', () => {

    montar(

      '/admin/ventas',

      cliente

    );

    comprobarInicio();

    expect(

      screen.queryByRole('heading', {

        name: 'Reporte de ventas'

      })

    ).toBeNull();

    expect(

      solicitudesReporte().length

    ).toBe(0);

  });

  // PRUEBA 22: Vendedor sin permisos

  it('debe impedir al vendedor acceder al reporte de ventas', () => {

    montar(

      '/admin/ventas',

      vendedor

    );

    comprobarInicio();

    expect(

      screen.queryByRole('heading', {

        name: 'Reporte de ventas'

      })

    ).toBeNull();

    expect(

      solicitudesReporte().length

    ).toBe(0);

  });

  // PRUEBA 23: Navegacion desde el panel

  it('debe navegar al reporte desde el panel administrativo', async () => {

    montar(

      '/admin',

      administrador

    );

    comprobarAdmin();

    const enlace = screen.getByRole('link', {

      name: 'Ver reporte de ventas'

    });

    expect(

      enlace.getAttribute('href')

    ).toBe('/admin/ventas');

    fireEvent.click(enlace);

    expect(

      await screen.findByRole('heading', {

        name: 'Reporte de ventas',

        level: 1

      })

    ).toBeTruthy();

    expect(

      await screen.findByText(
        'Mesa de comedor'
      )

    ).toBeTruthy();

    expect(

      solicitudesReporte().length

    ).toBe(1);

  });

});