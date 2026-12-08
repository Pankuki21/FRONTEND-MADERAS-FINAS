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
  cleanup,
  waitFor
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';

import App, { RutasApp } from '../src/App';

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
    window.history.replaceState({}, '', '/');

    vi.spyOn(globalThis, 'fetch')
      .mockImplementation(async (url) => {

        const ruta = String(url);

        if (
          ruta.includes('/api/v1/z3h7/reports/sales')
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

  it('inicia la tienda y carga catálogo y sesión desde la API', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Maderas Finas', level: 1 })).toBeTruthy();
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/q7m4/auth/me'),
      expect.objectContaining({ credentials: 'include' })
    );
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/x2k8/products'),
      expect.objectContaining({ credentials: 'include' })
    );
  });

  it('sincroniza el carrito remoto cuando inicia una sesión de cliente', async () => {
    globalThis.fetch.mockImplementation(async (url, opciones = {}) => {
      const ruta = String(url);
      if (ruta.includes('/api/v1/q7m4/auth/me')) return respuesta({ usuario: cliente });
      if (ruta.includes('/api/v1/r5d1/cart') && opciones.method === 'PUT') return respuesta({});
      if (ruta.includes('/api/v1/r5d1/cart')) return respuesta({ articulos: [{ codigo: 'PR001', cantidad: 2 }] });
      if (ruta.endsWith('/products')) return respuesta([producto]);
      return respuesta({}, 404);
    });
    render(<App />);
    expect(await screen.findByText('Mesa de comedor')).toBeTruthy();
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/r5d1/cart'),
      expect.objectContaining({ method: 'PUT' })
    ));
  });

  it('limpia artículos inválidos, limita cantidades al stock, vacía el carrito remoto y cierra sesión', async () => {
    localStorage.setItem('maderas_finas_carrito', JSON.stringify([
      { codigo: 'PR001', cantidad: 5 },
      { codigo: 'PR002', cantidad: 1 }
    ]));
    globalThis.fetch.mockImplementation(async (url, opciones = {}) => {
      const ruta = String(url);
      const metodo = opciones.method || 'GET';
      if (ruta.includes('/api/v1/q7m4/auth/me')) return respuesta({ usuario: cliente });
      if (ruta.endsWith('/api/v1/x2k8/products')) return respuesta([
        { ...producto, stock: 2 },
        { codigo: 'PR002', nombre: 'Silla', categoria: 'Muebles', material: 'Pino', precio: 65000, stock: 0 }
      ]);
      if (ruta.includes('/api/v1/r5d1/cart') && metodo === 'GET') return respuesta({ articulos: [
        { codigo: 'PR001', cantidad: 0 }, { codigo: 'PR002', cantidad: 5 }, { codigo: 'NO-EXISTE', cantidad: 1 }
      ] });
      if (ruta.includes('/api/v1/r5d1/cart')) return respuesta({});
      if (ruta.includes('/api/v1/q7m4/auth/logout')) return respuesta({});
      return respuesta({}, 404);
    });

    render(<App />);
    await screen.findByRole('heading', { name: 'Maderas Finas', level: 1 });
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/r5d1/cart'),
      expect.objectContaining({ method: 'PUT' })
    ));
    fireEvent.click(screen.getAllByRole('link', { name: 'Productos' })[0]);
    expect(await screen.findByText('Mesa de comedor')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /agregar al carrito/i })[0]);
    expect(await screen.findByText(/Stock máximo alcanzado/)).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: /carrito/i }));
    expect(await screen.findByRole('heading', { name: 'Mi carrito de compras' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Vaciar carrito' }));
    expect(await screen.findByText('Tu carrito está vacío')).toBeTruthy();
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/r5d1/cart'),
      expect.objectContaining({ method: 'DELETE' })
    ));
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/q7m4/auth/logout'),
      expect.objectContaining({ method: 'POST' })
    ));
    expect(await screen.findByRole('link', { name: 'Iniciar Sesión' })).toBeTruthy();
  });

  it('mantiene el carrito local para visitantes y soporta catálogos no válidos', async () => {
    globalThis.fetch.mockImplementation(async url => {
      const ruta = String(url);
      if (ruta.includes('/api/v1/q7m4/auth/me')) return respuesta({}, 401);
      if (ruta.includes('/api/v1/x2k8/products')) return respuesta({ mensaje: 'sin catálogo' });
      return respuesta({}, 404);
    });
    render(<App />);
    await screen.findByRole('heading', { name: 'Maderas Finas', level: 1 });
    fireEvent.click(screen.getAllByRole('link', { name: 'Productos' })[0]);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(globalThis.fetch.mock.calls.some(([url]) => String(url).includes('/api/v1/r5d1/cart'))).toBe(false);
  });

  it('permite al visitante guardar artículos localmente sin invocar el servicio de carrito', async () => {
    globalThis.fetch.mockImplementation(async url => {
      const ruta = String(url);
      if (ruta.includes('/api/v1/q7m4/auth/me')) return respuesta({}, 401);
      if (ruta.includes('/api/v1/x2k8/products')) return respuesta([producto]);
      return respuesta({}, 404);
    });
    render(<App />);
    await screen.findByRole('heading', { name: 'Maderas Finas', level: 1 });
    fireEvent.click(screen.getAllByRole('link', { name: 'Productos' })[0]);
    fireEvent.click(await screen.findByRole('button', { name: /agregar al carrito/i }));
    expect(await screen.findByText(/se agregó correctamente al carrito/)).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('maderas_finas_carrito'))).toHaveLength(1);
    expect(globalThis.fetch.mock.calls.some(([url]) => String(url).includes('/api/v1/r5d1/cart'))).toBe(false);
  });

  it('inicia una sesión con un carrito vacío y combina cantidades locales sin datos remotos', async () => {
    localStorage.setItem('maderas_finas_carrito', JSON.stringify([{ codigo: 'PR002', cantidad: 0 }]));
    globalThis.fetch.mockImplementation(async (url, opciones = {}) => {
      const ruta = String(url);
      const metodo = opciones.method || 'GET';
      if (ruta.includes('/api/v1/q7m4/auth/me')) return respuesta({ usuario: cliente });
      if (ruta.includes('/api/v1/x2k8/products')) return respuesta([
        producto,
        { codigo: 'PR002', nombre: 'Silla', categoria: 'Muebles', material: 'Pino', precio: 65000, stock: 4 }
      ]);
      if (ruta.includes('/api/v1/r5d1/cart') && metodo === 'GET') return respuesta({ articulos: null });
      if (ruta.includes('/api/v1/r5d1/cart')) return respuesta({});
      return respuesta({}, 404);
    });
    render(<App />);
    await screen.findByRole('heading', { name: 'Maderas Finas', level: 1 });
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/r5d1/cart'), expect.objectContaining({ method: 'PUT' })
    ));
    expect(JSON.parse(localStorage.getItem('maderas_finas_carrito'))[0]).toMatchObject({ codigo: 'PR002', cantidad: 1 });
  });

  it('vacía en servidor el carrito de cliente que no tiene productos combinables', async () => {
    globalThis.fetch.mockImplementation(async (url, opciones = {}) => {
      const ruta = String(url);
      if (ruta.includes('/api/v1/q7m4/auth/me')) return respuesta({ usuario: cliente });
      if (ruta.includes('/api/v1/x2k8/products')) return respuesta([{ ...producto, stock: 0 }]);
      if (ruta.includes('/api/v1/r5d1/cart') && opciones.method === 'DELETE') return respuesta({});
      if (ruta.includes('/api/v1/r5d1/cart')) return respuesta({ articulos: [] });
      return respuesta({}, 404);
    });
    render(<App />);
    await screen.findByRole('heading', { name: 'Maderas Finas', level: 1 });
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/r5d1/cart'), expect.objectContaining({ method: 'DELETE' })
    ));
  });

  it('sincroniza un artículo nuevo agregado en una sesión de cliente', async () => {
    globalThis.fetch.mockImplementation(async (url, opciones = {}) => {
      const ruta = String(url);
      const metodo = opciones.method || 'GET';
      if (ruta.includes('/api/v1/q7m4/auth/me')) return respuesta({ usuario: cliente });
      if (ruta.includes('/api/v1/x2k8/products')) return respuesta([producto]);
      if (ruta.includes('/api/v1/r5d1/cart') && metodo === 'GET') return respuesta({ articulos: [] });
      if (ruta.includes('/api/v1/r5d1/cart')) return respuesta({});
      return respuesta({}, 404);
    });
    render(<App />);
    await screen.findByRole('heading', { name: 'Maderas Finas', level: 1 });
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/r5d1/cart'), expect.objectContaining({ method: 'DELETE' })
    ));
    fireEvent.click(screen.getAllByRole('link', { name: 'Productos' })[0]);
    fireEvent.click(await screen.findByRole('button', { name: /agregar al carrito/i }));
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/r5d1/cart'), expect.objectContaining({ method: 'PUT' })
    ));
    expect(JSON.parse(localStorage.getItem('maderas_finas_carrito'))[0]).toMatchObject({ codigo: 'PR001', cantidad: 1 });
  });

  it('ignora la respuesta de inicio de sesión si la aplicación se desmontó', async () => {
    let resolverUsuario;
    let resolverProductos;
    globalThis.fetch.mockImplementation(url => new Promise(resolve => {
      if (String(url).includes('/auth/me')) resolverUsuario = resolve;
      else resolverProductos = resolve;
    }));
    const vista = render(<App />);
    vista.unmount();
    resolverUsuario(respuesta({ usuario: cliente }));
    resolverProductos(respuesta([producto]));
    await Promise.resolve();
    await Promise.resolve();
  });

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
        .includes('/api/v1/z3h7/reports/sales')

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
