import express from 'express';
import { 
  mostrarRegistros,
  obtenerDetalleVenta,
  exportarRegistros
} from '../../controllers/registros/registrosController.js';
import { requiereAdmin } from '../../middleware/autenticacion.js'; // 🔥 Cambia esto

const router = express.Router();

// ✅ PROTEGER TODAS LAS RUTAS DE REGISTROS - Solo administradores
router.get('/', requiereAdmin, mostrarRegistros);
router.get('/detalle/:id', requiereAdmin, obtenerDetalleVenta);
router.get('/exportar', requiereAdmin, exportarRegistros);

export default router;