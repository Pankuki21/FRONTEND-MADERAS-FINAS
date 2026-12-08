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

import {
  MemoryRouter,
  Route,
  Routes
} from 'react-router-dom';

import Login from '../../src/pages/Login';

describe('Inicio de sesión - Maderas Finas', () => {

  let setUsuarioActual;
  let fetchMock;
  let usuario;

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

    setUsuarioActual = vi.fn();

    usuario = {
      id: 1,
      nombre: 'Ana',
      apellidos: 'Perez',
      email: 'ana.prueba@gmail.com',
      tipo: 'Cliente'
    };

    fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockImplementation(async (url, opciones = {}) => {

        const ruta = String(url);

        if (
          ruta.endsWith('/auth/login') &&
          opciones.method === 'POST'
        ) {

          const datos = JSON.parse(opciones.body);

          if (
            datos.email === usuario.email &&
            datos.password === 'Prueba1234'
          ) {

            return respuesta({
              usuario
            });
          }

          return respuesta(
            {
              message: 'Credenciales inválidas'
            },
            401
          );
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

  const montar = (usuarioActual = null) => {

    render(
      <MemoryRouter initialEntries={['/login']}>

        <Routes>

          <Route
            path="/login"
            element={
              <Login
                usuarioActual={usuarioActual}
                setUsuarioActual={setUsuarioActual}
              />
            }
          />

          <Route
            path="/"
            element={<h1>Inicio cliente</h1>}
          />

          <Route
            path="/admin"
            element={<h1>Panel administrador</h1>}
          />

          <Route
            path="/pedidos"
            element={<h1>Panel vendedor</h1>}
          />

        </Routes>

      </MemoryRouter>
    );
  };

  const completar = (
    email = usuario.email,
    password = 'Prueba1234'
  ) => {

    fireEvent.change(
      screen.getByLabelText('Correo electrónico'),
      {
        target: { value: email }
      }
    );

    fireEvent.change(
      screen.getByLabelText('Contraseña'),
      {
        target: { value: password }
      }
    );
  };

  const iniciarSesion = () => {

    fireEvent.submit(
      document.querySelector('form')
    );
  };

  it('debe mostrar el formulario de inicio de sesión', () => {

    montar();

    expect(
      screen.getByRole('button', {
        name: 'Iniciar Sesión'
      })
    ).toBeTruthy();
  });

  it('debe mostrar el campo de correo', () => {

    montar();

    expect(
      screen.getByLabelText('Correo electrónico').type
    ).toBe('email');
  });

  it('debe ocultar visualmente la contraseña', () => {

    montar();

    expect(
      screen.getByLabelText('Contraseña').type
    ).toBe('password');
  });

  it('debe permitir ingresar correo y contraseña', () => {

    montar();

    completar();

    expect(
      screen.getByLabelText('Correo electrónico').value
    ).toBe(usuario.email);

    expect(
      screen.getByLabelText('Contraseña').value
    ).toBe('Prueba1234');
  });

  it('debe rechazar credenciales vacías', () => {

    montar();

    iniciarSesion();

    expect(
      screen.getByRole('alert').textContent
    ).toContain(
      'Ingresa un correo válido y tu contraseña'
    );

    expect(fetchMock)
      .not.toHaveBeenCalled();
  });

  it('debe rechazar correos no permitidos', () => {

    montar();

    completar(
      'usuario@correo.cl',
      'Prueba1234'
    );

    iniciarSesion();

    expect(
      screen.getByRole('alert').textContent
    ).toContain('Ingresa un correo válido');

    expect(fetchMock)
      .not.toHaveBeenCalled();
  });

  it('debe iniciar sesión mediante la API REST', async () => {

    montar();

    completar();

    iniciarSesion();

    expect(
      await screen.findByText('Inicio cliente')
    ).toBeTruthy();

    expect(fetchMock)
      .toHaveBeenCalledTimes(1);

    const [url, opciones] =
      fetchMock.mock.calls[0];

    expect(String(url))
      .toMatch(/\/auth\/login$/);

    expect(opciones.method)
      .toBe('POST');

    expect(opciones.credentials)
      .toBe('include');

    expect(
      JSON.parse(opciones.body)
    ).toEqual({
      email: usuario.email,
      password: 'Prueba1234'
    });

    expect(setUsuarioActual)
      .toHaveBeenCalledWith(usuario);
  });

  it('debe redirigir al administrador a su panel', async () => {

    usuario.tipo = 'Admin';

    montar();

    completar();

    iniciarSesion();

    expect(
      await screen.findByText(
        'Panel administrador'
      )
    ).toBeTruthy();
  });

  it('debe redirigir al vendedor al panel de pedidos', async () => {

    usuario.tipo = 'Vendedor';

    montar();

    completar();

    iniciarSesion();

    expect(
      await screen.findByText(
        'Panel vendedor'
      )
    ).toBeTruthy();
  });

  it('debe rechazar credenciales incorrectas', async () => {

    montar();

    completar(
      usuario.email,
      'Incorrecta123'
    );

    iniciarSesion();

    expect(
      (await screen.findByRole('alert')).textContent
    ).toContain('Credenciales inválidas');

    expect(setUsuarioActual)
      .not.toHaveBeenCalled();
  });

  it('debe informar cuando el usuario ya inició sesión', () => {

    montar(usuario);

    expect(
      screen.getByText(
        'Sesión iniciada como Ana.'
      )
    ).toBeTruthy();

    expect(
      screen.queryByRole('button', {
        name: 'Iniciar Sesión'
      })
    ).toBeNull();
  });

  it('debe permitir acceder al registro', () => {

    montar();

    expect(
      screen.getByRole('link', {
        name: 'Regístrate aquí'
      }).getAttribute('href')
    ).toBe('/registro');
  });

});