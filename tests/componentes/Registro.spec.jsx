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

import Registro from '../../src/pages/Registro';

describe('Registro de usuarios - Maderas Finas', () => {

  let setUsuarioActual;
  let fetchMock;

  const datosUsuario = {
    run: '123456785',
    nombre: 'Ana',
    apellidos: 'Perez',
    email: 'ana.prueba@gmail.com',
    telefono: '+56912345678',
    region: 'Región Metropolitana de Santiago',
    comuna: 'Santiago',
    direccion: 'Calle de prueba 123',
    password: 'Prueba1234'
  };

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

    vi.spyOn(window, 'alert')
      .mockImplementation(() => {});

    fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockImplementation(async (url, opciones = {}) => {

        if (
          String(url).endsWith('/auth/register') &&
          opciones.method === 'POST'
        ) {

          const datos = JSON.parse(opciones.body);

          delete datos.password;

          return respuesta(
            {
              usuario: {
                ...datos,
                id: 10,
                tipo: 'Cliente'
              }
            },
            201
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

  const montar = () => {

    render(
      <MemoryRouter initialEntries={['/registro']}>

        <Routes>

          <Route
            path="/registro"
            element={
              <Registro
                setUsuarioActual={setUsuarioActual}
              />
            }
          />

          <Route
            path="/"
            element={<h1>Inicio cliente</h1>}
          />

        </Routes>

      </MemoryRouter>
    );
  };

  const campo = nombre =>
    document.querySelector(`[name="${nombre}"]`);

  const cambiar = (nombre, valor) => {

    fireEvent.change(
      campo(nombre),
      {
        target: { value: valor }
      }
    );
  };

  const completarFormulario = () => {

    Object.entries(datosUsuario).forEach(
      ([nombre, valor]) => cambiar(nombre, valor)
    );
  };

  const registrar = () => {

    fireEvent.submit(
      document.querySelector('form')
    );
  };

  it('debe mostrar el formulario de registro', () => {

    montar();

    expect(
      screen.getByText('Registro de Usuario')
    ).toBeTruthy();

    expect(
      screen.getByRole('button', {
        name: 'Registrarse'
      })
    ).toBeTruthy();
  });

  it('debe mostrar todos los campos del registro', () => {

    montar();

    const campos = [
      'run',
      'nombre',
      'apellidos',
      'email',
      'telefono',
      'fechaNac',
      'region',
      'comuna',
      'direccion',
      'password'
    ];

    campos.forEach(nombre => {

      expect(
        campo(nombre)
      ).not.toBeNull();
    });

    expect(campo('email').type)
      .toBe('email');

    expect(campo('password').type)
      .toBe('password');
  });

  it('debe permitir ingresar datos personales', () => {

    montar();

    cambiar('nombre', 'Ana');

    cambiar('email', datosUsuario.email);

    expect(campo('nombre').value)
      .toBe('Ana');

    expect(campo('email').value)
      .toBe(datosUsuario.email);
  });

  it('debe rechazar un RUN inválido', () => {

    montar();

    completarFormulario();

    cambiar('run', '123456789');

    registrar();

    expect(window.alert)
      .toHaveBeenCalledWith(
        'Ingresa un RUN válido, sin puntos ni guion.'
      );

    expect(fetchMock)
      .not.toHaveBeenCalled();
  });

  it('debe rechazar nombres vacíos', () => {

    montar();

    completarFormulario();

    cambiar('nombre', '');

    registrar();

    expect(window.alert)
      .toHaveBeenCalledWith(
        'Revisa nombre y apellidos.'
      );

    expect(fetchMock)
      .not.toHaveBeenCalled();
  });

  it('debe rechazar correos no permitidos', () => {

    montar();

    completarFormulario();

    cambiar('email', 'usuario@correo.cl');

    registrar();

    expect(window.alert)
      .toHaveBeenCalledWith(
        expect.stringContaining(
          'El correo debe ser'
        )
      );

    expect(fetchMock)
      .not.toHaveBeenCalled();
  });

  it('debe rechazar teléfonos inválidos', () => {

    montar();

    completarFormulario();

    cambiar('telefono', '123');

    registrar();

    expect(window.alert)
      .toHaveBeenCalledWith(
        expect.stringContaining(
          'Ingresa un teléfono celular chileno válido'
        )
      );

    expect(fetchMock)
      .not.toHaveBeenCalled();
  });

  it('debe exigir región y comuna', () => {

    montar();

    completarFormulario();

    cambiar('region', '');

    registrar();

    expect(window.alert)
      .toHaveBeenCalledWith(
        'Debes seleccionar una región y una comuna.'
      );

    expect(fetchMock)
      .not.toHaveBeenCalled();
  });

  it('debe habilitar las comunas al elegir una región', () => {

    montar();

    expect(campo('comuna').disabled)
      .toBe(true);

    cambiar(
      'region',
      'Región Metropolitana de Santiago'
    );

    expect(campo('comuna').disabled)
      .toBe(false);

    cambiar('comuna', 'Maipú');

    expect(campo('comuna').value)
      .toBe('Maipú');
  });

  it('debe rechazar direcciones vacías', () => {

    montar();

    completarFormulario();

    cambiar('direccion', '');

    registrar();

    expect(window.alert)
      .toHaveBeenCalledWith(
        expect.stringContaining(
          'Ingresa una dirección válida'
        )
      );

    expect(fetchMock)
      .not.toHaveBeenCalled();
  });

  it('debe exigir una contraseña de al menos 8 caracteres', () => {

    montar();

    completarFormulario();

    cambiar('password', '123');

    registrar();

    expect(window.alert)
      .toHaveBeenCalledWith(
        'La contraseña debe tener al menos 8 caracteres.'
      );

    expect(fetchMock)
      .not.toHaveBeenCalled();
  });

  it('debe registrar una cuenta correctamente', async () => {

    montar();

    completarFormulario();

    registrar();

    expect(
      await screen.findByText('Inicio cliente')
    ).toBeTruthy();

    expect(fetchMock)
      .toHaveBeenCalledTimes(1);

    const [url, opciones] =
      fetchMock.mock.calls[0];

    expect(String(url))
      .toMatch(/\/auth\/register$/);

    expect(opciones.method)
      .toBe('POST');

    expect(opciones.credentials)
      .toBe('include');

    expect(
      JSON.parse(opciones.body)
    ).toEqual(datosUsuario);

    expect(setUsuarioActual)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          id: 10,
          nombre: 'Ana',
          email: datosUsuario.email,
          tipo: 'Cliente'
        })
      );

    expect(window.alert)
      .toHaveBeenCalledWith(
        'Cuenta registrada correctamente.'
      );
  });

  it('debe informar si el correo ya está registrado', async () => {

    fetchMock.mockImplementation(async () =>
      respuesta(
        {
          message: 'El correo ya está registrado'
        },
        409
      )
    );

    montar();

    completarFormulario();

    registrar();

    await vi.waitFor(() => {

      expect(window.alert)
        .toHaveBeenCalledWith(
          'El correo ya está registrado'
        );
    });

    expect(setUsuarioActual)
      .not.toHaveBeenCalled();

    expect(
      screen.getByText('Registro de Usuario')
    ).toBeTruthy();
  });

});