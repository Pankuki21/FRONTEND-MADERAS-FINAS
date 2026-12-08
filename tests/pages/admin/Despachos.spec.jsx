import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import Despachos from '../../../src/pages/admin/Despachos';

import {
  apiCreateShipment,
  apiDeleteShipment,
  apiOrders,
  apiShipments,
  apiUpdateShipment
} from '../../../src/api';

vi.mock('../../../src/api', () => ({
  apiCreateShipment: vi.fn(),
  apiDeleteShipment: vi.fn(),
  apiOrders: vi.fn(),
  apiShipments: vi.fn(),
  apiUpdateShipment: vi.fn()
}));

const despachoInicial = {
  id: 'DES-1',
  ventaId: 'PED-1',
  cliente: 'Ana Pérez',
  email: 'ana@gmail.com',
  direccion: 'Calle Uno 123',
  piso: '2',
  region: 'Región Metropolitana de Santiago',
  comuna: 'Santiago',
  indicaciones: 'Tocar timbre',
  transportista: '',
  codigoSeguimiento: '',
  estado: 'Preparando',
  observacion: '',
  creadoEn: '2026-12-07T10:00:00Z'
};

const pedidoSinDespacho = {
  id: 'PED-2',
  cliente: 'Luis Soto',
  email: 'luis@gmail.com',
  direccion: 'Avenida Dos 456',
  piso: '',
  region: 'Región Metropolitana de Santiago',
  comuna: 'Providencia',
  indicaciones: '',
  total: 120000,
  estado: 'Pendiente'
};

function montar() {
  return render(
    <MemoryRouter initialEntries={['/admin/despachos']}>
      <Routes>
        <Route path="/admin/despachos" element={<Despachos />} />
        <Route path="/admin" element={<h1>Panel administrativo</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Despachos administrativos', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    apiShipments.mockResolvedValue([despachoInicial]);
    apiOrders.mockResolvedValue([pedidoSinDespacho]);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('carga despachos y permite volver al panel', async () => {
    montar();

    expect(await screen.findByText('DES-1')).toBeTruthy();
    expect(screen.getByText('Ana Pérez')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Volver al panel' }).getAttribute('href'))
      .toBe('/admin');
  });

  it('crea un despacho para una venta sin despacho', async () => {
    const nuevo = { ...despachoInicial, id: 'DES-2', ventaId: 'PED-2' };
    apiCreateShipment.mockResolvedValue(nuevo);
    montar();

    await screen.findByText('DES-1');
    fireEvent.change(screen.getByLabelText('Venta sin despacho'), {
      target: { value: 'PED-2' }
    });
    expect(screen.getByLabelText('Dirección').value).toBe('Avenida Dos 456');

    fireEvent.submit(screen.getByRole('button', { name: 'Crear despacho' }).closest('form'));

    await waitFor(() => expect(apiCreateShipment).toHaveBeenCalledWith({
      ventaId: 'PED-2',
      direccion: 'Avenida Dos 456',
      piso: null,
      region: 'Región Metropolitana de Santiago',
      comuna: 'Providencia',
      indicaciones: null,
      transportista: null,
      codigoSeguimiento: null
    }));
    expect(await screen.findByText('Se creó el despacho DES-2.')).toBeTruthy();
  });

  it('actualiza el estado y seguimiento de un despacho', async () => {
    const actualizado = {
      ...despachoInicial,
      estado: 'Despachado',
      transportista: 'Transportes Chile',
      codigoSeguimiento: 'TRK-123'
    };
    apiUpdateShipment.mockResolvedValue(actualizado);
    montar();

    await screen.findByText('DES-1');
    fireEvent.change(screen.getByLabelText('Estado del despacho DES-1'), {
      target: { value: 'Despachado' }
    });
    fireEvent.change(screen.getByLabelText('Transportista del despacho DES-1'), {
      target: { value: 'Transportes Chile' }
    });
    fireEvent.change(screen.getByLabelText('Código de seguimiento DES-1'), {
      target: { value: 'TRK-123' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(apiUpdateShipment).toHaveBeenCalledWith('DES-1', {
      estado: 'Despachado',
      transportista: 'Transportes Chile',
      codigoSeguimiento: 'TRK-123',
      observacion: null
    }));
    expect(await screen.findByText('Se actualizaron los datos de DES-1.')).toBeTruthy();
  });

  it('elimina un despacho en preparación', async () => {
    apiDeleteShipment.mockResolvedValue(null);
    montar();

    await screen.findByText('DES-1');
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => expect(apiDeleteShipment).toHaveBeenCalledWith('DES-1'));
    expect(await screen.findByText('Se eliminó el despacho DES-1.')).toBeTruthy();
  });
});
