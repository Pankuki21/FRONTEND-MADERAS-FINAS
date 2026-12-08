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

import { MemoryRouter } from 'react-router-dom';

import Ofertas from '../../src/pages/Ofertas';

import {
  calcularDescuento,
  obtenerOfertas,
  obtenerOfertaPorCodigo
} from '../../src/data/ofertas';

import {
  guardarCatalogoProductos
} from '../../src/data/mockData';

describe('Ofertas - Maderas Finas', () => {

  const productos = [
    {
      codigo: 'PR001',
      nombre: 'Mesa de comedor',
      categoria: 'Muebles',
      material: 'Roble',
      precio: 200000,
      precioAnterior: 250000,
      stock: 10,
      imagen: 'mesa-comedor.jpg'
    },
    {
      codigo: 'PR002',
      nombre: 'Silla de comedor',
      categoria: 'Muebles',
      material: 'Pino',
      precio: 45000,
      precioAnterior: 60000,
      stock: 20,
      imagen: 'silla-comedor.jpg'
    },
    {
      codigo: 'PR003',
      nombre: 'Escritorio ejecutivo',
      categoria: 'Oficina',
      material: 'Nogal',
      precio: 300000,
      precioAnterior: 300000,
      stock: 8,
      imagen: 'escritorio-ejecutivo.jpg'
    },
    {
      codigo: 'PR004',
      nombre: 'Estantería',
      categoria: 'Oficina',
      material: 'Pino',
      precio: 100000,
      precioAnterior: 200000,
      stock: 0,
      imagen: 'estanteria-oficina.jpg'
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
        <Ofertas />
      </MemoryRouter>
    );
  };

  it('debe mostrar la página de ofertas', () => {

    montar();

    expect(
      screen.getByRole('heading', {
        name: 'Ofertas para tu hogar'
      })
    ).toBeTruthy();
  });

  it('debe calcular correctamente el descuento', () => {

    expect(
      calcularDescuento(250000, 200000)
    ).toBe(20);

    expect(
      calcularDescuento(60000, 45000)
    ).toBe(25);
  });

  it('debe rechazar precios anteriores inválidos', () => {

    expect(
      calcularDescuento(0, 10000)
    ).toBe(0);

    expect(
      calcularDescuento(-50000, 10000)
    ).toBe(0);
  });

  it('no debe aplicar descuentos incorrectos', () => {

    expect(
      calcularDescuento(100000, 100000)
    ).toBe(0);

    expect(
      calcularDescuento(100000, 120000)
    ).toBe(0);

    expect(
      calcularDescuento(100000, -5000)
    ).toBe(0);
  });

  it('debe mostrar solamente ofertas válidas', () => {

    montar();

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

  it('debe excluir productos sin stock', () => {

    montar();

    expect(
      screen.queryByText('Estantería')
    ).toBeNull();
  });

  it('debe mostrar enlaces al detalle de productos', () => {

    montar();

    const enlaces = screen.getAllByRole(
      'link',
      {
        name: 'Ver detalle'
      }
    );

    expect(enlaces.length).toBe(2);

    expect(
      enlaces.map(
        enlace => enlace.getAttribute('href')
      )
    ).toContain('/productos/PR001');

    expect(
      enlaces.map(
        enlace => enlace.getAttribute('href')
      )
    ).toContain('/productos/PR002');
  });

  it('debe mostrar los porcentajes de descuento', () => {

    montar();

    expect(
      screen.getByText('-20%')
    ).toBeTruthy();

    expect(
      screen.getByText('-25%')
    ).toBeTruthy();
  });

  it('debe ordenar ofertas de mayor a menor descuento', () => {

    const ofertas = obtenerOfertas();

    expect(ofertas.length).toBe(2);

    expect(ofertas[0].codigo).toBe('PR002');

    expect(ofertas[0].descuento).toBe(25);

    expect(ofertas[1].descuento).toBe(20);
  });

  it('debe buscar una oferta mediante su código', () => {

    const oferta = obtenerOfertaPorCodigo('pr001');

    expect(oferta).not.toBeNull();

    expect(oferta.codigo).toBe('PR001');

    expect(oferta.descuento).toBe(20);
  });

  it('debe devolver null si la oferta no existe', () => {

    expect(
      obtenerOfertaPorCodigo('PR999')
    ).toBeNull();
  });

  // PRUEBA 12: Catálogo sin ofertas

  it('debe mostrar un mensaje si no hay ofertas', () => {

    guardarCatalogoProductos([]);

    montar();

    expect(
      screen.getByText(
        'No hay ofertas disponibles en este momento.'
      )
    ).toBeTruthy();

    expect(
      screen.queryAllByRole('link', {
        name: 'Ver detalle'
      }).length
    ).toBe(0);
  });

});