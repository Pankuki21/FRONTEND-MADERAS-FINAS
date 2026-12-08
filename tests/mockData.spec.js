import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach
} from 'vitest';

import {
  obtenerProductos,
  obtenerProductoPorCodigo,
  guardarCatalogoProductos,
  guardarProducto,
  eliminarProducto,
  obtenerCarrito,
  guardarCarrito,
  vaciarCarrito,
  calcularTotalCarrito
} from '../src/data/mockData.js';

describe('Catálogo de productos - Maderas Finas', () => {

  const nuevoProducto = {
    codigo: 'PR007',
    nombre: 'Mesa auxiliar',
    categoria: 'Muebles',
    material: 'Madera de pino',
    tiempo: 4,
    precio: 90000,
    stock: 12,
    stockCritico: 3,
    imagen: 'mesa-auxiliar.jpg'
  };

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('debe cargar los seis productos iniciales', () => {

    const productos = obtenerProductos();

    expect(productos.length).toBe(6);
  });

  it('debe encontrar un producto por su código', () => {

    const producto = obtenerProductoPorCodigo('PR001');

    expect(producto).not.toBeNull();

    expect(producto.nombre)
      .toBe('Mesa de comedor 6 puestos');
  });

  it('debe devolver null si el producto no existe', () => {

    expect(
      obtenerProductoPorCodigo('PR999')
    ).toBeNull();
  });

  it('debe guardar un producto nuevo', () => {

    guardarProducto(nuevoProducto);

    expect(
      obtenerProductoPorCodigo('PR007').nombre
    ).toBe('Mesa auxiliar');

    expect(
      obtenerProductos().length
    ).toBe(7);
  });

  it('debe actualizar un producto existente', () => {

    const producto = obtenerProductoPorCodigo('PR001');

    guardarProducto({
      ...producto,
      precio: 260000
    });

    expect(
      obtenerProductoPorCodigo('PR001').precio
    ).toBe(260000);

    expect(
      obtenerProductos().length
    ).toBe(6);
  });

  it('debe eliminar un producto', () => {

    guardarProducto(nuevoProducto);

    eliminarProducto('PR007');

    expect(
      obtenerProductoPorCodigo('PR007')
    ).toBeNull();
  });

  it('acepta valores nulos al solicitar una eliminación inocua', () => {
    expect(eliminarProducto(null)).toHaveLength(6);
  });

  it('no debe incluir productos eliminados', () => {

    guardarProducto(nuevoProducto);

    eliminarProducto('PR007');

    expect(
      obtenerProductos().some(
        producto => producto.codigo === 'PR007'
      )
    ).toBe(false);
  });

  it('debe encontrar códigos en minúsculas', () => {

    expect(
      obtenerProductoPorCodigo('pr001').codigo
    ).toBe('PR001');
  });

  it('debe normalizar códigos al guardar', () => {

    guardarProducto({
      ...nuevoProducto,
      codigo: ' pr007 '
    });

    expect(
      obtenerProductoPorCodigo('PR007').codigo
    ).toBe('PR007');
  });

  it('debe rechazar productos sin código', () => {

    expect(() => {

      guardarProducto({
        nombre: 'Producto sin código'
      });

    }).toThrow(
      'El código del producto es obligatorio'
    );
  });

  it('debe almacenar un catálogo actualizado', () => {

    guardarCatalogoProductos([
      nuevoProducto
    ]);

    expect(
      obtenerProductos().length
    ).toBe(1);

    expect(
      obtenerProductos()[0].codigo
    ).toBe('PR007');
  });

  it('debe rechazar un catálogo inválido', () => {

    expect(() => {

      guardarCatalogoProductos(null);

    }).toThrow(
      'El catálogo debe ser un arreglo'
    );
  });

  it('debe recuperar el catálogo inicial si el JSON es inválido', () => {

    localStorage.setItem(
      'maderas_finas_productos',
      'JSON incorrecto'
    );

    expect(
      obtenerProductos().length
    ).toBe(6);
  });

  it('usa respaldo si el contenido del catálogo es JSON válido pero no es arreglo', () => {
    localStorage.setItem('maderas_finas_productos', JSON.stringify({ codigo: 'PR001' }));
    expect(obtenerProductos()).toHaveLength(6);
  });

  it('busca de forma segura cuando el código recibido es nulo', () => {
    expect(obtenerProductoPorCodigo(null)).toBeNull();
  });

});

describe('Carrito de compras - Maderas Finas', () => {

  const carritoPrueba = [
    {
      codigo: 'PR001',
      nombre: 'Mesa de comedor',
      precio: 250000,
      cantidad: 2
    },
    {
      codigo: 'PR002',
      nombre: 'Silla de comedor',
      precio: 65000,
      cantidad: 4
    }
  ];

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('debe iniciar con el carrito vacío', () => {

    expect(
      obtenerCarrito()
    ).toEqual([]);
  });

  it('debe guardar productos en el carrito', () => {

    guardarCarrito(carritoPrueba);

    expect(
      obtenerCarrito().length
    ).toBe(2);
  });

  it('debe calcular el total de la compra', () => {

    expect(
      calcularTotalCarrito(carritoPrueba)
    ).toBe(760000);
  });

  it('debe calcular el total del carrito guardado', () => {

    guardarCarrito(carritoPrueba);

    expect(
      calcularTotalCarrito()
    ).toBe(760000);
  });

  it('debe devolver cero si el carrito está vacío', () => {

    expect(
      calcularTotalCarrito([])
    ).toBe(0);
  });

  it('debe eliminar todos los productos del carrito', () => {

    guardarCarrito(carritoPrueba);

    vaciarCarrito();

    expect(
      obtenerCarrito()
    ).toEqual([]);

    expect(
      calcularTotalCarrito()
    ).toBe(0);
  });

  it('debe rechazar un carrito inválido', () => {

    expect(() => {

      guardarCarrito(null);

    }).toThrow(
      'El carrito debe ser un arreglo'
    );
  });

  it('debe recuperar un carrito vacío si el JSON es inválido', () => {

    localStorage.setItem(
      'maderas_finas_carrito',
      'JSON incorrecto'
    );

    expect(
      obtenerCarrito()
    ).toEqual([]);
  });

  it('usa respaldo si el carrito almacenado no es un arreglo y calcula valores opcionales', () => {
    localStorage.setItem('maderas_finas_carrito', JSON.stringify({ articulo: 'PR001' }));
    expect(obtenerCarrito()).toEqual([]);
    expect(calcularTotalCarrito([{ precio: null, cantidad: 0 }, {}])).toBe(0);
  });

});
