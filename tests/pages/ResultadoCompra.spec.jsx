import React from 'react';

import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach
} from 'vitest';

import {
  render,
  screen,
  cleanup
} from '@testing-library/react';

import {
  MemoryRouter,
  Route,
  Routes
} from 'react-router-dom';

import ResultadoCompra from '../../src/pages/ResultadoCompra';

describe('Resultado de compra - Maderas Finas', () => {

  const compra = {
    estado: 'exitosa',
    numero: 'PED-100',
    fecha: '2026-12-04T12:00:00Z',
    nombre: 'Ana',
    apellidos: 'Perez',
    email: 'ana.prueba@gmail.com',
    direccion: 'Calle de prueba 123',
    piso: 'Departamento 302',
    region: 'Región Metropolitana de Santiago',
    comuna: 'Santiago',
    indicaciones: 'Entregar en recepción',
    articulos: [
      {
        codigo: 'PR001',
        nombre: 'Mesa de comedor',
        imagen: 'mesa-comedor.jpg',
        precio: 250000,
        cantidad: 2
      }
    ],
    subtotal: 500000,
    total: 500000
  };

  beforeEach(() => {

    localStorage.clear();
  });

  afterEach(() => {

    cleanup();

    localStorage.clear();
  });

  const guardarResultado = (datos = compra) => {

    localStorage.setItem(
      'resultado_ultima_compra',
      JSON.stringify(datos)
    );
  };

  const montar = (estado = 'exitosa') => {

    render(
      <MemoryRouter
        initialEntries={[
          `/resultado-pago/${estado}`
        ]}
      >

        <Routes>

          <Route
            path="/resultado-pago/:estado"
            element={<ResultadoCompra />}
          />

        </Routes>

      </MemoryRouter>
    );
  };

  it('debe informar si no existe una compra', () => {

    montar();

    expect(
      screen.getByText(
        'No hay un resultado de compra para mostrar'
      )
    ).toBeTruthy();

    expect(
      screen.getByRole('link', {
        name: 'Volver a productos'
      }).getAttribute('href')
    ).toBe('/productos');
  });

  it('debe mostrar una compra exitosa', () => {

    guardarResultado();

    montar();

    expect(
      screen.getByRole('heading', {
        name: 'Se ha realizado la compra.'
      })
    ).toBeTruthy();
  });

  it('debe mostrar el número del pedido', () => {

    guardarResultado();

    montar();

    expect(
      screen.getByText('Nro. PED-100')
    ).toBeTruthy();
  });

  it('debe mostrar los datos del cliente', () => {

    guardarResultado();

    montar();

    expect(
      screen.getByText(compra.nombre)
    ).toBeTruthy();

    expect(
      screen.getByText(compra.apellidos)
    ).toBeTruthy();

    expect(
      screen.getByText(compra.email)
    ).toBeTruthy();
  });

  it('debe mostrar la información de despacho', () => {

    guardarResultado();

    montar();

    expect(
      screen.getByText(compra.direccion)
    ).toBeTruthy();

    expect(
      screen.getByText(compra.region)
    ).toBeTruthy();

    expect(
      screen.getByText(compra.comuna)
    ).toBeTruthy();

    expect(
      screen.getByText(compra.piso)
    ).toBeTruthy();

    expect(
      screen.getByText(compra.indicaciones)
    ).toBeTruthy();
  });

  it('debe mostrar el detalle de productos', () => {

    guardarResultado();

    montar();

    expect(
      screen.getByText('Mesa de comedor')
    ).toBeTruthy();

    expect(
      screen.getByRole('img', {
        name: 'Mesa de comedor'
      })
    ).toBeTruthy();

    expect(
      screen.getByRole('table')
    ).toBeTruthy();

    expect(
      screen.getByText('2')
    ).toBeTruthy();
  });

  it('debe mostrar el total correcto', () => {

    guardarResultado();

    montar();

    const total = '$' +
      Number(500000).toLocaleString('es-CL');

    expect(
      screen.getByText('Total pagado')
    ).toBeTruthy();

    expect(
      screen.getAllByText(total).length
    ).toBe(2);
  });

  it('debe ofrecer el comprobante PDF si la compra es exitosa', () => {

    guardarResultado();

    montar();

    expect(
      screen.getByRole('button', {
        name: /descargar comprobante en pdf/i
      })
    ).toBeTruthy();

    expect(
      screen.getByRole('link', {
        name: 'Seguir comprando'
      }).getAttribute('href')
    ).toBe('/productos');
  });

  it('debe permitir reintentar una compra fallida', () => {

    guardarResultado({
      ...compra,
      estado: 'fallida',
      motivoFallo: 'Stock insuficiente'
    });

    montar('fallida');

    expect(
      screen.getByRole('heading', {
        name: 'No se pudo realizar el pago.'
      })
    ).toBeTruthy();

    expect(
      screen.getByRole('status').textContent
    ).toContain('Stock insuficiente');

    expect(
      screen.getByRole('link', {
        name: 'Volver a realizar el pago'
      }).getAttribute('href')
    ).toBe('/checkout');

    expect(
      screen.getByRole('link', {
        name: 'Revisar carrito'
      }).getAttribute('href')
    ).toBe('/carrito');

    expect(
      screen.queryByRole('button', {
        name: /descargar comprobante en pdf/i
      })
    ).toBeNull();
  });

  it('debe rechazar estados que no coincidan con la compra', () => {

    guardarResultado();

    montar('fallida');

    expect(
      screen.getByText(
        'No hay un resultado de compra para mostrar'
      )
    ).toBeTruthy();
  });

});