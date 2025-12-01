import Comprador from '../models/Comprador.js';

export const verificarPerfilComprador = async (req, res, next) => {
  try {
    const usuario = req.session.usuario || req.user || {};
    
    // Si no está autenticado, continuar
    if (!usuario.id) return next();

    // Si es administrador, no necesita perfil de comprador
    if (usuario.roles && usuario.roles.includes('administrador')) {
      return next();
    }

    // Si es comprador, verificar si tiene perfil completo
    if (usuario.roles && usuario.roles.includes('comprador')) {
      const comprador = await Comprador.findOne({
        where: { id_usuario: usuario.id }
      });

      // Si no tiene perfil de comprador, redirigir a completarlo
      if (!comprador && req.path !== '/comprador/perfil' && !req.path.startsWith('/auth')) {
        req.flash('warning', 'Por favor completa tu perfil de comprador para continuar');
        return res.redirect('/comprador/perfil');
      }
    }

    next();
  } catch (error) {
    console.error('Error en middleware verificarComprador:', error);
    next();
  }
};