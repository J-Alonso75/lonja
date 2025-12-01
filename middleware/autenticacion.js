// SOLO para web (sesiones)
export const requiereAutenticacion = (req, res, next) => {
  if (!req.session.usuario) {
    return res.redirect('/credenciales/login?error=Debes+iniciar+sesión');
  }
  // 🔥 PASAR SIEMPRE USUARIO A VISTAS
  res.locals.usuario = req.session.usuario;
  next();
};

export const requiereAdmin = (req, res, next) => {
  if (!req.session.usuario) {
    return res.redirect('/credenciales/login?error=Debes+iniciar+sesión');
  }
  
  // 🔥 PASAR USUARIO A VISTAS PRIMERO
  res.locals.usuario = req.session.usuario;
  
  if (!req.session.usuario.roles.includes('administrador')) {
    return res.status(403).render('error', {
      mensaje: 'Acceso denegado. Se requieren permisos de administrador.',
      codigo: 403
    });
  }
  next();
};

// Middleware simple que SIEMPRE pasa usuario a vistas
export const pasarUsuarioVista = (req, res, next) => {
  if (req.session && req.session.usuario) {
    res.locals.usuario = req.session.usuario;
  } else {
    res.locals.usuario = null;
  }
  next();
};