import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const api = vi.hoisted(() => ({
  apiCreatePurchase: vi.fn(), apiCreateSupplier: vi.fn(), apiDeletePurchase: vi.fn(), apiDeleteSupplier: vi.fn(),
  apiProducts: vi.fn(), apiPurchases: vi.fn(), apiReceivePurchase: vi.fn(), apiSuppliers: vi.fn(),
  apiUpdatePurchase: vi.fn(), apiUpdateSupplier: vi.fn()
}));
vi.mock('../../src/api', () => api);

import Compras from '../../src/pages/admin/Compras';

const proveedor = { id: 1, rut: '11-1', razonSocial: 'Maderas Sur', contacto: 'Luis', correo: 'sur@gmail.com', telefono: '123', direccion: 'Av. Sur', activo: true };
const producto = { codigo: 'PR001', nombre: 'Mesa' };
const orden = { id: 2, numero: 'OC-2', proveedorId: 1, proveedor: 'Maderas Sur', estado: 'PENDIENTE', total: 250000, detalles: [{ codigoProducto: 'PR001', descripcion: 'Mesa', cantidad: 2, costoUnitario: 125000 }] };

describe('Gestión de proveedores y compras', () => {
  afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });

  const cargarInicial = () => {
    api.apiSuppliers.mockResolvedValue([proveedor]);
    api.apiPurchases.mockResolvedValue([orden, { ...orden, id: 3, numero: 'OC-3', estado: 'RECIBIDA', detalles: [] }]);
    api.apiProducts.mockResolvedValue([producto]);
  };

  it('crea proveedor y orden, y registra la recepción', async () => {
    cargarInicial();
    api.apiCreateSupplier.mockResolvedValue({});
    api.apiCreatePurchase.mockResolvedValue({});
    api.apiReceivePurchase.mockResolvedValue({});
    render(<Compras />);
    expect((await screen.findAllByText('Maderas Sur')).length).toBeGreaterThan(0);

    const textos = screen.getAllByRole('textbox');
    fireEvent.change(textos[0], { target: { value: '22-2' } });
    fireEvent.change(textos[1], { target: { value: 'Maderas Norte' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear proveedor' }));
    await waitFor(() => expect(api.apiCreateSupplier).toHaveBeenCalledWith(expect.objectContaining({ rut: '22-2', razonSocial: 'Maderas Norte' })));

    fireEvent.change(textos[6], { target: { value: 'OC-4' } });
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: '1' } });
    fireEvent.change(screen.getAllByRole('combobox')[1], { target: { value: 'PR001' } });
    fireEvent.change(screen.getAllByRole('spinbutton')[0], { target: { value: '3' } });
    fireEvent.change(screen.getAllByRole('spinbutton')[1], { target: { value: '50000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear orden' }));
    await waitFor(() => expect(api.apiCreatePurchase).toHaveBeenCalledWith(expect.objectContaining({ numero: 'OC-4', detalles: [expect.objectContaining({ descripcion: 'Mesa', cantidad: 3, costoUnitario: 50000 })] })));

    fireEvent.click(screen.getAllByRole('button', { name: 'Registrar recepción' })[0]);
    await waitFor(() => expect(api.apiReceivePurchase).toHaveBeenCalledWith(2));
  });

  it('edita y elimina proveedor y orden, respetando cancelaciones de diálogos', async () => {
    cargarInicial();
    api.apiUpdateSupplier.mockResolvedValue({}); api.apiUpdatePurchase.mockResolvedValue({});
    api.apiDeleteSupplier.mockResolvedValue({}); api.apiDeletePurchase.mockResolvedValue({});
    const respuestasPrompt = ['Maderas Sur SpA', 'Luis', 'nuevo@gmail.com', '555', 'Nueva dirección', '5', '130000'];
    vi.stubGlobal('prompt', vi.fn().mockImplementation(() => respuestasPrompt.shift()));
    render(<Compras />);
    await screen.findAllByText('Maderas Sur');

    fireEvent.click(screen.getAllByRole('button', { name: 'Editar', exact: true })[0]);
    await waitFor(() => expect(api.apiUpdateSupplier).toHaveBeenCalledWith(1, expect.objectContaining({ razonSocial: 'Maderas Sur SpA', correo: 'nuevo@gmail.com' })));
    fireEvent.click(screen.getAllByRole('button', { name: 'Editar', exact: true })[1]);
    await waitFor(() => expect(api.apiUpdatePurchase).toHaveBeenCalledWith(2, expect.objectContaining({ detalles: [expect.objectContaining({ cantidad: 5, costoUnitario: 130000 })] })));
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Anular' }));
    await waitFor(() => expect(api.apiDeleteSupplier).toHaveBeenCalledWith(1));
    expect(api.apiDeletePurchase).toHaveBeenCalledWith(2);

    vi.stubGlobal('prompt', vi.fn().mockReturnValue(null));
    fireEvent.click(screen.getAllByRole('button', { name: 'Editar', exact: true })[0]);
    expect(api.apiUpdateSupplier).toHaveBeenCalledTimes(1);
  });

  it('muestra fallos de carga y de operaciones', async () => {
    api.apiSuppliers.mockRejectedValueOnce(new Error('No se pudo cargar'));
    api.apiPurchases.mockResolvedValue([]); api.apiProducts.mockResolvedValue([]);
    render(<Compras />);
    expect(await screen.findByText('No se pudo cargar')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Crear orden' }).disabled).toBe(true);
  });
});
