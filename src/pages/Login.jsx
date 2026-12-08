import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { apiLogin } from '../api';
import { correoValido } from '../data/validaciones';

export default function Login({ usuarioActual, setUsuarioActual }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const manejarEnvio = async (e) => {
    e.preventDefault();
    const correo = email.trim().toLowerCase();
    if (!correoValido(correo) || !password) { setError('Ingresa un correo válido y tu contraseña.'); return; }
    setEnviando(true); setError('');
    try {
      const usuario = await apiLogin(correo, password);
      setUsuarioActual(usuario);
      const regreso = location.state?.from;
      navigate(regreso || (usuario.tipo === 'Admin' ? '/admin' : usuario.tipo === 'Vendedor' ? '/pedidos' : '/'), { replace: true });
    } catch (err) { setError(err.message || 'Correo electrónico o contraseña incorrectos.'); }
    finally { setEnviando(false); }
  };

  return (
    <div className="container py-5"><div className="row justify-content-center"><div className="col-12 col-md-8 col-lg-5">
      <div className="card shadow-sm"><div className="card-header fw-bold">Iniciar Sesión</div><div className="card-body">
        {usuarioActual ? <div className="alert alert-success mb-0">Sesión iniciada como {usuarioActual.nombre}.</div> : <>
          {error && <div className="alert alert-danger" role="alert">{error}</div>}
          <form onSubmit={manejarEnvio}>
            <div className="mb-3"><label className="form-label fw-semibold" htmlFor="login-email">Correo electrónico</label><input id="login-email" type="email" className="form-control" name="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required /></div>
            <div className="mb-3"><label className="form-label fw-semibold" htmlFor="login-password">Contraseña</label><input id="login-password" type="password" className="form-control" name="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required /></div>
            <button type="submit" className="btn btn-madera" disabled={enviando}>{enviando?'Ingresando…':'Iniciar Sesión'}</button>
          </form><p className="login-register-prompt mb-0 mt-4">¿No tienes cuenta? <Link to="/registro">Regístrate aquí</Link></p>
        </>}
      </div></div>
    </div></div></div>
  );
}
