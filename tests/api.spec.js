import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as api from '../src/api';

const responder = (payload = {}, status = 200, contentType = 'application/json') => ({
  status,
  ok: status >= 200 && status < 300,
  headers: new Headers({ 'content-type': contentType }),
  json: vi.fn().mockResolvedValue(payload),
  text: vi.fn().mockResolvedValue(typeof payload === 'string' ? payload : JSON.stringify(payload))
});

describe('API pública mediante máscaras del Gateway', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(responder({ usuario: { id: 1 } }));
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  const ultimaSolicitud = () => globalThis.fetch.mock.calls.at(-1);
  const urlSolicitada = () => String(ultimaSolicitud()[0]);
  const opciones = () => ultimaSolicitud()[1];
  const jsonEnviado = () => JSON.parse(opciones().body);

  it('serializa JSON, conserva encabezados y usa cookies; acepta 204, JSON, problema y texto', async () => {
    await api.apiRequest('products', { method: 'POST', headers: { 'X-Prueba': 'ok' }, body: { nombre: 'Mesa' } });
    expect(urlSolicitada()).toContain('/maderas-finas-api/api/v1/x2k8/products');
    expect(opciones().credentials).toBe('include');
    expect(opciones().headers.get('Content-Type')).toBe('application/json');
    expect(opciones().headers.get('X-Prueba')).toBe('ok');
    expect(jsonEnviado()).toEqual({ nombre: 'Mesa' });

    globalThis.fetch.mockResolvedValueOnce(responder({}, 204));
    expect(await api.apiRequest('products')).toBeNull();
    globalThis.fetch.mockResolvedValueOnce(responder({ ok: true }, 200, 'application/problem+json'));
    expect(await api.apiRequest('products')).toEqual({ ok: true });
    globalThis.fetch.mockResolvedValueOnce(responder('respuesta', 200, 'text/plain'));
    expect(await api.apiRequest('desconocido')).toBe('respuesta');
    expect(urlSolicitada()).toContain('/api/v1/desconocido');
  });

  it('explica errores JSON con sus distintas propiedades y errores HTTP genéricos', async () => {
    for (const [payload, mensaje] of [
      [{ detail: 'detalle' }, 'detalle'], [{ message: 'mensaje' }, 'mensaje'],
      [{ error: 'error' }, 'error'], [{}, 'Error 500']
    ]) {
      globalThis.fetch.mockResolvedValueOnce(responder(payload, 500));
      await expect(api.apiRequest('products')).rejects.toMatchObject({ message: mensaje, status: 500 });
    }
    globalThis.fetch.mockResolvedValueOnce(responder('No autorizado', 401, 'text/plain'));
    await expect(api.apiRequest('auth/me')).rejects.toMatchObject({ message: 'No autorizado', status: 401 });
  });

  it('mantiene FormData y cadenas sin volver a serializarlas', async () => {
    const form = new FormData(); form.append('imagen', 'dato');
    await api.apiRequest('products', { method: 'POST', body: form });
    expect(opciones().body).toBe(form);
    expect(opciones().headers.has('Content-Type')).toBe(false);
    await api.apiRequest('products', { method: 'POST', body: '{"ok":true}' });
    expect(opciones().body).toBe('{"ok":true}');
  });

  it('envía autenticación, usuarios, productos y compras con sus verbos CRUD', async () => {
    await api.apiLogin('a@gmail.com', 'clave'); expect(urlSolicitada()).toContain('/q7m4/auth/login'); expect(jsonEnviado()).toEqual({ email: 'a@gmail.com', password: 'clave' });
    await api.apiRegister({ run: '1', nombre: 'A', apellidos: 'B', email: 'a@gmail.com', password: '12345678', telefono: '1', region: 'R', comuna: 'C', direccion: 'D' }); expect(urlSolicitada()).toContain('/q7m4/auth/register');
    await api.apiCurrentUser(); expect(urlSolicitada()).toContain('/q7m4/auth/me');
    await api.apiLogout(); expect(opciones().method).toBe('POST');
    await api.apiRefresh(); expect(urlSolicitada()).toContain('/q7m4/auth/refresh');
    await api.apiProducts(); await api.apiProductByCode('PR 01'); expect(urlSolicitada()).toContain('PR%2001');
    await api.apiCreateProduct({ codigo: 'PR1' }); expect(opciones().method).toBe('POST');
    await api.apiUpdateProduct('PR1', { nombre: 'Nuevo' }); expect(opciones().method).toBe('PUT');
    await api.apiDeleteProduct('PR1'); expect(opciones().method).toBe('DELETE');
    await api.apiUsers(); await api.apiUserById(3); expect(urlSolicitada()).toContain('/q7m4/users/3');
    await api.apiCreateUser({ nombre: 'B' }); expect(opciones().method).toBe('POST');
    await api.apiUpdateUser(3, { nombre: 'C' }); expect(opciones().method).toBe('PUT');
    await api.apiDeleteUser(3); expect(opciones().method).toBe('DELETE');
  });

  it('envía operaciones del carrito, pedidos, pagos e inventario', async () => {
    await api.apiCart(); await api.apiReplaceCart([{ codigo: 'PR1', cantidad: '2' }]); expect(jsonEnviado()).toEqual({ articulos: [{ codigo: 'PR1', cantidad: 2 }] });
    await api.apiAddCartItem({ codigo: 'PR1', cantidad: '3' }); expect(opciones().method).toBe('POST');
    await api.apiUpdateCartItem('PR 1', '4'); expect(urlSolicitada()).toContain('PR%201'); expect(jsonEnviado().cantidad).toBe(4);
    await api.apiDeleteCartItem('PR1'); await api.apiClearCart(); expect(opciones().method).toBe('DELETE');
    await api.apiOrders(); await api.apiCreateOrder({ cliente: 'C' }); expect(opciones().method).toBe('POST');
    await api.apiUpdateOrderStatus('PED-5', 'Entregado'); expect(urlSolicitada()).toContain('/r5d1/orders/5/status'); expect(opciones().method).toBe('PUT');
    await api.apiPaymentByOrder('PED-5'); expect(urlSolicitada()).toContain('/r5d1/payments/5');
    await api.apiInventory(); await api.apiInventoryMovements(); await api.apiCreateInventoryMovement({ cantidad: 2 }); expect(opciones().method).toBe('POST');
  });

  it('usa las máscaras de despacho, proveedor, compras, reportes y pagos', async () => {
    await api.apiShipments(); await api.apiMyShipments(); await api.apiCreateShipment({ ventaId: 'PED-1' }); expect(opciones().method).toBe('POST');
    await api.apiUpdateShipment('des-2', { estado: 'Despachado' }); expect(urlSolicitada()).toContain('/t8p2/shipments/DES-2');
    await api.apiDeleteShipment('3'); expect(urlSolicitada()).toContain('/t8p2/shipments/DES-3');
    await api.apiSuppliers(); await api.apiCreateSupplier({ rut: '1' }); expect(opciones().method).toBe('POST');
    await api.apiUpdateSupplier(1, { razonSocial: 'X' }); expect(opciones().method).toBe('PUT');
    await api.apiDeleteSupplier(1); expect(opciones().method).toBe('DELETE');
    await api.apiPurchases(); await api.apiCreatePurchase({ numero: 'OC1' }); expect(opciones().method).toBe('POST');
    await api.apiUpdatePurchase(2, { numero: 'OC2' }); expect(opciones().method).toBe('PUT');
    await api.apiReceivePurchase(2); expect(urlSolicitada()).toContain('/b4n6/purchases/2/receipt');
    await api.apiDeletePurchase(2); expect(opciones().method).toBe('DELETE');
    await api.apiSalesReport(); expect(urlSolicitada()).toContain('/z3h7/reports/sales');
    await api.apiDailySales('2026-12-01'); expect(urlSolicitada()).toContain('desde=2026-12-01');
    await api.apiBestSellingProducts(undefined, '2026-12-08'); expect(urlSolicitada()).toContain('hasta=2026-12-08');
    await api.apiSalesByStatus('2026-12-01', '2026-12-08'); expect(urlSolicitada()).toContain('desde=2026-12-01&hasta=2026-12-08');
    await api.apiSaveReport('Cierre mensual', 'Ventas', '2026-12-01', '2026-12-08'); expect(urlSolicitada()).toContain('nombre=Cierre+mensual'); expect(opciones().method).toBe('POST');
    await api.apiSavedReports(); await api.apiRenameSavedReport(1, { nombre: 'Nuevo' }); expect(opciones().method).toBe('PUT');
    await api.apiDeleteSavedReport(1); expect(opciones().method).toBe('DELETE');
  });

  it('consulta devoluciones, codifica filtros y valida claves idempotentes', async () => {
    await api.apiReturns(); expect(urlSolicitada()).toContain('/t8p2/returns');
    await api.apiReturns('PED 1'); expect(urlSolicitada()).toContain('pedidoId=PED+1');
    await api.apiReturnById('DEV/1'); expect(urlSolicitada()).toContain('DEV%2F1');
    expect(() => api.apiCreateReturn({}, '')).toThrow('La clave de idempotencia');
    expect(() => api.apiCreateReturn({}, 'x'.repeat(65))).toThrow('La clave de idempotencia');
    await api.apiCreateReturn({ pedidoId: 'PED-1' }, 'DEV-CLAVE-1'); expect(opciones().headers.get('Idempotency-Key')).toBe('DEV-CLAVE-1');
  });

  it('genera claves únicas con las opciones criptográficas disponibles', () => {
    vi.stubGlobal('crypto', { randomUUID: () => 'id-unico' });
    expect(api.generarClaveDevolucion()).toBe('id-unico');
    vi.stubGlobal('crypto', { getRandomValues: bytes => { bytes.fill(15); return bytes; } });
    expect(api.generarClaveDevolucion()).toBe('0f'.repeat(16));
    vi.stubGlobal('crypto', {});
    expect(() => api.generarClaveDevolucion()).toThrow('No fue posible generar una clave segura');
  });
});
