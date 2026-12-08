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

import Productos from '../../src/pages/Productos';

import {
  obtenerCarrito,
  guardarCarrito,
  obtenerProductos
} from '../../src/data/mockData';

describe('Catálogo público - Maderas Finas', () => {

  const productos = [
    {
      codigo: 'PR001',
      nombre: 'Mesa de comedor',
      categoria: 'Muebles',
      material: 'Roble',
      precio: 250000,
      stock: 25,
      stockCritico: 5,
      tiempo: 8,
      imagen: 'mesa-comedor.jpg'
    },
    {
      codigo: 'PR002',
      nombre: 'Silla de comedor',
      categoria: 'Muebles',
      material: 'Pino',
      precio: 65000,
      stock: 3,
      stockCritico: 5,
      tiempo: 3,
      imagen: 'silla-comedor.jpg'
    },
    {
      codigo: 'PR003',
      nombre: 'Escritorio ejecutivo',
      categoria: 'Oficina',
      material: 'Nogal',
      precio: 380000,
      stock: 0,
      stockCritico: 3,
      tiempo: 10,
      imagen: 'escritorio-ejecutivo.jpg'
    }
  ];

  let setCarrito;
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

    setCarrito = vi.fn();

    fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockImplementation(async (url, opciones = {}) => {

        const metodo = opciones.method || 'GET';

        if (
          String(url).endsWith('/products') &&
          metodo === 'GET'
        ) {

          return respuesta(productos);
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

    render(
      <MemoryRouter>

        <Productos
          setCarrito={setCarrito}
        />

      </MemoryRouter>
    );

    await screen.findByText('Mesa de comedor');
  };

  const buscar = texto => {

    fireEvent.change(
      screen.getByPlaceholderText(
        /buscar por nombre o categoría/i
      ),
      {
        target: { value: texto }
      }
    );
  };

  const tarjeta = nombre =>
    screen.getByRole('heading', {
      name: nombre
    }).closest('.card');

  const agregar = nombre => {

    fireEvent.click(
      within(tarjeta(nombre)).getByRole(
        'button',
        {
          name: /agregar al carrito|agregado al carrito/i
        }
      )
    );
  };

  it('debe mostrar el catálogo de productos', async () => {

    await montar();

    expect(
      screen.getByRole('heading', {
        name: 'Catálogo de Productos'
      })
    ).toBeTruthy();
  });

  it('debe consultar productos mediante GET', async () => {

    await montar();

    expect(fetchMock)
      .toHaveBeenCalledTimes(1);

    const [url, opciones] =
      fetchMock.mock.calls[0];

    expect(String(url))
      .toMatch(/\/api\/v1\/x2k8\/products$/);

    expect(opciones.method || 'GET')
      .toBe('GET');

    expect(
      obtenerProductos()
    ).toEqual(productos);
  });

  it('debe mostrar los productos disponibles', async () => {

    await montar();

    expect(
      screen.getByText('Mesa de comedor')
    ).toBeTruthy();

    expect(
      screen.getByText('Silla de comedor')
    ).toBeTruthy();

    expect(
      screen.getByText('Escritorio ejecutivo')
    ).toBeTruthy();
  });

  it('debe permitir buscar productos por nombre', async () => {

    await montar();

    buscar('Escritorio');

    expect(
      screen.getByText('Escritorio ejecutivo')
    ).toBeTruthy();

    expect(
      screen.queryByText('Mesa de comedor')
    ).toBeNull();
  });

  it('debe filtrar productos por categoría', async () => {

    await montar();

    buscar('Muebles');

    expect(
      screen.getByText('Mesa de comedor')
    ).toBeTruthy();

    expect(
      screen.getByText('Silla de comedor')
    ).toBeTruthy();

    expect(
      screen.queryByText('Escritorio ejecutivo')
    ).toBeNull();
  });

  it('debe buscar sin distinguir mayúsculas', async () => {

    await montar();

    buscar('ESCRITORIO');

    expect(
      screen.getByText('Escritorio ejecutivo')
    ).toBeTruthy();
  });

  it('debe informar cuando no encuentra productos', async () => {

    await montar();

    buscar('Producto inexistente');

    expect(
      screen.getByText(
        'No se encontraron productos'
      )
    ).toBeTruthy();

    expect(
      screen.queryAllByRole('link', {
        name: 'Ver detalle'
      }).length
    ).toBe(0);
  });

  it('debe mostrar precio, categoría y material', async () => {

    await montar();

    const producto = tarjeta('Mesa de comedor');

    expect(
      within(producto).getByText(
        'Categoría: Muebles'
      )
    ).toBeTruthy();

    expect(
      within(producto).getByText(
        'Material: Roble'
      )
    ).toBeTruthy();

    const precio = '$' +
      Number(250000).toLocaleString('es-CL');

    expect(
      within(producto).getByText(precio)
    ).toBeTruthy();
  });

  it('debe permitir acceder al detalle del producto', async () => {

    await montar();

    const enlace = within(
      tarjeta('Mesa de comedor')
    ).getByRole('link', {
      name: 'Ver detalle'
    });

    expect(
      enlace.getAttribute('href')
    ).toBe('/productos/PR001');
  });

  it('debe agregar un producto al carrito', async () => {

    await montar();

    agregar('Mesa de comedor');

    expect(
      obtenerCarrito()
    ).toEqual([
      {
        ...productos[0],
        cantidad: 1
      }
    ]);

    expect(setCarrito)
      .toHaveBeenCalledTimes(1);

    expect(
      screen.getByRole('alert').textContent
    ).toContain(
      'se agregó correctamente al carrito'
    );
  });

  it('debe aumentar la cantidad sin duplicar el producto', async () => {

    await montar();

    agregar('Mesa de comedor');

    agregar('Mesa de comedor');

    const carrito = obtenerCarrito();

    expect(carrito.length)
      .toBe(1);

    expect(carrito[0].cantidad)
      .toBe(2);
  });

  it('debe impedir superar el stock disponible', async () => {

    guardarCarrito([
      {
        ...productos[0],
        cantidad: 25
      }
    ]);

    await montar();

    agregar('Mesa de comedor');

    expect(
      obtenerCarrito()[0].cantidad
    ).toBe(25);

    expect(
      screen.getByRole('alert').textContent
    ).toContain(
      'Stock máximo alcanzado'
    );

    expect(setCarrito)
      .not.toHaveBeenCalled();
  });

  // PRUEBA 13: Stock crítico

  it('debe identificar productos con stock crítico', async () => {

    await montar();

    expect(
      within(
        tarjeta('Silla de comedor')
      ).getByText(
        'Stock: 3 (Stock Crítico)'
      )
    ).toBeTruthy();
  });

  it('debe bloquear productos agotados', async () => {

    await montar();

    const boton = within(
      tarjeta('Escritorio ejecutivo')
    ).getByRole('button', {
      name: 'Producto agotado'
    });

    expect(boton.disabled)
      .toBe(true);

    fireEvent.click(boton);

    expect(
      obtenerCarrito()
    ).toEqual([]);

    expect(setCarrito)
      .not.toHaveBeenCalled();
  });

  it('debe mostrar errores al consultar la API', async () => {

    fetchMock.mockImplementation(async () =>
      respuesta(
        {
          message: 'Error al cargar productos'
        },
        500
      )
    );

    render(
      <MemoryRouter>
        <Productos
          setCarrito={setCarrito}
        />
      </MemoryRouter>
    );

    expect(
      (await screen.findByRole('alert')).textContent
    ).toContain(
      'Error al cargar productos'
    );
  });

});
