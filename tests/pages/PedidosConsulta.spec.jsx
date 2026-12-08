import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

const api = vi.hoisted(() => ({ apiOrders: vi.fn(), apiProducts: vi.fn() }));
vi.mock('../../src/api', () => api);

import PedidosConsulta from '../../src/pages/vendedor/PedidosConsulta';

const pedidos = [
  { id: 'PED-1', cliente: 'Ana Soto', email: 'ana@gmail.com', estado: 'Pendiente', creadoEn: '2026-12-01', total: 125000, articulos: [{ codigo: 'PR001', nombre: 'Mesa', cantidad: 1 }] },
  { id: 'PED-2', cliente: 'Beto Díaz', email: 'beto@gmail.com', estado: 'Entregado', creadoEn: null, total: null, articulos: [{ codigo: 'PR002', nombre: 'Silla', cantidad: 2 }] },
  { id: 'PED-3', cliente: 'Carla', email: null, estado: 'Otro', articulos: null }
];
const productos = [
  { codigo: 'PR001', nombre: 'Mesa', categoria: 'Muebles', material: 'Roble', precio: 125000, stock: 4 },
  { codigo: 'PR002', nombre: 'Silla', categoria: 'Muebles', material: 'Pino', precio: 65000, stock: 0 },
  { codigo: 'PR003', nombre: 'Lámpara', categoria: 'Decoración', material: 'Metal', precio: 25000, stock: 3 }
];

describe('Consulta de pedidos del vendedor', () => {
  afterEach(() => { cleanup(); vi.clearAllMocks(); });

  it('carga y filtra pedidos por cliente, estado y producto, y busca productos', async () => {
    api.apiOrders.mockResolvedValue(pedidos);
    api.apiProducts.mockResolvedValue(productos);
    render(<PedidosConsulta />);

    expect(await screen.findByText('PED-1')).toBeTruthy();
    expect(screen.getByText('Sin stock')).toBeTruthy();
    expect(screen.getAllByText('Disponible').length).toBeGreaterThan(0);
    expect(screen.getByText('PED-3')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Buscar pedido'), { target: { value: 'Beto' } });
    expect(screen.getByText('PED-2')).toBeTruthy();
    expect(screen.queryByText('PED-1')).toBeNull();
    fireEvent.change(screen.getByLabelText('Buscar pedido'), { target: { value: 'beto@gmail.com' } });
    expect(screen.getByText('PED-2')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Buscar pedido'), { target: { value: '  ' } });

    fireEvent.change(screen.getByLabelText('Estado'), { target: { value: 'Entregado' } });
    expect(screen.getByText('PED-2')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Producto'), { target: { value: 'PR001' } });
    expect(screen.getByText('No se encontraron pedidos.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer' }));
    expect(screen.getByText('PED-1')).toBeTruthy();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar productos' }), { target: { value: 'roble' } });
    expect(screen.getAllByText('Mesa').length).toBeGreaterThan(0);
    expect(within(screen.getAllByRole('table')[1]).queryByText('Lámpara')).toBeNull();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar productos' }), { target: { value: 'no existe' } });
    expect(screen.getByText('No se encontraron productos.')).toBeTruthy();
  });

  it('muestra error, permite reintentar y presenta tablas vacías', async () => {
    api.apiOrders.mockRejectedValueOnce(new Error('Servicio no disponible')).mockResolvedValueOnce([]);
    api.apiProducts.mockResolvedValue([]);
    render(<PedidosConsulta />);
    expect((await screen.findByRole('alert')).textContent).toContain('Servicio no disponible');
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar información' }));
    await waitFor(() => expect(api.apiOrders).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('No se encontraron pedidos.')).toBeTruthy();
    expect(screen.getByText('No se encontraron productos.')).toBeTruthy();
  });

  it('usa mensaje alternativo cuando el error no contiene descripción', async () => {
    api.apiOrders.mockRejectedValueOnce({});
    api.apiProducts.mockResolvedValue([]);
    render(<PedidosConsulta />);
    expect((await screen.findByRole('alert')).textContent).toContain('No fue posible consultar la información.');
  });
});
