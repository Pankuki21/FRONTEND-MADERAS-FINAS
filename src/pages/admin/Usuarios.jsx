import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  apiUsers,
  apiCreateUser,
  apiUpdateUser,
  apiDeleteUser
} from '../../api';

import {
  correoValido,
  runValido,
  telefonoValido
} from '../../data/validaciones';

import {
  regionesChile,
  obtenerComunas
} from '../../data/ubicaciones';

const USUARIO_VACIO = {
  run: '',
  nombre: '',
  apellidos: '',
  email: '',
  telefono: '',
  region: '',
  comuna: '',
  direccion: '',
  password: '',
  tipo: 'Cliente'
};

export default function Usuarios() {

  const [usuarios, setUsuarios] = useState([]);
  const [usuario, setUsuario] = useState(USUARIO_VACIO);
  const [editando, setEditando] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);

  const cargarUsuarios = async () => {
    setCargando(true);

    try {
      const datos = await apiUsers();
      setUsuarios(datos);
      setError('');
    } catch (err) {
      setError(
        err.message || 'No se pudieron cargar los usuarios.'
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarUsuarios();
  }, []);

  const manejarCambio = (e) => {
    const { name, value } = e.target;

    setUsuario(actual => ({
      ...actual,
      [name]: value,
      ...(name === 'region' ? { comuna: '' } : {})
    }));
  };

  const limpiarFormulario = () => {
    setUsuario({ ...USUARIO_VACIO });
    setEditando(null);
  };

  const validar = () => {

    if (!runValido(usuario.run)) {
      return 'Ingresa un RUN válido, sin puntos ni guion.';
    }

    if (
      !usuario.nombre.trim() ||
      usuario.nombre.trim().length > 50
    ) {
      return 'Ingresa un nombre válido.';
    }

    if (
      !usuario.apellidos.trim() ||
      usuario.apellidos.trim().length > 100
    ) {
      return 'Ingresa apellidos válidos.';
    }

    if (!correoValido(usuario.email)) {
      return 'Ingresa un correo @duoc.cl, @profesor.duoc.cl o @gmail.com.';
    }

    if (
      usuario.telefono &&
      !telefonoValido(usuario.telefono)
    ) {
      return 'Ingresa un teléfono chileno válido.';
    }

    if (
      !usuario.region ||
      !obtenerComunas(usuario.region).includes(usuario.comuna)
    ) {
      return 'Selecciona una región y comuna válidas.';
    }

    if (
      !usuario.direccion.trim() ||
      usuario.direccion.trim().length > 300
    ) {
      return 'Ingresa una dirección válida.';
    }

    if (editando === null || usuario.password !== '') {
      if (
        usuario.password.length < 8 ||
        !usuario.password.trim()
      ) {
        return 'La contraseña debe tener al menos 8 caracteres.';
      }

      if (
        new TextEncoder().encode(usuario.password).length > 72
      ) {
        return 'La contraseña es demasiado larga.';
      }
    }

    return null;
  };

  const guardarUsuario = async (e) => {
    e.preventDefault();

    if (procesando) return;

    setError('');
    setMensaje('');

    const errorValidacion = validar();

    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }

    const datos = {
      ...usuario,
      run: usuario.run.trim().toUpperCase(),
      nombre: usuario.nombre.trim(),
      apellidos: usuario.apellidos.trim(),
      email: usuario.email.trim().toLowerCase(),
      telefono: usuario.telefono.trim(),
      direccion: usuario.direccion.trim()
    };

    setProcesando(true);

    try {

      if (editando !== null) {

        await apiUpdateUser(editando, datos);

        setMensaje(
          'Usuario actualizado correctamente.'
        );

      } else {

        await apiCreateUser(datos);

        setMensaje(
          'Usuario creado correctamente.'
        );
      }

      limpiarFormulario();
      await cargarUsuarios();

    } catch (err) {

      setError(
        err.message || 'No se pudo guardar el usuario.'
      );

    } finally {
      setProcesando(false);
    }
  };

  const editarUsuario = (u) => {

    setEditando(u.id);

    setUsuario({
      run: u.run || '',
      nombre: u.nombre || '',
      apellidos: u.apellidos || '',
      email: u.email || '',
      telefono: u.telefono || '',
      region: u.region || '',
      comuna: u.comuna || '',
      direccion: u.direccion || '',
      tipo: u.tipo || 'Cliente',
      password: ''
    });

    setError('');
    setMensaje('');

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  const eliminarUsuario = async (u) => {

    if (procesando) return;

    const confirmar = window.confirm(
      `¿Deseas eliminar al usuario ${u.nombre} ${u.apellidos}?`
    );

    if (!confirmar) return;

    setError('');
    setMensaje('');
    setProcesando(true);

    try {

      await apiDeleteUser(u.id);

      if (editando === u.id) {
        limpiarFormulario();
      }

      setMensaje(
        'Usuario eliminado correctamente.'
      );

      await cargarUsuarios();

    } catch (err) {

      setError(
        err.message || 'No se pudo eliminar el usuario.'
      );

    } finally {
      setProcesando(false);
    }
  };

  const usuariosFiltrados = usuarios.filter(u => {

    const texto = [
      u.run,
      u.nombre,
      u.apellidos,
      u.email,
      u.tipo
    ].join(' ').toLowerCase();

    return texto.includes(
      busqueda.trim().toLowerCase()
    );
  });

  return (

    <section className="container py-5">

      <Link
        to="/admin"
        className="btn btn-outline-madera mb-3"
      >
        Volver al panel
      </Link>

      <p className="eyebrow mb-1">
        Administración
      </p>

      <h1 className="orders-title mb-2">
        Gestión de usuarios
      </h1>

      <p className="text-muted mb-4">
        Administra las cuentas de clientes,
        vendedores y administradores.
      </p>

      {error && (
        <div
          className="alert alert-danger"
          role="alert"
        >
          {error}
        </div>
      )}

      {mensaje && (
        <div
          className="alert alert-success"
          role="status"
        >
          {mensaje}
        </div>
      )}

      <div className="card shadow-sm mb-4">

        <div className="card-header fw-bold">

          {editando !== null
            ? 'Editar usuario'
            : 'Crear usuario'}

        </div>

        <div className="card-body">

          <form
            onSubmit={guardarUsuario}
            noValidate
          >

            <div className="row g-3">

              <div className="col-12 col-md-4">

                <label
                  htmlFor="admin-usuario-run"
                  className="form-label"
                >
                  RUN
                </label>

                <input
                  id="admin-usuario-run"
                  name="run"
                  className="form-control"
                  value={usuario.run}
                  onChange={manejarCambio}
                  maxLength={9}
                  placeholder="Sin puntos ni guion"
                  required
                />

              </div>

              <div className="col-12 col-md-4">

                <label
                  htmlFor="admin-usuario-nombre"
                  className="form-label"
                >
                  Nombre
                </label>

                <input
                  id="admin-usuario-nombre"
                  name="nombre"
                  className="form-control"
                  value={usuario.nombre}
                  onChange={manejarCambio}
                  maxLength={50}
                  autoComplete="given-name"
                  required
                />

              </div>

              <div className="col-12 col-md-4">

                <label
                  htmlFor="admin-usuario-apellidos"
                  className="form-label"
                >
                  Apellidos
                </label>

                <input
                  id="admin-usuario-apellidos"
                  name="apellidos"
                  className="form-control"
                  value={usuario.apellidos}
                  onChange={manejarCambio}
                  maxLength={100}
                  autoComplete="family-name"
                  required
                />

              </div>

              <div className="col-12 col-md-6">

                <label
                  htmlFor="admin-usuario-email"
                  className="form-label"
                >
                  Correo electrónico
                </label>

                <input
                  id="admin-usuario-email"
                  type="email"
                  name="email"
                  className="form-control"
                  value={usuario.email}
                  onChange={manejarCambio}
                  maxLength={100}
                  autoComplete="email"
                  required
                />

              </div>

              <div className="col-12 col-md-6">

                <label
                  htmlFor="admin-usuario-password"
                  className="form-label"
                >
                  {editando !== null
                    ? 'Nueva contraseña (opcional)'
                    : 'Contraseña'}
                </label>

                <input
                  id="admin-usuario-password"
                  type="password"
                  name="password"
                  className="form-control"
                  value={usuario.password}
                  onChange={manejarCambio}
                  minLength={8}
                  autoComplete="new-password"
                  required={editando === null}
                />

                <small className="text-muted">

                  {editando !== null
                    ? 'Déjala vacía para conservar la contraseña actual.'
                    : 'Mínimo 8 caracteres.'}

                </small>

              </div>

              <div className="col-12 col-md-6">

                <label
                  htmlFor="admin-usuario-telefono"
                  className="form-label"
                >
                  Teléfono (opcional)
                </label>

                <input
                  id="admin-usuario-telefono"
                  type="tel"
                  name="telefono"
                  className="form-control"
                  value={usuario.telefono}
                  onChange={manejarCambio}
                  placeholder="+56912345678"
                  maxLength={20}
                  autoComplete="tel"
                />

              </div>

              <div className="col-12 col-md-6">

                <label
                  htmlFor="admin-usuario-tipo"
                  className="form-label"
                >
                  Tipo de usuario
                </label>

                <select
                  id="admin-usuario-tipo"
                  name="tipo"
                  className="form-select"
                  value={usuario.tipo}
                  onChange={manejarCambio}
                  required
                >

                  <option value="Cliente">
                    Cliente
                  </option>

                  <option value="Vendedor">
                    Vendedor
                  </option>

                  <option value="Admin">
                    Administrador
                  </option>

                </select>

              </div>

              <div className="col-12 col-md-6">

                <label
                  htmlFor="admin-usuario-region"
                  className="form-label"
                >
                  Región
                </label>

                <select
                  id="admin-usuario-region"
                  name="region"
                  className="form-select"
                  value={usuario.region}
                  onChange={manejarCambio}
                  required
                >

                  <option value="">
                    Seleccione región
                  </option>

                  {regionesChile.map(({ region }) => (

                    <option
                      key={region}
                      value={region}
                    >
                      {region}
                    </option>

                  ))}

                </select>

              </div>

              <div className="col-12 col-md-6">

                <label
                  htmlFor="admin-usuario-comuna"
                  className="form-label"
                >
                  Comuna
                </label>

                <select
                  id="admin-usuario-comuna"
                  name="comuna"
                  className="form-select"
                  value={usuario.comuna}
                  onChange={manejarCambio}
                  disabled={!usuario.region}
                  required
                >

                  <option value="">
                    Seleccione comuna
                  </option>

                  {obtenerComunas(usuario.region).map(comuna => (

                    <option
                      key={comuna}
                      value={comuna}
                    >
                      {comuna}
                    </option>

                  ))}

                </select>

              </div>

              <div className="col-12">

                <label
                  htmlFor="admin-usuario-direccion"
                  className="form-label"
                >
                  Dirección
                </label>

                <input
                  id="admin-usuario-direccion"
                  name="direccion"
                  className="form-control"
                  value={usuario.direccion}
                  onChange={manejarCambio}
                  maxLength={300}
                  autoComplete="street-address"
                  required
                />

              </div>

            </div>

            <div className="d-flex flex-wrap gap-2 mt-4">

              <button
                type="submit"
                className="btn btn-madera"
                disabled={procesando}
              >

                {procesando
                  ? 'Procesando...'
                  : editando !== null
                    ? 'Guardar cambios'
                    : 'Crear usuario'}

              </button>

              {editando !== null && (

                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={limpiarFormulario}
                  disabled={procesando}
                >
                  Cancelar
                </button>

              )}

            </div>

          </form>

        </div>

      </div>

      <div className="card shadow-sm">

        <div className="card-header fw-bold">
          Usuarios registrados ({usuarios.length})
        </div>

        <div className="card-body">

          <label
            htmlFor="buscar-usuario"
            className="form-label"
          >
            Buscar usuario
          </label>

          <input
            id="buscar-usuario"
            type="search"
            className="form-control mb-4"
            placeholder="Buscar por RUN, nombre, correo o rol"
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
          />

          {cargando ? (

            <p
              className="text-center py-4"
              role="status"
            >
              Cargando usuarios...
            </p>

          ) : (

            <div className="table-responsive">

              <table className="table table-striped table-hover align-middle">

                <thead className="table-dark">

                  <tr>
                    <th scope="col">RUN</th>
                    <th scope="col">Nombre</th>
                    <th scope="col">Correo electrónico</th>
                    <th scope="col">Tipo</th>
                    <th scope="col">Acciones</th>
                  </tr>

                </thead>

                <tbody>

                  {usuariosFiltrados.map(u => (

                    <tr key={u.id}>

                      <td>{u.run || '—'}</td>

                      <td>
                        {u.nombre} {u.apellidos}
                      </td>

                      <td>{u.email}</td>

                      <td>

                        <span className="badge user-role-badge">

                          {u.tipo === 'Admin'
                            ? 'Administrador'
                            : u.tipo}

                        </span>

                      </td>

                      <td>

                        <div className="d-flex flex-wrap gap-2">

                          <button
                            type="button"
                            className="btn btn-outline-madera btn-sm"
                            onClick={() => editarUsuario(u)}
                            disabled={procesando}
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => eliminarUsuario(u)}
                            disabled={procesando}
                          >
                            Eliminar
                          </button>

                        </div>

                      </td>

                    </tr>

                  ))}

                  {!usuariosFiltrados.length && (

                    <tr>

                      <td
                        colSpan={5}
                        className="text-center py-4"
                      >
                        No se encontraron usuarios.
                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>

          )}

        </div>

      </div>

    </section>

  );
}