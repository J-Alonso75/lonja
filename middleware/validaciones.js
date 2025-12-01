// Validaciones (ya está bien)
export const validarRegistro = (req, res, next) => {
  const { nombre, correo, password, confirmar_password } = req.body;
  const errores = [];

  if (!nombre || nombre.length < 2) {
    errores.push('El nombre debe tener al menos 2 caracteres');
  }

  if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    errores.push('El formato del correo es inválido');
  }

  if (!password || password.length < 4) {
    errores.push('La contraseña debe tener al menos 4 caracteres');
  }

  if (password !== confirmar_password) {
    errores.push('Las contraseñas no coinciden');
  }

  if (errores.length > 0) {
    return res.redirect(`/credenciales/alta?error=${encodeURIComponent(errores.join(', '))}&nombre=${encodeURIComponent(nombre || '')}&correo=${encodeURIComponent(correo || '')}`);
  }

  next();
};