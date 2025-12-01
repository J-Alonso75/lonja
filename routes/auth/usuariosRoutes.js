import express from 'express';
import { 
  mostrarAltaUsuario, 
  registrarUsuario, 
  listarUsuarios,
  mostrarEditarUsuario,
  actualizarUsuario,
  eliminarUsuario
} from '../../controllers/auth/altaController.js';
import { requiereAdmin } from '../../middleware/autenticacion.js'; // 🔥 Cambia esto
import { pasarUsuarioVista } from '../../middleware/autenticacion.js'; // 🔥 Agrega esto

const router = express.Router();

// ✅ PROTEGER TODAS LAS RUTAS CON AMBOS MIDDLEWARES
router.get('/alta', pasarUsuarioVista, requiereAdmin, mostrarAltaUsuario);
router.post('/registrar', pasarUsuarioVista, requiereAdmin, registrarUsuario);
router.get('/lista', pasarUsuarioVista, requiereAdmin, listarUsuarios);
router.get('/editar/:id', pasarUsuarioVista, requiereAdmin, mostrarEditarUsuario);
router.post('/actualizar/:id', pasarUsuarioVista, requiereAdmin, actualizarUsuario);
router.get('/eliminar/:id', pasarUsuarioVista, requiereAdmin, eliminarUsuario);

export default router;