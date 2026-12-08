import { useEffect, useRef, useState } from 'react';

import {
  BrowserRouter,
  Navigate,
  Route,
  Routes
} from 'react-router-dom';

import Navbar from './components/Navbar';
import Footer from './components/Footer';

import Inicio from './pages/home/Inicio';
import BlogDetalle from './pages/BlogDetalle';
import Productos from './pages/Productos';
import Categorias from './pages/Categorias';
import Ofertas from './pages/Ofertas';
import ProductoDetalle from './pages/ProductoDetalle';

import Login from './pages/Login';
import Registro from './pages/Registro';

import PanelAdmin from './pages/admin/Inicio';
import Usuarios from './pages/admin/Usuarios';
import ProductosAdmin from './pages/admin/Productos';
import Ventas from './pages/admin/Ventas';
import Devoluciones from './pages/admin/Devoluciones';
import Despachos from './pages/admin/Despachos';

import Pedidos from './pages/vendedor/Pedidos';
import PedidosConsulta from './pages/vendedor/PedidosConsulta';

import Carrito from './pages/Carrito';
import Checkout from './pages/Checkout';
import ResultadoCompra from './pages/ResultadoCompra';
import MisDespachos from './pages/MisDespachos';
import Inventario from './pages/admin/Inventario';
import Compras from './pages/admin/Compras';
import HistorialReportes from './pages/admin/HistorialReportes';
import Pagos from './pages/admin/Pagos';

import {
  guardarCarrito,
  guardarCatalogoProductos,
  obtenerCarrito
} from './data/mockData';

import {
  apiCart,
  apiClearCart,
  apiCurrentUser,
  apiLogout,
  apiProducts,
  apiReplaceCart
} from './api';

function combinarCarritos(carritoLocal, carritoRemoto, productos) {
  const catalogo = new Map(
    productos.map(producto => [producto.codigo, producto])
  );
  const cantidades = new Map();

  for (const item of carritoRemoto || []) {
    const producto = catalogo.get(item.codigo);

    if (!producto || Number(producto.stock) < 1) {
      continue;
    }

    cantidades.set(
      item.codigo,
      Math.min(
        Number(item.cantidad) || 1,
        Number(producto.stock)
      )
    );
  }

  for (const item of carritoLocal || []) {
    const producto = catalogo.get(item.codigo);

    if (!producto || Number(producto.stock) < 1) {
      continue;
    }

    const cantidadRemota = cantidades.get(item.codigo) || 0;
    const cantidadLocal = Number(item.cantidad) || 1;

    cantidades.set(
      item.codigo,
      Math.min(
        Math.max(cantidadRemota, cantidadLocal),
        Number(producto.stock)
      )
    );
  }

  return Array.from(cantidades.entries()).map(
    ([codigo, cantidad]) => ({
      ...catalogo.get(codigo),
      cantidad
    })
  );
}

export function RutasApp({
  usuarioActual,
  iniciarSesion,
  carrito,
  setCarrito
}) {
  const tipo = String(
    usuarioActual?.tipo || ''
  ).trim().toLowerCase();

  const esPersonal = ['admin', 'vendedor'].includes(tipo);

  const destinoPersonal = tipo === 'admin'
    ? '/admin'
    : '/pedidos';

  const protegerRuta = (roles, pagina) => {
    if (!usuarioActual) {
      return <Navigate to="/login" replace />;
    }

    return roles.includes(tipo)
      ? pagina
      : <Navigate to="/" replace />;
  };

  const protegerTienda = pagina =>
    esPersonal
      ? <Navigate to={destinoPersonal} replace />
      : pagina;

  return (
    <Routes>
      <Route
        path="/"
        element={<Inicio modoInterno={esPersonal} />}
      />

      <Route
        path="/blog/:slug"
        element={<BlogDetalle />}
      />

      <Route
        path="/productos"
        element={protegerTienda(
          <Productos setCarrito={setCarrito} />
        )}
      />

      <Route
        path="/productos/:codigo"
        element={protegerTienda(<ProductoDetalle />)}
      />

      <Route
        path="/categorias"
        element={protegerTienda(<Categorias />)}
      />

      <Route
        path="/ofertas"
        element={protegerTienda(<Ofertas setCarrito={setCarrito} />)}
      />

      <Route
        path="/login"
        element={
          <Login
            usuarioActual={usuarioActual}
            setUsuarioActual={iniciarSesion}
          />
        }
      />

      <Route
        path="/registro"
        element={
          <Registro setUsuarioActual={iniciarSesion} />
        }
      />

      <Route
        path="/pedidos"
        element={protegerRuta(
          ['vendedor', 'admin'],
          <Pedidos />
        )}
      />

      <Route
        path="/despachos"
        element={protegerRuta(
          ['vendedor', 'admin'],
          <Despachos modoVendedor={tipo === 'vendedor'} />
        )}
      />

      <Route
        path="/mis-despachos"
        element={protegerRuta(['cliente'], <MisDespachos />)}
      />

      <Route
        path="/carrito"
        element={protegerTienda(
          <Carrito
            carrito={carrito}
            setCarrito={setCarrito}
          />
        )}
      />

      <Route
        path="/checkout"
        element={
          usuarioActual
            ? protegerTienda(
                <Checkout
                  carrito={carrito}
                  setCarrito={setCarrito}
                  usuarioActual={usuarioActual}
                />
              )
            : (
              <Navigate
                to="/login"
                state={{ from: '/checkout' }}
                replace
              />
            )
        }
      />

      <Route
        path="/resultado-pago/:estado"
        element={protegerTienda(<ResultadoCompra />)}
      />

      <Route
        path="/admin"
        element={protegerRuta(['admin'], <PanelAdmin />)}
      />

      <Route
        path="/admin/usuarios"
        element={protegerRuta(['admin'], <Usuarios />)}
      />

      <Route
        path="/admin/productos"
        element={protegerRuta(['admin'], <ProductosAdmin />)}
      />

      <Route
        path="/admin/ventas"
        element={protegerRuta(['admin'], <Ventas />)}
      />

      <Route
        path="/admin/devoluciones"
        element={protegerRuta(['admin'], <Devoluciones />)}
      />

      <Route
        path="/admin/despachos"
        element={protegerRuta(['admin'], <Despachos />)}
      />

      <Route path="/admin/inventario" element={protegerRuta(['admin'], <Inventario />)} />
      <Route path="/admin/compras" element={protegerRuta(['admin'], <Compras />)} />
      <Route path="/admin/reportes/historial" element={protegerRuta(['admin'], <HistorialReportes />)} />
      <Route path="/admin/pagos" element={protegerRuta(['admin'], <Pagos />)} />
    </Routes>
  );
}

