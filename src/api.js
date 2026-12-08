const API_ROOT =
  import.meta.env?.VITE_API_ROOT || '/maderas-finas-api';

// Alias públicos definidos únicamente en el Gateway. Las páginas no reciben
// nombres internos de microservicios en las URL enviadas al servidor.
const MASCARAS = {
  auth: 'q7m4',
  users: 'q7m4',
  products: 'x2k8',
  categories: 'x2k8',
  inventory: 'v9c3',
  suppliers: 'b4n6',
  purchases: 'b4n6',
  cart: 'r5d1',
  orders: 'r5d1',
  payments: 'r5d1',
  shipments: 't8p2',
  returns: 't8p2',
  reports: 'z3h7',
  offers: 'm3p9'
};

function rutaPublica(path) {
  const [recurso, ...resto] = path.split('/');
  const mascara = MASCARAS[recurso];
  if (!mascara) return path;
  if (recurso === 'offers' && resto.length === 0) return mascara;
  return resto.length
    ? `${mascara}/${recurso}/${resto.join('/')}`
    : `${mascara}/${recurso}`;
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  let body = options.body;

  if (
    body &&
    typeof body !== 'string' &&
    !(body instanceof FormData)
  ) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(body);
  }

  const response = await fetch(`${API_ROOT}/api/v1/${rutaPublica(path)}`, {
    ...options,
    body,
    headers,
    credentials: 'include'
  });

  if (response.status === 204) return null;

  const type = response.headers.get('content-type') || '';
  const payload =
    type.includes('application/json') ||
    type.includes('application/problem+json')
      ? await response.json()
      : await response.text();

  if (!response.ok) {
    const mensaje = typeof payload === 'string'
      ? payload
      : payload?.detail || payload?.message || payload?.error;
    const error = new Error(
      mensaje || `Error ${response.status}`
    );
    error.status = response.status;
    throw error;
  }

  return payload;
}

// AUTENTICACIÓN

export const apiLogin = async (email, password) => {
  const respuesta = await apiRequest('auth/login', {
    method: 'POST',
    body: { email, password }
  });
  return respuesta.usuario;
};

export const apiRegister = async user => {
  const {
    run,
    nombre,
    apellidos,
    email,
    password,
    telefono,
    region,
    comuna,
    direccion
  } = user;

  const respuesta = await apiRequest('auth/register', {
    method: 'POST',
    body: {
      run,
      nombre,
      apellidos,
      email,
      password,
      telefono,
      region,
      comuna,
      direccion
    }
  });

  return respuesta.usuario;
};

export const apiCurrentUser = async () =>
  (await apiRequest('auth/me')).usuario;

export const apiLogout = () =>
  apiRequest('auth/logout', { method: 'POST' });

export const apiRefresh = async () =>
  (await apiRequest('auth/refresh', { method: 'POST' })).usuario;

// PRODUCTOS

export const apiProducts = () => apiRequest('products');
export const apiOffers = () => apiRequest('offers');

export const apiProductByCode = codigo =>
  apiRequest(`products/${encodeURIComponent(codigo)}`);

export const apiCreateProduct = product =>
  apiRequest('products', {
    method: 'POST',
    body: product
  });

export const apiUpdateProduct = (codigo, product) =>
  apiRequest(`products/${encodeURIComponent(codigo)}`, {
    method: 'PUT',
    body: product
  });

export const apiDeleteProduct = codigo =>
  apiRequest(`products/${encodeURIComponent(codigo)}`, {
    method: 'DELETE'
  });

// USUARIOS

export const apiUsers = () => apiRequest('users');

export const apiUserById = id =>
  apiRequest(`users/${encodeURIComponent(id)}`);

export const apiCreateUser = user =>
  apiRequest('users', {
    method: 'POST',
    body: user
  });

export const apiUpdateUser = (id, user) =>
  apiRequest(`users/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: user
  });

export const apiDeleteUser = id =>
  apiRequest(`users/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });

// CARRITO DEL USUARIO

export const apiCart = () => apiRequest('cart');

export const apiReplaceCart = articulos =>
  apiRequest('cart', {
    method: 'PUT',
    body: {
      articulos: articulos.map(({ codigo, cantidad }) => ({
        codigo,
        cantidad: Number(cantidad)
      }))
    }
  });

export const apiAddCartItem = articulo =>
  apiRequest('cart/items', {
    method: 'POST',
    body: {
      codigo: articulo.codigo,
      cantidad: Number(articulo.cantidad)
    }
  });

export const apiUpdateCartItem = (codigo, cantidad) =>
  apiRequest(`cart/items/${encodeURIComponent(codigo)}`, {
    method: 'PUT',
    body: {
      codigo,
      cantidad: Number(cantidad)
    }
  });

export const apiDeleteCartItem = codigo =>
  apiRequest(`cart/items/${encodeURIComponent(codigo)}`, {
    method: 'DELETE'
  });

export const apiClearCart = () =>
  apiRequest('cart', { method: 'DELETE' });

// VENTAS Y PEDIDOS

export const apiOrders = () => apiRequest('orders');

export const apiCreateOrder = order =>
  apiRequest('orders', {
    method: 'POST',
    body: order
  });

