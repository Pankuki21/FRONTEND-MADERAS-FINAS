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

import ProductosAdmin from '../../../src/pages/admin/Productos';

describe('CRUD de productos - Maderas Finas', () => {

  let productos;
  let fetchMock;

  const productoInicial = {
    id: 1,
    codigo: 'PR001',
    nombre: 'Mesa de comedor 6 puestos',
    categoria: 'Muebles',
    material: 'Madera de roble',
    tiempo: 8,
    precio: 250000,
    precioAnterior: null,
    stock: 25,
    stockCritico: 5,
    imagen: 'mesa-comedor.jpg'
  };

  const respuesta = (datos, status = 200) =>
    new Response(
      status === 204
        ? null
        : JSON.stringify(datos),
      {
        status,
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

  beforeEach(() => {

    localStorage.clear();

    productos = [{ ...productoInicial }];

    vi.spyOn(window, 'alert')
      .mockImplementation(() => {});

    vi.spyOn(window, 'confirm')
      .mockReturnValue(true);

    // Simular respuestas de la API REST

    fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockImplementation(async (url, opciones = {}) => {

        const metodo = opciones.method || 'GET';

        const codigo = decodeURIComponent(
          String(url).split('/').pop()
        );

        if (metodo === 'GET') {

          return respuesta(productos);
        }

        if (metodo === 'POST') {

          const datos = JSON.parse(opciones.body);

          const nuevoProducto = {
            ...datos,
            id: 2
          };

          productos.push(nuevoProducto);

          return respuesta(nuevoProducto, 201);
        }

        if (metodo === 'PUT') {

          const datos = JSON.parse(opciones.body);

          productos = productos.map(p =>
            p.codigo === codigo
              ? { ...p, ...datos }
              : p
          );

          return respuesta(
            productos.find(p => p.codigo === codigo)
          );
        }

        if (metodo === 'DELETE') {

          productos = productos.filter(
            p => p.codigo !== codigo
          );

          return respuesta(null, 204);
        }

        return respuesta(
          { message: 'Método no permitido' },
          405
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
        <ProductosAdmin />
      </MemoryRouter>
    );

    await screen.findByText('PR001');
  };

  const cambiar = (campo, valor) => {

    fireEvent.change(
      document.querySelector(`[name="${campo}"]`),
      {
        target: { value: valor }
      }
    );
  };

  const solicitudes = metodo =>
    fetchMock.mock.calls.filter(
      ([url, opciones]) =>
        (opciones?.method || 'GET') === metodo
    );

  const botonProducto = (codigo, accion) => {

    const fila = screen
      .getByText(codigo)
      .closest('tr');

    return within(fila).getByRole('button', {
      name: accion
    });
  };

  it('debe mostrar el panel de administración', async () => {

    await montar();

    expect(
      screen.getByRole('heading', {
        name: /gestión de productos/i
      })
    ).toBeTruthy();

    expect(
      screen.getByRole('button', {
        name: /agregar producto/i
      })
    ).toBeTruthy();
  });

  it('debe mostrar los campos obligatorios', async () => {

    await montar();

    const campos = [
      'codigo',
      'nombre',
      'categoria',
      'material',
      'tiempo',
      'precio',
      'stock',
      'stockCritico',
      'imagen'
    ];

    campos.forEach(campo => {

      expect(
        document.querySelector(`[name="${campo}"]`)
      ).not.toBeNull();
    });
  });

  it('debe listar productos desde la API', async () => {

    await montar();

    expect(
      screen.getByText('PR001')
    ).toBeTruthy();

    expect(
      screen.getByText('Mesa de comedor 6 puestos')
    ).toBeTruthy();

    expect(
      solicitudes('GET').length
    ).toBeGreaterThan(0);
  });

  it('debe actualizar los campos al escribir', async () => {

    await montar();

    cambiar('nombre', 'Mesa de prueba');
    cambiar('precio', '150000');

    expect(
      document.querySelector('[name="nombre"]').value
    ).toBe('Mesa de prueba');

    expect(
      document.querySelector('[name="precio"]').value
    ).toBe('150000');
  });

  it('debe crear un producto mediante POST', async () => {

    await montar();

    cambiar('codigo', 'pr007');
    cambiar('nombre', 'Mesa auxiliar');
    cambiar('categoria', 'Muebles');
    cambiar('material', 'Pino');
    cambiar('tiempo', '4');
    cambiar('precio', '90000');
    cambiar('stock', '12');
    cambiar('stockCritico', '3');
    cambiar('imagen', 'mesa-auxiliar.jpg');

    fireEvent.submit(
      document.querySelector('form')
    );

    expect(
      await screen.findByText('PR007')
    ).toBeTruthy();

    expect(
      screen.getByText('Mesa auxiliar')
    ).toBeTruthy();

    expect(
      solicitudes('POST').length
    ).toBe(1);

    const [url, opciones] =
      solicitudes('POST')[0];

    expect(String(url))
      .toMatch(/\/products$/);

    expect(
      JSON.parse(opciones.body).codigo
    ).toBe('PR007');

    await waitFor(() => {

      expect(window.alert)
        .toHaveBeenCalledWith(
          'Producto agregado correctamente.'
        );
    });
  });

  it('debe rechazar códigos duplicados', async () => {

    await montar();

    cambiar('codigo', 'PR001');
    cambiar('nombre', 'Producto duplicado');
    cambiar('material', 'Pino');
    cambiar('imagen', 'duplicado.jpg');

    fireEvent.submit(
      document.querySelector('form')
    );

    expect(window.alert)
      .toHaveBeenCalledWith(
        'Ya existe un producto con ese código.'
      );

    expect(
      solicitudes('POST').length
    ).toBe(0);
  });

  it('debe cargar los datos al editar', async () => {

    await montar();

    fireEvent.click(
      botonProducto('PR001', /editar/i)
    );

    expect(
      screen.getByText('Editar producto')
    ).toBeTruthy();

    expect(
      document.querySelector('[name="codigo"]').disabled
    ).toBe(true);

    expect(
      document.querySelector('[name="nombre"]').value
    ).toBe('Mesa de comedor 6 puestos');
  });

  it('debe actualizar un producto mediante PUT', async () => {

    await montar();

    fireEvent.click(
      botonProducto('PR001', /editar/i)
    );

    cambiar('precio', '260000');

    fireEvent.click(
      screen.getByRole('button', {
        name: /guardar cambios/i
      })
    );

    const precioEsperado =
      `$${Number(260000).toLocaleString('es-CL')}`;

    expect(
      await screen.findByText(precioEsperado)
    ).toBeTruthy();

    expect(
      solicitudes('PUT').length
    ).toBe(1);

    const [url, opciones] =
      solicitudes('PUT')[0];

    expect(String(url))
      .toMatch(/\/products\/PR001$/);

    expect(
      JSON.parse(opciones.body).precio
    ).toBe(260000);

    await waitFor(() => {

      expect(window.alert)
        .toHaveBeenCalledWith(
          'Producto actualizado correctamente.'
        );
    });
  });

  it('debe cancelar la edición', async () => {

    await montar();

    fireEvent.click(
      botonProducto('PR001', /editar/i)
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: /cancelar/i
      })
    );

    expect(
      document.querySelector('[name="codigo"]').value
    ).toBe('');

    expect(
      document.querySelector('[name="nombre"]').value
    ).toBe('');

    expect(
      solicitudes('PUT').length
    ).toBe(0);
  });

  it('debe eliminar un producto mediante DELETE', async () => {

    await montar();

    fireEvent.click(
      botonProducto('PR001', /eliminar/i)
    );

    await waitFor(() => {

      expect(
        screen.queryByText('PR001')
      ).toBeNull();
    });

    expect(window.confirm)
      .toHaveBeenCalledWith(
        '¿Deseas eliminar el producto PR001?'
      );

    expect(
      solicitudes('DELETE').length
    ).toBe(1);

    expect(
      String(solicitudes('DELETE')[0][0])
    ).toMatch(/\/products\/PR001$/);
  });

  it('no debe eliminar si se cancela la acción', async () => {

    await montar();

    window.confirm.mockReturnValue(false);

    fireEvent.click(
      botonProducto('PR001', /eliminar/i)
    );

    expect(
      screen.getByText('PR001')
    ).toBeTruthy();

    expect(
      solicitudes('DELETE').length
    ).toBe(0);
  });

  it('debe mostrar una alerta de stock crítico', async () => {

    productos[0].stock = 3;

    await montar();

    expect(
      screen.getByText('Alerta de stock crítico')
    ).toBeTruthy();
  });

  it('debe rechazar cantidades negativas', async () => {

    await montar();

    cambiar('codigo', 'PR008');
    cambiar('nombre', 'Mesa de prueba');
    cambiar('material', 'Pino');
    cambiar('imagen', 'mesa.jpg');
    cambiar('stock', '-5');

    fireEvent.submit(
      document.querySelector('form')
    );

    expect(window.alert)
      .toHaveBeenCalledWith(
        'Completa todos los campos correctamente.'
      );

    expect(
      solicitudes('POST').length
    ).toBe(0);
  });

  it('debe mostrar errores de la API', async () => {

    fetchMock.mockImplementation(async () =>
      respuesta(
        { message: 'Error al consultar productos' },
        500
      )
    );

    render(
      <MemoryRouter>
        <ProductosAdmin />
      </MemoryRouter>
    );

    expect(
      (await screen.findByRole('alert')).textContent
    ).toContain('Error al consultar productos');
  });

});