export default function App() {
  const [usuarioActual, setUsuarioActual] = useState(null);
  const [sesionLista, setSesionLista] = useState(false);
  const [productos, setProductos] = useState([]);
  const [carrito, setCarritoEstado] = useState(() => obtenerCarrito());

  const carritoRef = useRef(carrito);
  const usuarioRef = useRef(usuarioActual);
  const sincronizacionRef = useRef(0);

  useEffect(() => {
    carritoRef.current = carrito;
  }, [carrito]);

  useEffect(() => {
    usuarioRef.current = usuarioActual;
  }, [usuarioActual]);

  useEffect(() => {
    let activo = true;

    Promise.all([
      apiCurrentUser().catch(() => null),
      apiProducts().catch(() => null)
    ])
      .then(([usuario, catalogo]) => {
        if (!activo) return;

        setUsuarioActual(usuario);

        if (Array.isArray(catalogo)) {
          guardarCatalogoProductos(catalogo);
          setProductos(catalogo);
        }
      })
      .finally(() => {
        if (activo) {
          setSesionLista(true);
        }
      });

    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    if (!sesionLista || !usuarioActual || productos.length === 0) {
      return undefined;
    }

    const identificador = ++sincronizacionRef.current;
    let activo = true;

    async function sincronizarCarrito() {
      try {
        const respuesta = await apiCart();
        const remoto = Array.isArray(respuesta?.articulos)
          ? respuesta.articulos
          : [];

        const combinado = combinarCarritos(
          carritoRef.current,
          remoto,
          productos
        );

        if (!activo || identificador !== sincronizacionRef.current) {
          return;
        }

        guardarCarrito(combinado);
        carritoRef.current = combinado;
        setCarritoEstado(combinado);

        if (combinado.length === 0) {
          await apiClearCart();
        } else {
          await apiReplaceCart(combinado);
        }
      } catch {
        // Se mantiene el carrito local si el servicio no está disponible.
      }
    }

    sincronizarCarrito();

    return () => {
      activo = false;
    };
  }, [sesionLista, usuarioActual, productos]);

  const setCarrito = nuevoValor => {
    const actual = carritoRef.current;
    const siguiente = typeof nuevoValor === 'function'
      ? nuevoValor(actual)
      : nuevoValor;
    const carritoSeguro = Array.isArray(siguiente)
      ? siguiente
      : [];

    carritoRef.current = carritoSeguro;
    guardarCarrito(carritoSeguro);
    setCarritoEstado(carritoSeguro);

    if (!usuarioRef.current) {
      return;
    }

    const operacion = carritoSeguro.length === 0
      ? apiClearCart()
      : apiReplaceCart(carritoSeguro);

    operacion.catch(() => {
      // La copia local se conserva para no perder el carrito del usuario.
    });
  };

  const cerrarSesion = async () => {
    try {
      await apiLogout();
    } finally {
      setUsuarioActual(null);
      carritoRef.current = obtenerCarrito();
      setCarritoEstado(carritoRef.current);
    }
  };

  const cantidadTotalCarrito = carrito.reduce(
    (total, item) => total + (Number(item.cantidad) || 1),
    0
  );

  if (!sesionLista) {
    return (
      <div className="container py-5 text-center" role="status">
        Cargando sesión…
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="d-flex flex-column min-vh-100">
        <Navbar
          usuarioActual={usuarioActual}
          cerrarSesion={cerrarSesion}
          cantidadCarrito={cantidadTotalCarrito}
        />

        <main className="flex-grow-1">
          <RutasApp
            usuarioActual={usuarioActual}
            iniciarSesion={setUsuarioActual}
            carrito={carrito}
            setCarrito={setCarrito}
          />
        </main>

        <Footer usuarioActual={usuarioActual} />
      </div>
    </BrowserRouter>
  );
}
