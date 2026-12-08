import React from 'react';

import {
  describe,
  it,
  expect,
  afterEach
} from 'vitest';

import {
  render,
  screen,
  within,
  cleanup
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';

import Footer from '../../src/components/Footer';

describe('Footer - Maderas Finas', () => {

  afterEach(() => {

    cleanup();
  });

  const montar = (usuarioActual = null) => {

    render(
      <MemoryRouter>

        <Footer
          usuarioActual={usuarioActual}
        />

      </MemoryRouter>
    );
  };

  const obtenerNavegacion = () =>
    screen.getByRole('navigation', {
      name: 'Navegación del pie de página'
    });

  it('debe mostrar el pie de página', () => {

    montar();

    expect(
      screen.getByRole('contentinfo')
    ).toBeTruthy();
  });

  it('debe mostrar el nombre de la empresa', () => {

    montar();

    expect(
      screen.getByText(/Maderas Finas/i)
    ).toBeTruthy();
  });

  it('debe mostrar los derechos de autor', () => {

    montar();

    expect(
      screen.getByText(
        /© \d{4} Maderas Finas/
      )
    ).toBeTruthy();
  });

  it('debe mostrar los enlaces del pie de página', () => {

    montar();

    const navegacion = obtenerNavegacion();

    const enlaces = [
      'Inicio',
      'Nosotros',
      'Productos',
      'Blog',
      'Contacto'
    ];

    enlaces.forEach(nombre => {

      expect(
        within(navegacion).getByRole('link', {
          name: nombre
        })
      ).toBeTruthy();
    });
  });

  it('debe dirigir a las rutas correspondientes', () => {

    montar();

    const navegacion = obtenerNavegacion();

    const enlaces = [
      ['Inicio', '/'],
      ['Nosotros', '/#nosotros'],
      ['Productos', '/productos'],
      ['Blog', '/#blog'],
      ['Contacto', '/#contacto']
    ];

    enlaces.forEach(([nombre, ruta]) => {

      expect(
        within(navegacion).getByRole('link', {
          name: nombre
        }).getAttribute('href')
      ).toBe(ruta);
    });
  });

  it('debe mostrar los enlaces para clientes', () => {

    montar({
      nombre: 'Ana',
      tipo: 'Cliente'
    });

    expect(
      obtenerNavegacion()
    ).toBeTruthy();

    expect(
      screen.getAllByRole('link').length
    ).toBe(5);
  });

  it('debe ocultar los enlaces al administrador', () => {

    montar({
      nombre: 'Ana',
      tipo: 'Admin'
    });

    expect(
      screen.queryByRole('navigation', {
        name: 'Navegación del pie de página'
      })
    ).toBeNull();

    expect(
      screen.queryAllByRole('link').length
    ).toBe(0);

    expect(
      screen.getByText(/Maderas Finas/i)
    ).toBeTruthy();
  });

  it('debe ocultar los enlaces al vendedor', () => {

    montar({
      nombre: 'Pedro',
      tipo: 'Vendedor'
    });

    expect(
      screen.queryByRole('navigation')
    ).toBeNull();

    expect(
      screen.queryAllByRole('link').length
    ).toBe(0);
  });

  it('debe reconocer roles con espacios y mayúsculas', () => {

    montar({
      tipo: ' ADMIN '
    });

    expect(
      screen.queryByRole('navigation')
    ).toBeNull();
  });

  it('debe mostrar la navegación a usuarios no autenticados', () => {

    montar(null);

    expect(
      obtenerNavegacion()
    ).toBeTruthy();

    expect(
      screen.getAllByRole('link').length
    ).toBe(5);

    expect(
      screen.getByRole('contentinfo')
    ).toBeTruthy();
  });

});