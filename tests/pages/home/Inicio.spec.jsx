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
  fireEvent,
  cleanup
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';

import Inicio from '../../../src/pages/home/Inicio';

describe('Página principal - Maderas Finas', () => {

  beforeEach(() => {

    localStorage.clear();
  });

  afterEach(() => {

    cleanup();

    localStorage.clear();
  });

  const montar = (modoInterno = false) => {

    render(
      <MemoryRouter>

        <Inicio
          modoInterno={modoInterno}
        />

      </MemoryRouter>
    );
  };

  const cambiar = (campo, valor) => {

    fireEvent.change(
      screen.getByLabelText(campo),
      {
        target: { value: valor }
      }
    );
  };

  const completarContacto = () => {

    cambiar('Nombre', 'Ana Perez');

    cambiar(
      'Correo electrónico',
      'ana.prueba@gmail.com'
    );

    cambiar(
      'Mensaje',
      'Necesito información sobre sus productos.'
    );
  };

  const enviarMensaje = () => {

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Enviar mensaje'
      })
    );
  };

  it('debe mostrar el nombre de la empresa', () => {

    montar();

    expect(
      screen.getByRole('heading', {
        name: 'Maderas Finas',
        level: 1
      })
    ).toBeTruthy();
  });

  it('debe permitir acceder al catálogo completo', () => {

    montar();

    expect(
      screen.getByRole('link', {
        name: 'Ver catálogo completo'
      }).getAttribute('href')
    ).toBe('/productos');
  });

  it('debe mostrar la información institucional', () => {

    montar();

    expect(
      screen.getByRole('heading', {
        name: 'Nosotros'
      })
    ).toBeTruthy();

    expect(
      screen.getByRole('heading', {
        name: 'Sobre Maderas Finas'
      })
    ).toBeTruthy();
  });

  it('debe mostrar las líneas de producción', () => {

    montar();

    expect(
      screen.getByText(/Línea de Corte:/i)
    ).toBeTruthy();

    expect(
      screen.getByText(/Línea de Ensamblaje:/i)
    ).toBeTruthy();

    expect(
      screen.getByText(/Línea de Acabado:/i)
    ).toBeTruthy();

    expect(
      screen.getByText(/Línea de Embalaje:/i)
    ).toBeTruthy();
  });

  it('debe mostrar los productos destacados', () => {

    montar();

    expect(
      screen.getByRole('heading', {
        name: 'Productos destacados'
      })
    ).toBeTruthy();

    expect(
      screen.getByText(
        'Mesa de comedor 6 puestos'
      )
    ).toBeTruthy();

    expect(
      screen.getByText('Silla de comedor')
    ).toBeTruthy();

    expect(
      screen.getByText('Escritorio ejecutivo')
    ).toBeTruthy();
  });

  it('debe mostrar tres enlaces al detalle', () => {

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
  });

  it('debe mostrar la sección del blog', () => {

    montar();

    expect(
      screen.getByRole('heading', {
        name: 'Blog'
      })
    ).toBeTruthy();

    expect(
      screen.getByRole('heading', {
        name: 'Producción de muebles en Maderas Finas'
      })
    ).toBeTruthy();

    expect(
      screen.getByRole('heading', {
        name: 'Las líneas de producción'
      })
    ).toBeTruthy();
  });

  it('debe mostrar el formulario de contacto', () => {

    montar();

    expect(
      screen.getByRole('heading', {
        name: 'Contacto'
      })
    ).toBeTruthy();

    expect(
      screen.getByLabelText('Nombre')
    ).toBeTruthy();

    expect(
      screen.getByLabelText('Correo electrónico')
    ).toBeTruthy();

    expect(
      screen.getByLabelText('Mensaje')
    ).toBeTruthy();
  });

  it('debe rechazar un formulario vacío', () => {

    montar();

    enviarMensaje();

    expect(
      screen.getByText('El nombre es obligatorio.')
    ).toBeTruthy();

    expect(
      screen.getByText('El correo es obligatorio.')
    ).toBeTruthy();

    expect(
      screen.getByText('El mensaje es obligatorio.')
    ).toBeTruthy();

    expect(
      screen.queryByRole('status')
    ).toBeNull();
  });

  it('debe rechazar correos no permitidos', () => {

    montar();

    completarContacto();

    cambiar(
      'Correo electrónico',
      'usuario@correo.cl'
    );

    enviarMensaje();

    expect(
      screen.getByText(
        /El correo debe terminar en/i
      )
    ).toBeTruthy();

    expect(
      screen.queryByRole('status')
    ).toBeNull();
  });

  it('debe rechazar nombres superiores a 100 caracteres', () => {

    montar();

    cambiar(
      'Nombre',
      'A'.repeat(101)
    );

    expect(
      screen.getByText(
        'El nombre no puede superar los 100 caracteres.'
      )
    ).toBeTruthy();
  });

  it('debe actualizar el contador de caracteres', () => {

    montar();

    expect(
      screen.getByText('0/500')
    ).toBeTruthy();

    cambiar('Mensaje', 'Hola');

    expect(
      screen.getByText('4/500')
    ).toBeTruthy();
  });

  it('debe rechazar mensajes superiores a 500 caracteres', () => {

    montar();

    cambiar(
      'Mensaje',
      'A'.repeat(501)
    );

    expect(
      screen.getByText(
        'El mensaje no puede superar los 500 caracteres.'
      )
    ).toBeTruthy();
  });

  it('debe mostrar la confirmación de un mensaje válido', () => {

    montar();

    completarContacto();

    enviarMensaje();

    expect(
      screen.getByRole('status').textContent
    ).toContain(
      'Gracias por escribirnos.'
    );

    expect(
      screen.getByLabelText('Nombre').value
    ).toBe('');

    expect(
      screen.getByLabelText(
        'Correo electrónico'
      ).value
    ).toBe('');

    expect(
      screen.getByLabelText('Mensaje').value
    ).toBe('');
  });

  it('debe ocultar el catálogo en modo interno', () => {

    montar(true);

    expect(
      screen.queryByRole('link', {
        name: 'Ver catálogo completo'
      })
    ).toBeNull();

    expect(
      screen.queryByRole('heading', {
        name: 'Productos destacados'
      })
    ).toBeNull();

    expect(
      screen.queryAllByRole('link', {
        name: 'Ver detalle'
      }).length
    ).toBe(0);

    expect(
      screen.getByRole('heading', {
        name: 'Maderas Finas',
        level: 1
      })
    ).toBeTruthy();
  });

});