import express from 'express';
import { 
    login,
    registrar,
    getPerfil,
    logout,
    mostrarFormularioLogin,
    mostrarFormularioRegistro
} from '../../controllers/auth/authController.js';
import { 
  mostrarRegistroPublico, 
  registrarUsuarioPublico 
} from '../../controllers/auth/registroController.js';

import { requiereAutenticacion } from '../../middleware/autenticacion.js';
import { pasarUsuarioVista } from '../../middleware/autenticacion.js'; // Agrega esto

const router = express.Router();

// ✅ RUTAS PÚBLICAS
// GET /auth/login - Mostrar formulario de login
router.get('/login', mostrarFormularioLogin);

// GET /auth/registrar - Mostrar formulario de registro
router.get('/registrar', mostrarFormularioRegistro);

// POST /auth/login - Procesar login
router.post('/login', login);

// POST /auth/registrar - Registrar usuario
router.post('/registrar', registrar);

// GET /auth/logout - Cerrar sesión
router.get('/logout', logout);

// ✅ RUTAS PROTEGIDAS
// GET /auth/perfil - Obtener perfil (requiere autenticación)
router.get('/perfil', pasarUsuarioVista, requiereAutenticacion, getPerfil);



// Ruta pública para registro (accesible sin login)
router.get('/registrar', mostrarRegistroPublico);
router.post('/registrar', registrarUsuarioPublico);

export default router;