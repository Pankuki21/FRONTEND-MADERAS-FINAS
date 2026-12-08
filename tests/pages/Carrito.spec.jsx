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
  fireEvent,
  render,
  screen,
  cleanup
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';

import Carrito from '../../src/pages/Carrito';

import {
  obtenerCarrito,
  guardarCatalogoProductos
} from '../../src/data/mockData';

describe('Carrito de compras - Maderas Finas', () => {

  const producto = {
    codigo: 'PR001',
    nombre: 'Mesa de comedor 6 puestos',
    categoria: 'Muebles',
    material: 'Roble',
    precio: 250000,
    stock: 25,
    stockCritico: 5,
    imagen: 'mesa-comedor.jpg'
  };

  const segundoProducto = {
    codigo: 'PR002',
    nombre: 'Silla de comedor',
    categoria: 'Muebles',
    material: 'Pino',
    precio: 65000,
    stock: 120,
    stockCritico: 10,
    imagen: 'silla-comedor.jpg'
  };

  const item = {
    ...producto,
    cantidad: 1
  };

  let setCarrito;

  beforeEach(() => {

    localStorage.clear();

    setCarrito = vi.fn();

    guardarCatalogoProductos([
      producto,
      segundoProducto
    ]);
  });

  afterEach(() => {

    cleanup();

    localStorage.clear();

    vi.restoreAllMocks();
  });

  const montar = (carrito = []) => {

    render(
      <MemoryRouter>
        <Carrito
          carrito={carrito}
          setCarrito={setCarrito}
        />
      </MemoryRouter>
    );
  };

  it('debe mostrar el encabezado del carrito', () => {

    montar();

    expect(
      screen.getByRole('heading', {
        name: 'Mi carrito de compras'
      })
    ).toBeTruthy();
  });

  it('debe mostrar un mensaje si el carrito está vacío', () => {

    montar();

    expect(
      screen.getByText('Tu carrito está vacío')
    ).toBeTruthy();

    expect(
      screen.getByRole('link', {
        name: 'Ver productos'
      }).getAttribute('href')
    ).toBe('/productos');
  });

  it('debe mostrar los productos agregados', () => {

    montar([item]);

    expect(
      screen.getByText(producto.nombre)
    ).toBeTruthy();

    expect(
      screen.getByText('Código: PR001')
    ).toBeTruthy();
  });

  it('debe aumentar la cantidad del producto', () => {

    montar([item]);

    fireEvent.click(
      screen.getByRole('button', {
        name: /aumentar cantidad/i
      })
    );

    expect(setCarrito)
      .toHaveBeenCalledWith([
        {
          ...item,
          cantidad: 2
        }
      ]);

    expect(
      obtenerCarrito()[0].cantidad
    ).toBe(2);
  });

  it('debe disminuir la cantidad del producto', () => {

    montar([
      {
        ...item,
        cantidad: 3
      }
    ]);

    fireEvent.click(
      screen.getByRole('button', {
        name: /disminuir cantidad/i
      })
    );

    expect(setCarrito)
      .toHaveBeenCalledWith([
        {
          ...item,
          cantidad: 2
        }
      ]);
  });

  it('no debe permitir cantidades inferiores a uno', () => {

    montar([item]);

    const boton = screen.getByRole('button', {
      name: /disminuir cantidad/i
    });

    expect(boton.disabled).toBe(true);

    fireEvent.click(boton);

    expect(setCarrito)
      .not.toHaveBeenCalled();
  });

  it('no debe permitir superar el stock disponible', () => {

    montar([
      {
        ...item,
        cantidad: 25
      }
    ]);

    const boton = screen.getByRole('button', {
      name: /aumentar cantidad/i
    });

    expect(boton.disabled).toBe(true);

    fireEvent.click(boton);

    expect(setCarrito)
      .not.toHaveBeenCalled();
  });

  it('debe eliminar un producto del carrito', () => {

    montar([item]);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Eliminar'
      })
    );

    expect(setCarrito)
      .toHaveBeenCalledWith([]);

    expect(
      obtenerCarrito()
    ).toEqual([]);
  });

  it('debe vaciar todos los productos', () => {

    montar([
      item,
      {
        ...segundoProducto,
        cantidad: 2
      }
    ]);

    fireEvent.click(
      screen.getByRole('button', {
        name: /vaciar carrito/i
      })
    );

    expect(setCarrito)
      .toHaveBeenCalledWith([]);

    expect(
      obtenerCarrito()
    ).toEqual([]);
  });

  it('debe calcular correctamente el total de compra', () => {

    montar([
      {
        ...item,
        cantidad: 2
      },
      {
        ...segundoProducto,
        cantidad: 4
      }
    ]);

    const total = '$' +
      Number(760000).toLocaleString('es-CL');

    expect(
      screen.getAllByText(total).length
    ).toBe(2);
  });

  it('debe permitir continuar cuando existe stock', () => {

    montar([item]);

    const enlace = screen.getByRole('link', {
      name: /continuar con el pedido/i
    });

    expect(
      enlace.getAttribute('href')
    ).toBe('/checkout');
  });

  it('debe bloquear la compra si el stock es insuficiente', () => {

    montar([
      {
        ...item,
        cantidad: 30
      }
    ]);

    expect(
      screen.getByText(
        /la cantidad solicitada supera el stock disponible/i
      )
    ).toBeTruthy();

    expect(
      screen.getByRole('button', {
        name: /revisa el stock para continuar/i
      }).disabled
    ).toBe(true);

    expect(
      screen.queryByRole('link', {
        name: /continuar con el pedido/i
      })
    ).toBeNull();
  });

  it('trata una cantidad cero como cantidad visible inicial pero bloquea el checkout', () => {
    montar([{ ...item, cantidad: 0 }]);
    expect(screen.getAllByText('1', { selector: 'strong' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: /revisa el stock para continuar/i }).disabled).toBe(true);
    expect(screen.getByRole('alert').textContent).toContain('Revisa las cantidades');
  });

});
