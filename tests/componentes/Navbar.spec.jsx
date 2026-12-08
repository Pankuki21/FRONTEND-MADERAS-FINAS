import React from 'react';

import {
  describe,
  it,
  expect,
  afterEach,
  vi
} from 'vitest';

import {
  render,
  screen,
  fireEvent,
  cleanup
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';

import Navbar from '../../src/components/Navbar';

describe('Navbar - Maderas Finas', () => {

  afterEach(() => {

    cleanup();

    vi.restoreAllMocks();
  });

  const montar = ({
    usuarioActual = null,
    cantidadCarrito = 0,
    cerrarSesion = vi.fn()
  } = {}) => {

    render(
      <MemoryRouter>

        <Navbar
          usuarioActual={usuarioActual}
          cantidadCarrito={cantidadCarrito}
          cerrarSesion={cerrarSesion}
        />

      </MemoryRouter>
    );

    return cerrarSesion;
  };

  it('debe mostrar el nombre de la tienda', () => {

    montar();

    expect(
      screen.getByText('Maderas Finas')
    ).toBeTruthy();
  });

  it('debe mostrar el logotipo de la empresa', () => {

    montar();

    expect(
      screen.getByRole('img', {
        name: 'Marca Maderas Finas'
      }).getAttribute('src')
    ).toBe('/img/logo/logo.jpg');
  });

  it('debe mostrar los enlaces públicos', () => {

    montar();

    const enlaces = [
      ['Home', '/'],
      ['Productos', '/productos'],
      ['Categorías', '/categorias'],
      ['Ofertas', '/ofertas']
    ];

    enlaces.forEach(([nombre, ruta]) => {

      expect(
        screen.getByRole('link', {
          name: nombre
        }).getAttribute('href')
      ).toBe(ruta);
    });
  });

  it('debe mostrar el acceso al inicio de sesión', () => {

    montar();

    expect(
      screen.getByRole('link', {
        name: 'Iniciar Sesión'
      }).getAttribute('href')
    ).toBe('/login');
  });

  it('debe mostrar el acceso al registro', () => {

    montar();

    expect(
      screen.getByRole('link', {
        name: 'Registrarse'
      }).getAttribute('href')
    ).toBe('/registro');
  });

  it('debe mostrar la cantidad de productos del carrito', () => {

    montar({
      cantidadCarrito: 3
    });

    expect(
      screen.getByText('3')
    ).toBeTruthy();

    expect(
      screen.getByRole('link', {
        name: /carrito/i
      }).getAttribute('href')
    ).toBe('/carrito');
  });

  it('debe mostrar las opciones del administrador', () => {

    montar({
      usuarioActual: {
        nombre: 'Ana',
        tipo: 'Admin'
      }
    });

    expect(
      screen.getByRole('link', {
        name: 'Administración'
      }).getAttribute('href')
    ).toBe('/admin');

    expect(
      screen.getByText('Administrador')
    ).toBeTruthy();

    expect(
      screen.getByRole('link', {
        name: 'Volver a la tienda'
      }).getAttribute('href')
    ).toBe('/');

    expect(
      screen.queryByRole('link', {
        name: 'Productos'
      })
    ).toBeNull();

    expect(
      screen.queryByRole('link', {
        name: 'Categorías'
      })
    ).toBeNull();

    expect(
      screen.queryByRole('link', {
        name: 'Ofertas'
      })
    ).toBeNull();

    expect(
      screen.queryByRole('link', {
        name: /carrito/i
      })
    ).toBeNull();
  });

  it('debe mostrar las opciones del vendedor', () => {

    montar({
      usuarioActual: {
        nombre: 'Pedro',
        tipo: 'Vendedor'
      }
    });

    expect(
      screen.getByRole('link', {
        name: 'Pedidos'
      }).getAttribute('href')
    ).toBe('/pedidos');

    expect(
      screen.getByText('Vendedor')
    ).toBeTruthy();

    expect(
      screen.getByRole('link', {
        name: 'Volver a la tienda'
      })
    ).toBeTruthy();

    expect(
      screen.queryByRole('link', {
        name: 'Administración'
      })
    ).toBeNull();

    expect(
      screen.queryByRole('link', {
        name: 'Productos'
      })
    ).toBeNull();

    expect(
      screen.queryByRole('link', {
        name: /carrito/i
      })
    ).toBeNull();
  });

  it('debe mostrar las opciones del cliente', () => {

    montar({
      usuarioActual: {
        nombre: 'Ana',
        tipo: 'Cliente'
      },
      cantidadCarrito: 2
    });

    expect(
      screen.getByText('Cliente')
    ).toBeTruthy();

    expect(
      screen.getByRole('link', {
        name: 'Productos'
      })
    ).toBeTruthy();

    expect(
      screen.getByRole('link', {
        name: /carrito/i
      })
    ).toBeTruthy();

    expect(
      screen.queryByRole('link', {
        name: 'Administración'
      })
    ).toBeNull();

    expect(
      screen.queryByRole('link', {
        name: 'Pedidos'
      })
    ).toBeNull();
  });

  it('debe mostrar el nombre del usuario autenticado', () => {

    montar({
      usuarioActual: {
        nombre: 'Ana Maria',
        tipo: 'Cliente'
      }
    });

    expect(
      screen.getByText('Ana')
    ).toBeTruthy();

    expect(
      screen.queryByRole('link', {
        name: 'Iniciar Sesión'
      })
    ).toBeNull();

    expect(
      screen.queryByRole('link', {
        name: 'Registrarse'
      })
    ).toBeNull();
  });

  it('debe permitir cerrar la sesión', () => {

    const cerrarSesion = montar({
      usuarioActual: {
        nombre: 'Ana',
        tipo: 'Cliente'
      }
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Cerrar sesión'
      })
    );

    expect(cerrarSesion)
      .toHaveBeenCalledTimes(1);
  });

  it('debe reconocer roles con espacios y mayúsculas', () => {

    montar({
      usuarioActual: {
        nombre: 'Ana',
        tipo: ' ADMIN '
      }
    });

    expect(
      screen.getByText('Administrador')
    ).toBeTruthy();

    expect(
      screen.getByRole('link', {
        name: 'Administración'
      })
    ).toBeTruthy();

    expect(
      screen.queryByRole('link', {
        name: /carrito/i
      })
    ).toBeNull();
  });

});