export const apiUpdateOrderStatus = (id, estado) =>
  apiRequest(
    `orders/${encodeURIComponent(String(id).replace('PED-', ''))}/status`,
    {
      method: 'PUT',
      body: { estado }
    }
  );

// DESPACHOS

export const apiShipments = () => apiRequest('shipments');

export const apiMyShipments = () => apiRequest('shipments/mine');

export const apiCreateShipment = despacho =>
  apiRequest('shipments', {
    method: 'POST',
    body: despacho
  });

const idDespachoApi = id => {
  const valor = String(id).trim();
  return /^DES-/i.test(valor) ? valor.toUpperCase() : `DES-${valor}`;
};

export const apiUpdateShipment = (id, actualizacion) =>
  apiRequest(
    `shipments/${encodeURIComponent(idDespachoApi(id))}`,
    {
      method: 'PUT',
      body: actualizacion
    }
  );

export const apiDeleteShipment = id =>
  apiRequest(
    `shipments/${encodeURIComponent(idDespachoApi(id))}`,
    { method: 'DELETE' }
  );

// REPORTES

function construirRutaReporte(ruta, desde, hasta) {
  const parametros = new URLSearchParams();

  if (desde) parametros.set('desde', desde);
  if (hasta) parametros.set('hasta', hasta);

  const consulta = parametros.toString();
  return consulta ? `${ruta}?${consulta}` : ruta;
}

export const apiSalesReport = (desde, hasta) =>
  apiRequest(construirRutaReporte('reports/sales', desde, hasta));

export const apiDailySales = (desde, hasta) =>
  apiRequest(construirRutaReporte('reports/sales/daily', desde, hasta));

export const apiBestSellingProducts = (desde, hasta) =>
  apiRequest(construirRutaReporte('reports/sales/products', desde, hasta));

export const apiSalesByStatus = (desde, hasta) =>
  apiRequest(construirRutaReporte('reports/sales/status', desde, hasta));

// DEVOLUCIONES

export const apiReturns = pedidoId => {
  const parametros = new URLSearchParams();

  if (pedidoId) parametros.set('pedidoId', pedidoId);

  const consulta = parametros.toString();
  return apiRequest(consulta ? `returns?${consulta}` : 'returns');
};

export const apiReturnById = id =>
  apiRequest(`returns/${encodeURIComponent(id)}`);

export function generarClaveDevolucion() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  if (globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);

    return Array.from(bytes)
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  throw new Error('No fue posible generar una clave segura');
}

export const apiCreateReturn = (solicitud, claveIdempotencia) => {
  if (
    typeof claveIdempotencia !== 'string' ||
    !/^[A-Za-z0-9._:-]{1,64}$/.test(claveIdempotencia)
  ) {
    throw new Error(
      'La clave de idempotencia es obligatoria o inválida'
    );
  }

  return apiRequest('returns', {
    method: 'POST',
    headers: {
      'Idempotency-Key': claveIdempotencia
    },
    body: solicitud
  });
};

// INVENTARIO
export const apiInventory = () => apiRequest('inventory');
export const apiInventoryMovements = () => apiRequest('inventory/movements');
export const apiCreateInventoryMovement = movimiento =>
  apiRequest('inventory/movements', { method: 'POST', body: movimiento });

// PROVEEDORES Y COMPRAS
export const apiSuppliers = () => apiRequest('suppliers');
export const apiCreateSupplier = proveedor =>
  apiRequest('suppliers', { method: 'POST', body: proveedor });
export const apiUpdateSupplier = (id, proveedor) =>
  apiRequest(`suppliers/${encodeURIComponent(id)}`, { method: 'PUT', body: proveedor });
export const apiDeleteSupplier = id =>
  apiRequest(`suppliers/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const apiPurchases = () => apiRequest('purchases');
export const apiCreatePurchase = orden =>
  apiRequest('purchases', { method: 'POST', body: orden });
export const apiUpdatePurchase = (id, orden) =>
  apiRequest(`purchases/${encodeURIComponent(id)}`, { method: 'PUT', body: orden });
export const apiReceivePurchase = id =>
  apiRequest(`purchases/${encodeURIComponent(id)}/receipt`, { method: 'PUT' });
export const apiDeletePurchase = id =>
  apiRequest(`purchases/${encodeURIComponent(id)}`, { method: 'DELETE' });

// HISTORIAL DE REPORTES Y PAGOS
export const apiPaymentByOrder = id =>
  apiRequest(`payments/${encodeURIComponent(String(id).replace('PED-', ''))}`);
export const apiSavedReports = () => apiRequest('reports/history');
export const apiSaveReport = (nombre, descripcion, desde, hasta) => {
  const params = new URLSearchParams({ nombre });
  if (descripcion) params.set('descripcion', descripcion);
  if (desde) params.set('desde', desde);
  if (hasta) params.set('hasta', hasta);
  return apiRequest(`reports/history?${params}`, { method: 'POST' });
};
export const apiRenameSavedReport = (id, solicitud) =>
  apiRequest(`reports/history/${encodeURIComponent(id)}`, { method: 'PUT', body: solicitud });
export const apiDeleteSavedReport = id =>
  apiRequest(`reports/history/${encodeURIComponent(id)}`, { method: 'DELETE' });
