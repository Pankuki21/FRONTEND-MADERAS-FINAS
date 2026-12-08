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
  fireEvent,
  render,
  screen,
  waitFor,
  cleanup
} from '@testing-library/react';

import Pedidos from '../../../src/pages/vendedor/Pedidos';

describe('Gestión de pedidos - Maderas Finas', () => {

  const producto = {
    codigo: 'PR001',
    nombre: 'Mesa de comedor',
    precio: 250000,
    stock: 25
  };

  const pedidoInicial = {
    id: 'PED-100',
    cliente: 'Ana Perez',
    email: 'ana.prueba@gmail.com',
    telefono: '',
    articulos: [
      {
        codigo: 'PR001',
        nombre: 'Mesa de comedor',
        precio: 250000,
        cantidad: 1
      }
    ],
    total: 250000,
    estado: 'Pendiente',
    creadoEn: '2026-12-04T12:00:00Z'
  };

  let pedidos;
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

    pedidos = [{ ...pedidoInicial }];

    vi.spyOn(window, 'alert')
      .mockImplementation(() => {});

    fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockImplementation(async (url, opciones = {}) => {

        const ruta = String(url);

        const metodo = opciones.method || 'GET';

        if (
          ruta.endsWith('/products') &&
          metodo === 'GET'
        ) {

          return respuesta([producto]);
        }

        if (
          ruta.endsWith('/orders') &&
          metodo === 'GET'
        ) {

          return respuesta(pedidos);
        }

        if (
          ruta.endsWith('/shipments') &&
          metodo === 'GET'
        ) {
          return respuesta([]);
        }

        if (
          ruta.endsWith('/orders') &&
          metodo === 'POST'
        ) {

          const datos = JSON.parse(opciones.body);

          const articulos = datos.articulos.map(
            articulo => ({
              ...articulo,
              nombre: producto.nombre,
              precio: producto.precio
            })
          );

          const nuevoPedido = {
            ...datos,
            id: 'PED-101',
            articulos,
            total: articulos.reduce(
              (total, articulo) =>
                total +
                articulo.precio * articulo.cantidad,
              0
            ),
            estado: 'Pendiente',
            creadoEn: '2026-12-04T13:00:00Z'
          };

          pedidos.push(nuevoPedido);

          return respuesta(nuevoPedido, 201);
        }

        if (
          ruta.endsWith('/shipments') &&
          metodo === 'POST'
        ) {
          return respuesta({
            id: 'DES-101',
            ventaId: 'PED-101',
            estado: 'Preparando'
          }, 201);
        }

        if (
          ruta.endsWith('/orders/100/status') &&
          metodo === 'PUT'
        ) {

          const datos = JSON.parse(opciones.body);

          pedidos = pedidos.map(pedido =>
            pedido.id === 'PED-100'
              ? {
                  ...pedido,
                  estado: datos.estado
                }
              : pedido
          );

          return respuesta(
            pedidos.find(
              pedido => pedido.id === 'PED-100'
            )
          );
        }

        if (
          ruta.endsWith('/shipments/DES-100') &&
          metodo === 'PUT'
        ) {
          return respuesta({
            id: 'DES-100',
            ventaId: 'PED-100',
            estado: JSON.parse(opciones.body).estado
          });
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

  const montar = async () => {

    render(<Pedidos />);

    await screen.findByText('PED-100');
  };

  const cambiar = (campo, valor) => {

    fireEvent.change(
      document.querySelector(`[name="${campo}"]`),
      {
        target: { value: valor }
      }
    );
  };

  const agregarProducto = (cantidad = '1') => {

    cambiar('codigoProducto', 'PR001');

    cambiar('cantidad', cantidad);

    fireEvent.click(
      screen.getByRole('button', {
        name: /añadir producto/i
      })
    );
  };

  const solicitudes = metodo =>
    fetchMock.mock.calls.filter(
      ([url, opciones]) =>
        (opciones?.method || 'GET') === metodo
    );

  it('debe mostrar el panel de pedidos', async () => {

    await montar();

    expect(
      screen.getByRole('heading', {
        name: 'Pedidos'
      })
    ).toBeTruthy();
  });

  it('debe cargar los pedidos desde la API', async () => {

    await montar();

    expect(
      screen.getByText('PED-100')
    ).toBeTruthy();

    expect(
      screen.getByText('ana.prueba@gmail.com')
    ).toBeTruthy();

    expect(
      solicitudes('GET').some(
        ([url]) => String(url).endsWith('/orders')
      )
    ).toBe(true);
  });

  it('debe rechazar pedidos sin seleccionar producto', async () => {

    await montar();

    fireEvent.click(
      screen.getByRole('button', {
        name: /añadir producto/i
      })
    );

    expect(window.alert)
      .toHaveBeenCalledWith(
        'Selecciona un producto e ingresa una cantidad válida.'
      );
  });

  it('debe añadir productos al pedido', async () => {

    await montar();

    agregarProducto('2');

    expect(
      screen.getByText('Mesa de comedor × 2')
    ).toBeTruthy();
  });

  it('debe calcular correctamente el total', async () => {

    await montar();

    agregarProducto('2');

    const total = '$' +
      Number(500000).toLocaleString('es-CL');

    expect(
      screen.getByText(
        `Total del pedido: ${total}`
      )
    ).toBeTruthy();
  });

  it('debe quitar productos del pedido', async () => {

    await montar();

    agregarProducto('2');

    fireEvent.click(
      screen.getByRole('button', {
        name: /quitar mesa de comedor/i
      })
    );

    expect(
      screen.queryByText('Mesa de comedor × 2')
    ).toBeNull();
  });

  it('debe rechazar datos incompletos', async () => {

    await montar();

    fireEvent.submit(
      document.querySelector('form')
    );

    expect(window.alert)
      .toHaveBeenCalledWith(
        expect.stringContaining(
          'Ingresa el nombre del cliente'
        )
      );

    expect(
      solicitudes('POST').length
    ).toBe(0);
  });

  it('debe registrar un pedido correctamente', async () => {

    await montar();

    cambiar('cliente', 'Pedro Gonzalez');

    cambiar('email', 'pedro.prueba@gmail.com');

    cambiar('direccion', 'Avenida Central 123');

    cambiar('region', 'Región Metropolitana de Santiago');

    cambiar('comuna', 'Santiago');

    agregarProducto('2');

    fireEvent.submit(
      document.querySelector('form')
    );

    expect(
      await screen.findByText('PED-101')
    ).toBeTruthy();

    expect(
      solicitudes('POST').length
    ).toBe(2);

    const [url, opciones] = solicitudes('POST').find(
      ([ruta]) => String(ruta).endsWith('/orders')
    );

    const datos = JSON.parse(opciones.body);

    expect(String(url))
      .toMatch(/\/orders$/);

    expect(datos.articulos).toEqual([
      {
        codigo: 'PR001',
        cantidad: 2
      }
    ]);

    expect(datos.direccion).toBe('Avenida Central 123');
    expect(datos.region).toBe('Región Metropolitana de Santiago');
    expect(datos.comuna).toBe('Santiago');
  });

  it('debe actualizar el estado del pedido', async () => {

    await montar();

    const selector = screen.getByRole(
      'combobox',
      {
        name: 'Estado del pedido PED-100'
      }
    );

    fireEvent.change(
      selector,
      {
        target: {
          value: 'Entregado'
        }
      }
    );

    await waitFor(() => {

      expect(selector.value)
        .toBe('Entregado');
    });

    expect(
      solicitudes('PUT').length
    ).toBe(1);

    const [url, opciones] = solicitudes('PUT').find(
      ([ruta]) => String(ruta).endsWith('/orders/100/status')
    );

    expect(String(url))
      .toMatch(/\/orders\/100\/status$/);

    expect(
      JSON.parse(opciones.body).estado
    ).toBe('Entregado');
  });

  it('debe informar errores de conexión', async () => {

    fetchMock.mockImplementation(async () =>
      respuesta(
        {
          message: 'Error al consultar pedidos'
        },
        500
      )
    );

    render(<Pedidos />);

    expect(
      (await screen.findByRole('alert')).textContent
    ).toContain(
      'Error al consultar pedidos'
    );
  });

});
