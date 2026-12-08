import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const api = vi.hoisted(() => ({
  apiCreateInventoryMovement: vi.fn(), apiInventory: vi.fn(), apiInventoryMovements: vi.fn(),
  apiOrders: vi.fn(), apiPaymentByOrder: vi.fn(), apiDeleteSavedReport: vi.fn(),
  apiRenameSavedReport: vi.fn(), apiSavedReports: vi.fn(), apiMyShipments: vi.fn()
}));
vi.mock('../../src/api', () => api);

import Inventario from '../../src/pages/admin/Inventario';
import Pagos from '../../src/pages/admin/Pagos';
import HistorialReportes from '../../src/pages/admin/HistorialReportes';
import MisDespachos from '../../src/pages/MisDespachos';

describe('Paneles de operaciones', () => {
  afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });

  it('consulta existencias y registra una entrada', async () => {
    api.apiInventory.mockResolvedValue([{ codigoProducto: 'PR001', stockActual: 3, stockCritico: 2, stockBajo: false }]);
    api.apiInventoryMovements.mockResolvedValue([{ id: 1, codigoProducto: 'PR001', tipo: 'ENTRADA', cantidad: 3, stockAnterior: 0, stockPosterior: 3, motivo: 'Inicial' }]);
    api.apiCreateInventoryMovement.mockResolvedValue({});
    render(<Inventario />);
    expect((await screen.findAllByText('PR001')).length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText('Producto'), { target: { value: 'PR001' } });
    fireEvent.change(screen.getByLabelText('Motivo'), { target: { value: 'Reposición' } });
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));
    await waitFor(() => expect(api.apiCreateInventoryMovement).toHaveBeenCalledWith(expect.objectContaining({ codigoProducto: 'PR001', motivo: 'Reposición' })));
  });

  it('muestra pagos aprobados y ventas sin pago consultable', async () => {
    api.apiOrders.mockResolvedValue([{ id: 'PED-1', cliente: 'Cliente', email: 'c@gmail.com', total: 12000, creadoEn: '2026-12-01' }, { id: 'PED-2', cliente: 'Otra', email: 'o@gmail.com' }]);
    api.apiPaymentByOrder.mockImplementation(id => id === 'PED-1' ? Promise.resolve({ estado: 'APROBADO', metodo: 'SIMULADO', referencia: 'P-1', monto: 12000 }) : Promise.reject(new Error('sin pago')));
    render(<Pagos />);
    expect(await screen.findByText('APROBADO')).toBeTruthy();
    expect(screen.getByText('Sin pago')).toBeTruthy();
    expect(screen.getByText('SIMULADO')).toBeTruthy();
  });

  it('renombra y elimina un reporte guardado', async () => {
    api.apiSavedReports.mockResolvedValue([{ id: 4, nombre: 'Diciembre', desde: '2026-12-01', hasta: '2026-12-08', creadoEn: '2026-12-08' }]);
    api.apiRenameSavedReport.mockResolvedValue({}); api.apiDeleteSavedReport.mockResolvedValue({});
    vi.stubGlobal('prompt', vi.fn().mockReturnValue('Cierre diciembre'));
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));
    render(<HistorialReportes />);
    expect(await screen.findByRole('heading', { name: 'Diciembre' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Renombrar' }));
    await waitFor(() => expect(api.apiRenameSavedReport).toHaveBeenCalledWith(4, expect.objectContaining({ nombre: 'Cierre diciembre' })));
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(api.apiDeleteSavedReport).toHaveBeenCalledWith(4));
  });

  it('muestra seguimiento al cliente y permite actualizarlo', async () => {
    api.apiMyShipments.mockResolvedValue([{ id: 'DES-1', ventaId: 'PED-1', estado: 'Despachado', direccion: 'Av. Central', comuna: 'Osorno', region: 'Los Lagos', codigoSeguimiento: 'ABC123', creadoEn: '2026-12-08' }]);
    render(<MisDespachos />);
    expect(await screen.findByText('ABC123')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar seguimiento' }));
    await waitFor(() => expect(api.apiMyShipments).toHaveBeenCalledTimes(2));
  });
});
