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
  within,
  cleanup
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';

import Categorias from '../../src/pages/Categorias';

import {
  guardarCatalogoProductos
} from '../../src/data/mockData';

describe('Categorías de productos - Maderas Finas', () => {

  const productos = [
    {
      codigo: 'PR001',
      nombre: 'Mesa de comedor',
      categoria: 'Muebles',
      material: 'Roble',
      tiempo: 8,
      precio: 250000,
      stock: 25,
      stockCritico: 5,
      imagen: 'mesa-comedor.jpg'
    },
    {
      codigo: 'PR002',
      nombre: 'Silla de comedor',
      categoria: 'Muebles',
      material: 'Pino',
      tiempo: 3,
      precio: 65000,
      stock: 3,
      stockCritico: 5,
      imagen: 'silla-comedor.jpg'
    },
    {
      codigo: 'PR003',
      nombre: 'Escritorio ejecutivo',
      categoria: 'Oficina',
      material: 'Nogal',
      tiempo: 10,
      precio: 380000,
      stock: 0,
      stockCritico: 3,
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

  const montar = () => {

    render(
      <MemoryRouter>
        <Categorias />
      </MemoryRouter>
    );
  };

  const tarjetaProducto = nombre =>
    screen.getByRole('heading', {
      name: nombre
    }).closest('article');

  it('debe mostrar el título de categorías', () => {

    montar();

    expect(
      screen.getByRole('heading', {
        name: 'Categorías de Productos'
      })
    ).toBeTruthy();
  });

  it('debe mostrar la categoría Muebles', () => {

    montar();

    expect(
      screen.getByRole('heading', {
        name: 'Muebles',
        level: 2
      })
    ).toBeTruthy();
  });

  it('debe mostrar la categoría Oficina', () => {

    montar();

    expect(
      screen.getByRole('heading', {
        name: 'Oficina',
        level: 2
      })
    ).toBeTruthy();
  });

  it('no debe repetir categorías', () => {

    montar();

    expect(
      screen.getAllByRole('heading', {
        level: 2
      }).length
    ).toBe(2);

    expect(
      screen.getAllByRole('heading', {
        name: 'Muebles'
      }).length
    ).toBe(1);
  });

  it('debe agrupar los productos según su categoría', () => {

    montar();

    const muebles = screen.getByRole(
      'heading',
      {
        name: 'Muebles',
        level: 2
      }
    ).closest('section');

    expect(
      within(muebles).getByText(
        'Mesa de comedor'
      )
    ).toBeTruthy();

    expect(
      within(muebles).getByText(
        'Silla de comedor'
      )
    ).toBeTruthy();

    expect(
      within(muebles).queryByText(
        'Escritorio ejecutivo'
      )
    ).toBeNull();
  });

  it('debe mostrar la cantidad de productos por categoría', () => {

    montar();

    expect(
      screen.getByText(
        '2 productos disponibles en el catálogo'
      )
    ).toBeTruthy();

    expect(
      screen.getByText(
        '1 producto disponible en el catálogo'
      )
    ).toBeTruthy();
  });

  it('debe mostrar el material y tiempo de fabricación', () => {

    montar();

    const tarjeta =
      tarjetaProducto('Mesa de comedor');

    expect(
      within(tarjeta).getByText(
        'Material: Roble'
      )
    ).toBeTruthy();

    expect(
      within(tarjeta).getByText(
        /tiempo de fabricación:\s*8 días/i
      )
    ).toBeTruthy();
  });

  it('debe mostrar el precio en pesos chilenos', () => {

    montar();

    const precio = '$' +
      Number(250000).toLocaleString('es-CL');

    const tarjeta =
      tarjetaProducto('Mesa de comedor');

    expect(
      within(tarjeta).getByText(precio)
    ).toBeTruthy();
  });

  it('debe mostrar el stock disponible', () => {

    montar();

    const tarjeta =
      tarjetaProducto('Mesa de comedor');

    const stock = within(tarjeta).getByText(
      'Stock disponible: 25'
    );

    expect(
      stock.classList.contains('bg-success')
    ).toBe(true);
  });

  it('debe identificar productos con stock crítico', () => {

    montar();

    const tarjeta =
      tarjetaProducto('Silla de comedor');

    const stock = within(tarjeta).getByText(
      'Stock disponible: 3'
    );

    expect(
      stock.classList.contains('bg-warning')
    ).toBe(true);
  });

  it('debe identificar productos agotados', () => {

    montar();

    const tarjeta =
      tarjetaProducto('Escritorio ejecutivo');

    const stock = within(tarjeta).getByText(
      'Producto agotado'
    );

    expect(
      stock.classList.contains('bg-danger')
    ).toBe(true);
  });

  it('debe permitir consultar detalles y manejar un catálogo vacío', () => {

    montar();

    const enlaces = screen.getAllByRole(
      'link',
      {
        name: 'Ver detalle'
      }
    );

    expect(enlaces.length).toBe(3);

    expect(
      enlaces.map(
        enlace => enlace.getAttribute('href')
      )
    ).toEqual([
      '/productos/PR001',
      '/productos/PR002',
      '/productos/PR003'
    ]);

    cleanup();

    guardarCatalogoProductos([]);

    montar();

    expect(
      screen.getByText(
        'No hay productos registrados'
      )
    ).toBeTruthy();

    expect(
      screen.queryAllByRole('article').length
    ).toBe(0);
  });

});