import express from 'express';
import { 
    mostrarFormularioProducto, 
    registrarProducto,
    listarProductos 
} from '../../controllers/productos/productosController.js';
import { requiereAdmin } from '../../middleware/autenticacion.js'; // 🔥 Cambia esto

const router = express.Router();

// Rutas protegidas solo para administradores
router.get('/', requiereAdmin, listarProductos);
router.get('/alta', requiereAdmin, mostrarFormularioProducto);
router.post('/registrar', requiereAdmin, registrarProducto);

export default router;