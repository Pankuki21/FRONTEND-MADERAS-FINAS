const PRODUCTOS_KEY = 'maderas_finas_productos';
const CARRITO_KEY = 'maderas_finas_carrito';

const productosIniciales = [
  {
    codigo: 'PR001',
    nombre: 'Mesa de comedor 6 puestos',
    categoria: 'Muebles',
    material: 'Madera de roble',
    tiempo: 8,
    precio: 250000,
    stock: 25,
    stockCritico: 5,
    imagen: 'mesa-comedor.jpg'
  },
  {
    codigo: 'PR002',
    nombre: 'Silla de comedor',
    categoria: 'Muebles',
    material: 'Madera de pino',
    tiempo: 3,
    precio: 65000,
    stock: 120,
    stockCritico: 10,
    imagen: 'silla-comedor.jpg'
  },
  {
    codigo: 'PR003',
    nombre: 'Escritorio ejecutivo',
    categoria: 'Oficina',
    material: 'Madera de nogal',
    tiempo: 10,
    precio: 380000,
    stock: 15,
    stockCritico: 3,
    imagen: 'escritorio-ejecutivo.jpg'
  },
  {
    codigo: 'PR004',
    nombre: 'Estantería de oficina',
    categoria: 'Oficina',
    material: 'Madera de pino',
    tiempo: 6,
    precio: 180000,
    stock: 30,
    stockCritico: 5,
    imagen: 'estanteria-oficina.jpg'
  },
  {
    codigo: 'PR005',
    nombre: 'Ropero con espejo',
    categoria: 'Muebles',
    material: 'Madera de roble',
    tiempo: 12,
    precio: 420000,
    stock: 10,
    stockCritico: 5,
    imagen: 'ropero-espejo.jpg'
  },
  {
    codigo: 'PR006',
    nombre: 'Mesón de cocina',
    categoria: 'Muebles',
    material: 'Madera de nogal',
    tiempo: 14,
    precio: 520000,
    stock: 8,
    stockCritico: 3,
    imagen: 'encimera-cocina.jpg'
  }
];

function leerDatos(clave, respaldo) {
  try {
    const contenido = localStorage.getItem(clave);

    if (contenido === null) {
      return respaldo;
    }

    const datos = JSON.parse(contenido);

    return Array.isArray(datos) ? datos : respaldo;
  } catch {
    return respaldo;
  }
}

export function obtenerProductos() {
  return leerDatos(
    PRODUCTOS_KEY,
    productosIniciales.map(producto => ({ ...producto }))
  );
}

export function obtenerProductoPorCodigo(codigo) {
  const codigoBuscado = String(codigo ?? '')
    .trim()
    .toUpperCase();

  return obtenerProductos().find(
    producto => producto.codigo.toUpperCase() === codigoBuscado
  ) || null;
}

export function guardarCatalogoProductos(productos) {
  if (!Array.isArray(productos)) {
    throw new Error('El catálogo debe ser un arreglo');
  }

  localStorage.setItem(
    PRODUCTOS_KEY,
    JSON.stringify(productos)
  );

  return productos;
}

export function guardarProducto(producto) {
  if (!producto || !producto.codigo) {
    throw new Error('El código del producto es obligatorio');
  }

  const productos = obtenerProductos();

  const nuevoProducto = {
    ...producto,
    codigo: String(producto.codigo).trim().toUpperCase()
  };

  const indice = productos.findIndex(
    item => item.codigo.toUpperCase() === nuevoProducto.codigo
  );

  if (indice >= 0) {
    productos[indice] = {
      ...productos[indice],
      ...nuevoProducto
    };
  } else {
    productos.push(nuevoProducto);
  }

  guardarCatalogoProductos(productos);

  return nuevoProducto;
}

export function eliminarProducto(codigo) {
  const codigoBuscado = String(codigo ?? '')
    .trim()
    .toUpperCase();

  const productos = obtenerProductos().filter(
    producto => producto.codigo.toUpperCase() !== codigoBuscado
  );

  guardarCatalogoProductos(productos);

  return productos;
}

export function obtenerCarrito() {
  return leerDatos(CARRITO_KEY, []);
}

export function guardarCarrito(carrito) {
  if (!Array.isArray(carrito)) {
    throw new Error('El carrito debe ser un arreglo');
  }

  localStorage.setItem(
    CARRITO_KEY,
    JSON.stringify(carrito)
  );

  return carrito;
}

export function vaciarCarrito() {
  return guardarCarrito([]);
}

export function calcularTotalCarrito(
  carrito = obtenerCarrito()
) {
  return carrito.reduce(
    (total, producto) =>
      total +
      Number(producto.precio || 0) *
      Number(producto.cantidad || 1),
    0
  );
}