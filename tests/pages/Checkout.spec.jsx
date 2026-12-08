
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
  cleanup
} from '@testing-library/react';

import {
  MemoryRouter,
  Route,
  Routes
} from 'react-router-dom';

import Checkout from '../../src/pages/Checkout';

import {
  guardarCatalogoProductos,
  guardarCarrito,
  obtenerCarrito,
  obtenerProductos
} from '../../src/data/mockData';

describe('Checkout - Maderas Finas', () => {

  const producto = {
    codigo: 'PR001',
    nombre: 'Mesa de comedor 6 puestos',
    categoria: 'Muebles',
    material: 'Roble',
    precio: 250000,
    stock: 25,
    stockCritico: 5,
    tiempo: 8,
    imagen: 'mesa-comedor.jpg'
  };

  const carrito = [
    {
      codigo: 'PR001',
      cantidad: 1
    }
  ];

  const usuario = {
    nombre: 'Ana',
    apellidos: 'Perez',
    email: 'ana.prueba@gmail.com',
    telefono: '+56912345678',
    region: 'Región Metropolitana de Santiago',
    comuna: 'Santiago',
    direccion: 'Calle de prueba 123'
  };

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

    guardarCatalogoProductos([producto]);

    guardarCarrito(carrito);

    setCarrito = vi.fn();

    fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockImplementation(async (url, opciones = {}) => {

        const ruta = String(url);
        const metodo = opciones.method || 'GET';

        if (
          ruta.endsWith('/orders') &&
          metodo === 'POST'
        ) {

          return respuesta(
            {
              id: 'PED-100',
              creadoEn: '2026-12-04T12:00:00Z',
              total: 250000,
              estado: 'Pendiente'
            },
            201
          );
        }

        if (
          ruta.endsWith('/shipments') &&
          metodo === 'POST'
        ) {
          return respuesta(
            {
              id: 'DES-55',
              ventaId: 'PED-100',
              estado: 'Preparando'
            },
            201
          );
        }

        if (
          ruta.endsWith('/products') &&
          metodo === 'GET'
        ) {

          return respuesta([
            {
              ...producto,
              stock: 24
            }
          ]);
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

  const montar = ({
    items = carrito,
    cliente = undefined,
    ruta = '/checkout'
  } = {}) => {

    render(
      <MemoryRouter initialEntries={[ruta]}>

        <Routes>

          <Route
            path="/checkout"
            element={
              <Checkout
                carrito={items}
                setCarrito={setCarrito}
                usuarioActual={cliente}
              />
            }
          />

          <Route
            path="/resultado-pago/:estado"
            element={
              <h1>Resultado guardado</h1>
            }
          />

        </Routes>

      </MemoryRouter>
    );
  };

  const cambiar = (campo, valor) => {

    fireEvent.change(
      document.querySelector(`[name="${campo}"]`),
      {
        target: { value: valor }
      }
    );
  };

  const completarFormulario = () => {

    cambiar('nombre', usuario.nombre);

    cambiar('apellidos', usuario.apellidos);

    cambiar('email', usuario.email);

    cambiar('direccion', usuario.direccion);

    cambiar('region', usuario.region);

    cambiar('comuna', usuario.comuna);
  };

  const confirmarCompra = () => {

    fireEvent.submit(
      document.querySelector('form')
    );
  };

  const solicitudesPost = () =>
    fetchMock.mock.calls.filter(
      ([url, opciones]) =>
        opciones?.method === 'POST'
    );

  const obtenerResultado = () =>
    JSON.parse(
      localStorage.getItem(
        'resultado_ultima_compra'
      )
    );

  it('debe avisar si el carrito está vacío', () => {

    montar({ items: [] });

    expect(
      screen.getByText(
        'No tienes productos para confirmar'
      )
    ).toBeTruthy();

    expect(
      screen.getByRole('link', {
        name: 'Ver productos'
      }).getAttribute('href')
    ).toBe('/productos');
  });

  // PRUEBA 2: Renderizado

  it('debe mostrar el formulario de compra', () => {

    montar();

    expect(
      screen.getByRole('heading', {
        name: 'Checkout'
      })
    ).toBeTruthy();

    expect(
      screen.getByText(producto.nombre)
    ).toBeTruthy();
  });

  it('debe rechazar datos incompletos', () => {

    montar();

    confirmarCompra();

    expect(
      screen.getByRole('alert').textContent
    ).toContain('nombre válido');

    expect(
      solicitudesPost().length
    ).toBe(0);
  });

  it('debe rechazar apellidos vacíos', () => {

    montar();

    completarFormulario();

    cambiar('apellidos', '');

    confirmarCompra();

    expect(
      screen.getByRole('alert').textContent
    ).toContain('apellidos válidos');

    expect(
      solicitudesPost().length
    ).toBe(0);
  });

  it('debe rechazar un correo inválido', () => {

    montar();

    completarFormulario();

    cambiar('email', 'correo-invalido');

    confirmarCompra();

    expect(
      screen.getByRole('alert').textContent
    ).toContain('correo electrónico válido');

    expect(
      solicitudesPost().length
    ).toBe(0);
  });

  it('debe rechazar una dirección inválida', () => {

    montar();

    completarFormulario();

    cambiar('direccion', '123');

    confirmarCompra();

    expect(
      screen.getByRole('alert').textContent
    ).toContain('dirección válida');
  });

  it('debe completar los datos del cliente registrado', () => {

    montar({
      cliente: usuario
    });

    expect(
      document.querySelector('[name="nombre"]').value
    ).toBe(usuario.nombre);

    expect(
      document.querySelector('[name="email"]').value
    ).toBe(usuario.email);

    expect(
      document.querySelector('[name="direccion"]').value
    ).toBe(usuario.direccion);
  });

  it('debe mostrar el total correcto de la compra', () => {

    montar({
      items: [
        {
          codigo: 'PR001',
          cantidad: 2
        }
      ]
    });

    const total = '$' +
      Number(500000).toLocaleString('es-CL');

    expect(
      screen.getByRole('button', {
        name: `Pagar ahora ${total}`
      })
    ).toBeTruthy();
  });

  it('debe registrar una compra válida mediante la API', async () => {

    montar();

    completarFormulario();

    confirmarCompra();

    expect(
      await screen.findByText('Resultado guardado')
    ).toBeTruthy();

    expect(
      solicitudesPost().length
    ).toBe(2);

    const [url, opciones] =
      solicitudesPost()[0];

    const datos = JSON.parse(opciones.body);

    expect(
      String(url)
    ).toMatch(/\/orders$/);

    expect(
      datos.cliente
    ).toBe('Ana Perez');

    expect(
      datos.email
    ).toBe(usuario.email);

    expect(datos.direccion).toBe(usuario.direccion);
    expect(datos.region).toBe(usuario.region);
    expect(datos.comuna).toBe(usuario.comuna);

    expect(
      datos.articulos
    ).toEqual([
      {
        codigo: 'PR001',
        cantidad: 1
      }
    ]);

    const [urlDespacho, opcionesDespacho] = solicitudesPost()[1];
    const datosDespacho = JSON.parse(opcionesDespacho.body);

    expect(String(urlDespacho)).toMatch(/\/shipments$/);
    expect(datosDespacho.ventaId).toBe('PED-100');
    expect(datosDespacho.direccion).toBe(usuario.direccion);
    expect(datosDespacho.region).toBe(usuario.region);
    expect(datosDespacho.comuna).toBe(usuario.comuna);

    expect(
      obtenerResultado().estado
    ).toBe('exitosa');

    expect(
      obtenerResultado().numero
    ).toBe('PED-100');

    expect(
      obtenerResultado().total
    ).toBe(250000);

    expect(obtenerResultado().despachoId).toBe('DES-55');

    expect(setCarrito)
      .toHaveBeenCalledWith([]);

    expect(
      obtenerCarrito()
    ).toEqual([]);

    expect(
      obtenerProductos()[0].stock
    ).toBe(24);
  });

  it('debe impedir el pedido si no hay stock suficiente', async () => {

    montar({
      items: [
        {
          codigo: 'PR001',
          cantidad: 30
        }
      ]
    });

    completarFormulario();

    confirmarCompra();

    expect(
      await screen.findByText('Resultado guardado')
    ).toBeTruthy();

    expect(
      obtenerResultado().estado
    ).toBe('fallida');

    expect(
      obtenerResultado().motivoFallo
    ).toContain('stock suficiente');

    expect(
      solicitudesPost().length
    ).toBe(0);

    expect(setCarrito)
      .not.toHaveBeenCalled();
  });

  it('debe conservar el carrito si el pago falla', async () => {

    montar({
      ruta: '/checkout?pago=fallido'
    });

    completarFormulario();

    confirmarCompra();

    expect(
      await screen.findByText('Resultado guardado')
    ).toBeTruthy();

    expect(
      obtenerResultado().estado
    ).toBe('fallida');

    expect(
      obtenerCarrito()
    ).toEqual(carrito);

    expect(
      localStorage.getItem('checkout_pendiente')
    ).not.toBeNull();

    expect(
      solicitudesPost().length
    ).toBe(0);
  });

  it('debe informar si el backend no registra el pedido', async () => {

    fetchMock.mockImplementation(async () =>
      respuesta(
        {
          message: 'Error del servidor'
        },
        500
      )
    );

    montar();

    completarFormulario();

    confirmarCompra();

    expect(
      (await screen.findByRole('alert')).textContent
    ).toContain(
      'No se pudo guardar el resultado de la compra'
    );

    expect(setCarrito)
      .not.toHaveBeenCalled();

    expect(
      obtenerCarrito()
    ).toEqual(carrito);

    expect(
      obtenerResultado()
    ).toBeNull();
  });

});
