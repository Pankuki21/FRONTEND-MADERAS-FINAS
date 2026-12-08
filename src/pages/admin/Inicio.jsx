import { Link } from 'react-router-dom';

export default function Inicio() {

  return (

    <section className="container-fluid admin-dashboard py-4 px-3 px-lg-4">

      <h1 className="admin-dashboard-title">
        Panel de administración
      </h1>

      <p className="admin-dashboard-intro">
        Bienvenido al sistema de administración de Maderas Finas.
      </p>

      <p className="admin-dashboard-intro mb-5">
        Desde este panel puedes gestionar productos, pedidos, usuarios,
        reportes de ventas, despachos y devoluciones del sistema.
      </p>

      <div className="row g-4">

        {/* GESTION DE PRODUCTOS */}

        <div className="col-12 col-md-6 col-lg-3">

          <article className="card admin-dashboard-card h-100">

            <div className="card-body d-flex flex-column">

              <h2>Productos</h2>

              <p>
                Consulta y administra los productos
                disponibles en la tienda.
              </p>

              <Link
                to="/admin/productos"
                className="btn btn-madera mt-auto align-self-start"
              >
                Gestionar productos
              </Link>

            </div>

          </article>

        </div>

        {/* GESTION DE USUARIOS */}

        <div className="col-12 col-md-6 col-lg-3">

          <article className="card admin-dashboard-card h-100">

            <div className="card-body d-flex flex-column">

              <h2>Usuarios</h2>

              <p>
                Consulta y administra las cuentas de
                clientes, vendedores y administradores.
              </p>

              <Link
                to="/admin/usuarios"
                className="btn btn-madera mt-auto align-self-start"
              >
                Gestionar usuarios
              </Link>

            </div>

          </article>

        </div>

        {/* GESTIÓN DE PEDIDOS / ÓRDENES */}

        <div className="col-12 col-md-6 col-lg-3">

          <article className="card admin-dashboard-card h-100">

            <div className="card-body d-flex flex-column">

              <h2>Pedidos</h2>

              <p>
                Registra pedidos y administra sus estados
                durante la preparación de la compra.
              </p>

              <Link
                to="/pedidos"
                className="btn btn-madera mt-auto align-self-start"
              >
                Gestionar pedidos
              </Link>

            </div>

          </article>

        </div>

        {/* REPORTES DE VENTAS */}

        <div className="col-12 col-md-6 col-lg-3">

          <article className="card admin-dashboard-card h-100">

            <div className="card-body d-flex flex-column">

              <h2>Reporte de ventas</h2>

              <p>
                Consulta indicadores comerciales,
                montos de pedidos, ticket promedio
                y productos más vendidos.
              </p>

              <Link
                to="/admin/ventas"
                className="btn btn-madera mt-auto align-self-start"
              >
                Ver reporte de ventas
              </Link>

            </div>

          </article>

        </div>

        {/* GESTION DE DEVOLUCIONES */}

        <div className="col-12 col-md-6 col-lg-3">

          <article className="card admin-dashboard-card h-100">

            <div className="card-body d-flex flex-column">

              <h2>Devoluciones</h2>

              <p>
                Registra devoluciones parciales y totales,
                consulta su historial y administra
                la reposición de inventario.
              </p>

              <Link
                to="/admin/devoluciones"
                className="btn btn-madera mt-auto align-self-start"
              >
                Gestionar devoluciones
              </Link>

            </div>

          </article>

        </div>

        {/* GESTIÓN DE DESPACHOS */}

        <div className="col-12 col-md-6 col-lg-3">

          <article className="card admin-dashboard-card h-100">

            <div className="card-body d-flex flex-column">

              <h2>Despachos</h2>

              <p>
                Consulta los envíos y administra su estado,
                transportista y código de seguimiento.
              </p>

              <Link
                to="/admin/despachos"
                className="btn btn-madera mt-auto align-self-start"
              >
                Gestionar despachos
              </Link>

            </div>

          </article>

        </div>

        <div className="col-12 col-md-6 col-lg-3"><article className="card admin-dashboard-card h-100"><div className="card-body d-flex flex-column"><h2>Inventario</h2><p>Consulta existencias, registra ajustes y revisa movimientos.</p><Link to="/admin/inventario" className="btn btn-madera mt-auto align-self-start">Gestionar inventario</Link></div></article></div>
        <div className="col-12 col-md-6 col-lg-3"><article className="card admin-dashboard-card h-100"><div className="card-body d-flex flex-column"><h2>Proveedores y compras</h2><p>Mantén proveedores, crea órdenes y registra recepciones.</p><Link to="/admin/compras" className="btn btn-madera mt-auto align-self-start">Gestionar compras</Link></div></article></div>
        <div className="col-12 col-md-6 col-lg-3"><article className="card admin-dashboard-card h-100"><div className="card-body d-flex flex-column"><h2>Pagos</h2><p>Consulta los pagos asociados a las ventas y sus referencias.</p><Link to="/admin/pagos" className="btn btn-madera mt-auto align-self-start">Consultar pagos</Link></div></article></div>
        <div className="col-12 col-md-6 col-lg-3"><article className="card admin-dashboard-card h-100"><div className="card-body d-flex flex-column"><h2>Historial de reportes</h2><p>Renombra y elimina reportes guardados.</p><Link to="/admin/reportes/historial" className="btn btn-madera mt-auto align-self-start">Ver historial</Link></div></article></div>

      </div>

    </section>

  );
}
