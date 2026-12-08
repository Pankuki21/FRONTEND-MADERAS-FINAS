export function correoValido(correo) {
  const email = String(correo ?? '')
    .trim()
    .toLowerCase();

  if (email.length > 100) return false;

  const patron =
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@(duoc\.cl|profesor\.duoc\.cl|gmail\.com)$/i;

  return patron.test(email);
}

export function runValido(run) {
  const valor = String(run ?? '')
    .trim()
    .toUpperCase();

  if (!/^\d{6,8}[\dK]$/.test(valor)) {
    return false;
  }

  const cuerpo = valor.slice(0, -1);
  const digito = valor.slice(-1);

  if (Number(cuerpo) === 0) return false;

  let suma = 0;
  let multiplicador = 2;

  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * multiplicador;
    multiplicador =
      multiplicador === 7 ? 2 : multiplicador + 1;
  }

  const resultado = 11 - (suma % 11);

  const digitoEsperado =
    resultado === 11
      ? '0'
      : resultado === 10
        ? 'K'
        : String(resultado);

  return digito === digitoEsperado;
}

export function telefonoValido(telefono) {
  const numero = String(telefono ?? '')
    .trim()
    .replace(/[\s-]/g, '');

  return /^(?:\+?56)?9\d{8}$/.test(numero);
}

export function contrasenaValida(password) {
  return typeof password === 'string'
    && password.length >= 8
    && password.trim().length > 0;
}

export function textoValido(texto, maximo = 100) {
  const valor = String(texto ?? '').trim();

  return valor.length > 0
    && valor.length <= maximo;
}