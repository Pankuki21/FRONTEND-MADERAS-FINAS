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

import ProductoDetalle from '../../src/pages/ProductoDetalle';

import {
  guardarCatalogoProductos
} from '../../src/data/mockData';

describe('Detalle de productos - Maderas Finas', () => {

  const productos = [
    {
      codigo: 'PR001',
      nombre: 'Mesa de comedor',
      categoria: 'Muebles',
      material: 'Madera de roble',
      precio: 250000,
      stock: 25,
      stockCritico: 5,
      tiempo: 8,
      imagen: 'mesa-comedor.jpg'
    },
    {
      codigo: 'PR003',
      nombre: 'Escritorio ejecutivo',
      categoria: 'Oficina',
      material: 'Madera de nogal',
      precio: 380000,
      stock: 15,
      stockCritico: 3,
      tiempo: 10,
      imagen: 'escritorio-ejecutivo.jpg'
    }
  ];

  beforeEach(() => {

    localStorage.clear();

    guardarCatalogoProductos(productos);
  });

  afterEach(() => {

    cleanup();

    localStorage.clear();
  });

  const montar = (codigo = 'PR003') => {

    render(
      <MemoryRouter
        initialEntries={[
          `/productos/${codigo}`
        ]}
      >

        <Routes>

          <Route
            path="/productos/:codigo"
            element={<ProductoDetalle />}
          />

        </Routes>

      </MemoryRouter>
    );
  };

  it('debe mostrar el nombre del producto seleccionado', () => {

    montar();

    expect(
      screen.getByRole('heading', {
        name: 'Escritorio ejecutivo'
      })
    ).toBeTruthy();
  });

  it('debe mostrar el código identificador', () => {

    montar();

    expect(
      screen.getByText('Código PR003')
    ).toBeTruthy();
  });

  it('debe mostrar la categoría del producto', () => {

    montar();

    expect(
      screen.getByText('Oficina')
    ).toBeTruthy();
  });

  it('debe mostrar el material de fabricación', () => {

    montar();

    expect(
      screen.getByText('Material')
    ).toBeTruthy();

    expect(
      screen.getByText('Madera de nogal')
    ).toBeTruthy();
  });

  it('debe mostrar el tiempo de fabricación', () => {

    montar();

    expect(
      screen.getByText('Tiempo de fabricación')
    ).toBeTruthy();

    expect(
      screen.getByText('10 días')
    ).toBeTruthy();
  });

  it('debe mostrar las unidades disponibles', () => {

    montar();

    expect(
      screen.getByText('Disponibilidad')
    ).toBeTruthy();

    expect(
      screen.getByText('15 unidades')
    ).toBeTruthy();
  });

  it('debe mostrar el precio del producto', () => {

    montar();

    const precio = '$' +
      Number(380000).toLocaleString('cl-CL');

    expect(
      screen.getByText(precio)
    ).toBeTruthy();
  });

  it('debe mostrar la imagen correspondiente', () => {

    montar();

    const imagen = screen.getByRole('img', {
      name: 'Escritorio ejecutivo'
    });

    expect(
      imagen.getAttribute('src')
    ).toBe(
      '/img/productos/escritorio-ejecutivo.jpg'
    );
  });

  it('debe permitir regresar al catálogo', () => {

    montar();

    expect(
      screen.getByRole('link', {
        name: /volver al catálogo/i
      }).getAttribute('href')
    ).toBe('/productos');
  });

  it('debe mostrar el producto correspondiente a la ruta', () => {

    montar('PR001');

    expect(
      screen.getByRole('heading', {
        name: 'Mesa de comedor'
      })
    ).toBeTruthy();

    expect(
      screen.queryByRole('heading', {
        name: 'Escritorio ejecutivo'
      })
    ).toBeNull();
  });

  it('debe reconocer códigos escritos en minúsculas', () => {

    montar('pr003');

    expect(
      screen.getByRole('heading', {
        name: 'Escritorio ejecutivo'
      })
    ).toBeTruthy();

    expect(
      screen.getByText('Código PR003')
    ).toBeTruthy();
  });

  it('debe informar cuando el producto no existe', () => {

    montar('PR999');

    expect(
      screen.getByRole('status').textContent
    ).toContain(
      'No encontramos ese producto.'
    );

    expect(
      screen.getByRole('link', {
        name: /volver al catálogo/i
      }).getAttribute('href')
    ).toBe('/productos');

    expect(
      screen.queryByRole('img')
    ).toBeNull();
  });

});