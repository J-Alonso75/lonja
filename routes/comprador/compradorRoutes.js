import express from 'express';
import { 
  mostrarFormularioComprador, 
  crearActualizarComprador 
} from '../../controllers/compras/compradorController.js';
import { requiereAutenticacion } from '../../middleware/autenticacion.js'; // 🔥 Cambia esto

const router = express.Router();

router.use(requiereAutenticacion);

router.get('/perfil', mostrarFormularioComprador);
router.post('/guardar', crearActualizarComprador);

export default router;