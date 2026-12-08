import { obtenerOfertas } from '../../src/data/ofertas.js';
import { guardarCatalogoProductos } from '../../src/data/mockData.js';

describe('Ofertas', () => {
  beforeEach(() => {
    localStorage.clear();
    guardarCatalogoProductos([
      { codigo: 'PR001', nombre: 'Mesa', precio: 250000, precioAnterior: 275000, precioOferta: 225000, stock: 25 },
      { codigo: 'PR005', nombre: 'Ropero', precio: 420000, precioAnterior: 480000, precioOferta: 420000, stock: 10 },
      { codigo: 'PR006', nombre: 'Mesón', precio: 520000, precioAnterior: 580000, precioOferta: 520000, stock: 8 }
    ]);
  });

  it('calcula precios y descuentos de los productos en oferta', () => {
    const ofertas = obtenerOfertas();
    expect(ofertas.length).toBe(3);
    expect(ofertas[0].precioOferta).toBe(225000);
  });
});
