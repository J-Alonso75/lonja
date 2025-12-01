// SOLO para API (JWT tokens)
import jwt from 'jsonwebtoken';
import { Usuario, Rol } from '../models/asociacion/asociacion.js';

const JWT_SECRET = process.env.JWT_SECRET || 'secret';

export const autenticarToken = async (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ error: 'Token requerido' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const usuario = await Usuario.findByPk(decoded.id, {
      include: [{ model: Rol, as: 'roles' }]
    });
    
    if (!usuario) {
      return res.status(401).json({ error: 'Usuario no encontrado' });
    }
    
    req.usuario = usuario;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido' });
  }
};