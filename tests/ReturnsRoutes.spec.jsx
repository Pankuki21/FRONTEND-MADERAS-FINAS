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
  cleanup
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';

import { RutasApp } from '../src/App';

describe('Rutas de devoluciones - Maderas Finas', () => {

  const administrador = {
    id: 1,
    nombre: 'Ana',
    tipo: 'Admin'
  };

  const vendedor = {
    id: 2,
    nombre: 'Pedro',
    tipo: 'Vendedor'
  };

  const cliente = {
    id: 3,
    nombre: 'Maria',
    tipo: 'Cliente'
  };

  const RUTA = '/admin/devoluciones';

  let fetchMock;

  beforeEach(() => {

    localStorage.clear();

    fetchMock = vi.spyOn(globalThis, 'fetch')

      .mockImplementation(async () =>

        new Response(
          JSON.stringify([]),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json'
            }
          }
        )

      );

  });

  afterEach(() => {

    cleanup();

    localStorage.clear();

    vi.restoreAllMocks();

  });

  // MONTAR APLICACION

  const montar = (
    ruta,
    usuarioActual = null
  ) => {

    return render(

      <MemoryRouter initialEntries={[ruta]}>

        <RutasApp

          usuarioActual={usuarioActual}

          iniciarSesion={vi.fn()}

          carrito={[]}

          setCarrito={vi.fn()}

        />

      </MemoryRouter>

    );

  };

  // COMPROBAR SOLICITUDES API

  const solicitudesDevoluciones = () =>

    fetchMock.mock.calls.filter(

      ([url]) =>

        String(url).includes('/api/v1/t8p2/returns')

    );

  // COMPROBAR PANTALLA DE DEVOLUCIONES

  const comprobarPantalla = async () => {

    expect(

      screen.getByRole('heading', {

        name: 'Devoluciones de productos',

        level: 1

      })

    ).toBeTruthy();

    await screen.findByText(

      'Devoluciones registradas',

      { exact: true }

    );

  };

  // COMPROBAR ACCESO BLOQUEADO

  const comprobarBloqueo = () => {

    expect(

      screen.queryByRole('heading', {

        name: 'Devoluciones de productos'

      })

    ).toBeNull();

    expect(

      solicitudesDevoluciones().length

    ).toBe(0);

  };

  // PRUEBA 01: ADMINISTRADOR AUTORIZADO

  it('debe permitir al administrador gestionar devoluciones', async () => {

    montar(RUTA, administrador);

    await comprobarPantalla();

    expect(

      solicitudesDevoluciones().length

    ).toBe(1);

  });

  // PRUEBA 02: VISITANTE SIN SESION

  it('debe exigir autenticacion para acceder a devoluciones', () => {

    montar(RUTA);

    expect(

      screen.getByRole('button', {

        name: /iniciar sesión/i

      })

    ).toBeTruthy();

    comprobarBloqueo();

  });

  // PRUEBA 03: VENDEDOR SIN PERMISOS

  it('debe impedir al vendedor gestionar devoluciones', () => {

    montar(RUTA, vendedor);

    expect(

      screen.getByRole('heading', {

        name: 'Maderas Finas',

        level: 1

      })

    ).toBeTruthy();

    comprobarBloqueo();

  });

  // PRUEBA 04: CLIENTE SIN PERMISOS

  it('debe impedir al cliente gestionar devoluciones', () => {

    montar(RUTA, cliente);

    expect(

      screen.getByRole('heading', {

        name: 'Maderas Finas',

        level: 1

      })

    ).toBeTruthy();

    comprobarBloqueo();

  });

  // PRUEBA 05: NAVEGACION DESDE PANEL ADMIN

  it('debe permitir navegar a devoluciones desde el panel administrativo', async () => {

    montar('/admin', administrador);

    expect(

      screen.getByRole('heading', {

        name: 'Panel de administración'

      })

    ).toBeTruthy();

    const enlace = screen.getByRole('link', {

      name: 'Gestionar devoluciones'

    });

    expect(

      enlace.getAttribute('href')

    ).toBe(RUTA);

    fireEvent.click(enlace);

    await comprobarPantalla();

    expect(

      solicitudesDevoluciones().length

    ).toBe(1);

  });

});
