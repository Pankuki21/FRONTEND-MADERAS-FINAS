import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ResultadoCompra from '../../src/pages/ResultadoCompra';

const resultado = estado => ({
  estado, numero: 'PED-TEST-1', fecha: '2026-12-08T12:00:00Z', nombre: 'Cliente', apellidos: 'Prueba', email: 'cliente@gmail.com',
  direccion: 'Avenida Central 123', piso: '2', region: 'Los Lagos', comuna: 'Osorno', indicaciones: 'Timbre 4', total: 250000,
  pago: { estado: estado === 'exitosa' ? 'APROBADO' : 'RECHAZADO', metodo: 'SIMULADO', referencia: 'PAGO-1' },
  motivoFallo: 'Pago rechazado', articulos: [{ codigo: 'PR001', nombre: 'Mesa (Roble)', imagen: 'mesa.jpg', precio: 250000, cantidad: 1 }]
});

const montar = estado => render(<MemoryRouter initialEntries={[`/resultado-pago/${estado}`]}><Routes><Route path="/resultado-pago/:estado" element={<ResultadoCompra />} /><Route path="/productos" element={<h1>Catálogo</h1>} /><Route path="/checkout" element={<h1>Checkout</h1>} /><Route path="/carrito" element={<h1>Carrito</h1>} /></Routes></MemoryRouter>);

describe('Resultado de compra', () => {
  afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); });
  it('muestra el pago aprobado y genera el comprobante PDF', () => {
    localStorage.setItem('resultado_ultima_compra', JSON.stringify(resultado('exitosa')));
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:comprobante') });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    montar('exitosa');
    expect(screen.getByText(/APROBADO/)).toBeTruthy();
    expect(screen.getByText('Avenida Central 123')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Descargar comprobante en PDF' }));
    expect(URL.createObjectURL).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
  });
  it('muestra el rechazo de pago con opciones para reintentar', () => {
    localStorage.setItem('resultado_ultima_compra', JSON.stringify(resultado('fallida')));
    montar('fallida');
    expect(screen.getByRole('heading', { name: 'No se pudo realizar el pago.' })).toBeTruthy();
    expect(screen.getByText('Pago rechazado')).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Volver a realizar el pago' }));
  });
  it('no expone datos si falta un resultado válido', () => {
    localStorage.setItem('resultado_ultima_compra', '{inválido');
    montar('exitosa');
    expect(screen.getByRole('heading', { name: 'No hay un resultado de compra para mostrar' })).toBeTruthy();
  });
});
