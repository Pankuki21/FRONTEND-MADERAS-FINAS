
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
  cleanup
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';

import { RutasApp } from '../src/App';

describe('Permisos del vendedor - Maderas Finas', () => {

  const vendedor = {
    id: 2,
    nombre: 'Pedro',
    tipo: 'Vendedor'
  };

  const administrador = {
    id: 1,
    nombre: 'Ana',
    tipo: 'Admin'
  };

  const productos = [

    {
      codigo: 'PR001',
      nombre: 'Mesa de comedor',
      categoria: 'Muebles',
      material: 'Roble',
      precio: 250000,
      stock: 25
    },

    {
      codigo: 'PR002',
      nombre: 'Silla de madera',
      categoria: 'Muebles',
      material: 'Pino',
      precio: 50000,
      stock: 0
    }

  ];

  const pedidos = [

    {
      id: 'PED-1',
      cliente: 'Cliente Uno',
      email: 'cliente1@gmail.com',
      telefono: '',
      estado: 'Entregado',
      total: 250000,
      creadoEn: '2026-12-04T12:00:00Z',
      articulos: [
        {
          codigo: 'PR001',
          nombre: 'Mesa de comedor',
          cantidad: 1,
          precio: 250000
        }
      ]
    },

    {
      id: 'PED-2',
      cliente: 'Cliente Dos',
      email: 'cliente2@gmail.com',
      telefono: '',
      estado: 'Pendiente',
      total: 100000,
      creadoEn: '2026-12-04T13:00:00Z',
      articulos: [
        {
          codigo: 'PR002',
          nombre: 'Silla de madera',
          cantidad: 2,
          precio: 50000
        }
      ]
    }

  ];

  let fetchMock;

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

    fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockImplementation(async (url, opciones = {}) => {

        const ruta = String(url);
        const metodo = opciones.method || 'GET';

        if (metodo === 'PUT' && ruta.includes('/api/v1/r5d1/orders/')) {
          const id = ruta.match(/orders\/(\d+)\/status/)?.[1];
          const pedido = pedidos.find(item => item.id === `PED-${id}`);
          const actualizado = {
            ...pedido,
            estado: JSON.parse(opciones.body).estado
          };
          return respuesta(actualizado);
        }

        if (metodo !== 'GET') {

          return respuesta(
            { message: 'Operacion no autorizada' },
            403
          );

        }

        if (ruta.endsWith('/api/v1/x2k8/products')) {
          return respuesta(productos);
        }

        if (ruta.endsWith('/api/v1/r5d1/orders')) {
          return respuesta(pedidos);
        }

        return respuesta(
          { message: 'Recurso no encontrado' },
          404
        );

      });

  });

  afterEach(() => {

    cleanup();

    localStorage.clear();

    vi.restoreAllMocks();

  });

  const montar = (usuario = vendedor) => {

    return render(

      <MemoryRouter initialEntries={['/pedidos']}>

        <RutasApp
          usuarioActual={usuario}
          iniciarSesion={vi.fn()}
          carrito={[]}
          setCarrito={vi.fn()}
        />

      </MemoryRouter>

    );

  };

  const cargarVendedor = async () => {

    montar();

    await screen.findByRole('heading', {
      name: 'Consulta de productos'
    });

  };

  const tablaPedidos = () =>
    within(
      screen.getByRole('heading', {
        name: 'Pedidos registrados'
      }).closest('article')
    );

  const tablaProductos = () =>
    within(
      screen.getByRole('heading', {
        name: 'Consulta de productos'
      }).closest('article')
    );

  // PRUEBA 01: VENDEDOR PUEDE GESTIONAR PEDIDOS

  it('debe permitir al vendedor gestionar pedidos', async () => {

    await cargarVendedor();

    expect(
      screen.getByRole('button', { name: 'Registrar pedido' })
    ).toBeTruthy();

    expect(
      screen.getByLabelText('Estado del pedido PED-2')
    ).toBeTruthy();

  });

  // PRUEBA 02: CONSULTAR PEDIDOS

  it('debe mostrar los pedidos registrados', async () => {

    await cargarVendedor();

    expect(
      tablaPedidos().getByText('PED-1')
    ).toBeTruthy();

    expect(
      tablaPedidos().getByText('PED-2')
    ).toBeTruthy();

  });

  // PRUEBA 03: CONSULTAR INVENTARIO

  it('debe mostrar los productos y disponibilidad', async () => {

    await cargarVendedor();

    expect(
      tablaProductos().getByText('PR001')
    ).toBeTruthy();

    expect(
      tablaProductos().getByText('PR002')
    ).toBeTruthy();

    expect(
      tablaProductos().getByText('Sin stock')
    ).toBeTruthy();

  });

  // PRUEBA 04: REGISTRO DE PEDIDOS

  it('debe permitir registrar pedidos al vendedor', async () => {

    await cargarVendedor();

    expect(
      screen.queryByRole('button', {
        name: 'Registrar pedido'
      })
    ).toBeTruthy();

    expect(
      screen.queryByRole('button', {
        name: 'Añadir producto'
      })
    ).toBeTruthy();

  });

  // PRUEBA 05: ACTUALIZACION DE PEDIDOS

  it('debe permitir al vendedor cambiar el estado del pedido', async () => {

    await cargarVendedor();

    expect(
      screen.queryByLabelText(
        'Estado del pedido PED-1'
      )
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Estado del pedido PED-2'), {
      target: { value: 'En preparación' }
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/r5d1/orders/2/status'),
      expect.objectContaining({ method: 'PUT' })
    );

  });

  // PRUEBA 06: CARGA INICIAL DE DATOS

  it('debe cargar inicialmente pedidos y productos con GET', async () => {

    await cargarVendedor();

    expect(fetchMock).toHaveBeenCalledTimes(2);

    fetchMock.mock.calls.forEach(([, opciones]) => {
      expect(opciones.method || 'GET').toBe('GET');
      expect(opciones.credentials).toBe('include');
    });

  });

  // PRUEBA 07: BUSCAR PEDIDOS

  it('debe permitir buscar pedidos', async () => {

    await cargarVendedor();

    fireEvent.change(
      screen.getByLabelText('Buscar pedido'),
      {
        target: {
          value: 'PED-1'
        }
      }
    );

    expect(
      tablaPedidos().getByText('PED-1')
    ).toBeTruthy();

    expect(
      tablaPedidos().queryByText('PED-2')
    ).toBeNull();

  });

  // PRUEBA 08: FILTRAR ESTADOS

  it('debe filtrar pedidos por estado', async () => {

    await cargarVendedor();

    fireEvent.change(
      screen.getByLabelText('Estado'),
      {
        target: {
          value: 'Entregado'
        }
      }
    );

    expect(
      tablaPedidos().getByText('PED-1')
    ).toBeTruthy();

    expect(
      tablaPedidos().queryByText('PED-2')
    ).toBeNull();

  });

  // PRUEBA 09: BUSCAR PRODUCTOS

  it('debe permitir buscar productos por codigo', async () => {

    await cargarVendedor();

    fireEvent.change(
      screen.getByLabelText('Buscar productos'),
      {
        target: {
          value: 'PR001'
        }
      }
    );

    expect(
      tablaProductos().getByText('PR001')
    ).toBeTruthy();

    expect(
      tablaProductos().queryByText('PR002')
    ).toBeNull();

  });

  // PRUEBA 10: ADMINISTRADOR AUTORIZADO

  it('debe conservar los permisos del administrador', async () => {

    montar(administrador);

    await screen.findByRole('option', {
      name: /Mesa de comedor/i
    });

    expect(
      screen.getByRole('button', {
        name: 'Registrar pedido'
      })
    ).toBeTruthy();

    expect(
      screen.getByLabelText(
        'Estado del pedido PED-1'
      )
    ).toBeTruthy();

    expect(screen.getByRole('button', { name: 'Registrar pedido' })).toBeTruthy();

  });

});
