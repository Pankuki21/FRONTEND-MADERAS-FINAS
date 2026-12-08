import { correoValido, telefonoValido, runValido, contrasenaValida, textoValido } from '../../src/data/validaciones.js';

describe('Validaciones', () => {
  it('acepta correos permitidos y rechaza otros dominios', () => {
    expect(correoValido('persona@duoc.cl')).toBe(true);
    expect(correoValido('persona@example.com')).toBe(false);
  });

  it('valida teléfonos chilenos y RUN', () => {
    expect(telefonoValido('+56912345678')).toBe(true);
    expect(telefonoValido('123')).toBe(false);
    expect(runValido('111111111')).toBe(true);
    expect(runValido('111111112')).toBe(false);
  });

  it('rechaza correos nulos, demasiado largos y dominios no permitidos', () => {
    expect(correoValido(null)).toBe(false);
    expect(correoValido(`${'a'.repeat(96)}@duoc.cl`)).toBe(false);
    expect(correoValido('persona@profesor.duoc.cl')).toBe(true);
  });

  it('valida extremos y conversiones de teléfonos, contraseñas y textos', () => {
    expect(telefonoValido(null)).toBe(false);
    expect(telefonoValido('56 9-1234-5678')).toBe(true);
    expect(contrasenaValida('12345678')).toBe(true);
    expect(contrasenaValida('       ')).toBe(false);
    expect(contrasenaValida(null)).toBe(false);
    expect(textoValido('  nombre  ', 10)).toBe(true);
    expect(textoValido('   ', 10)).toBe(false);
    expect(textoValido('demasiado largo', 4)).toBe(false);
    expect(textoValido(null)).toBe(false);
  });

  it('cubre resultados especiales del dígito verificador RUN', () => {
    expect(runValido(null)).toBe(false);
    expect(runValido('000000000')).toBe(false);
    expect(runValido('11111111K')).toBe(false);
    expect(runValido('12345')).toBe(false);
  });
});
