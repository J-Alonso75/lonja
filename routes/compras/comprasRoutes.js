import express from 'express';
import { 
  mostrarMercado,
  listarCompras,
  mostrarFormularioCompra,
  crearCompra,
  obtenerDetalleCompra
} from '../../controllers/compras/comprasController.js';
import { requiereAutenticacion } from '../../middleware/autenticacion.js'; // 🔥 Cambia esto

const router = express.Router();

// 🔥 ORDEN CORRECTO: Primero pasar usuario, luego verificar autenticación
router.use((req, res, next) => {
  // Pasar usuario a vistas SIEMPRE
  if (req.session && req.session.usuario) {
    res.locals.usuario = req.session.usuario;
  } else {
    res.locals.usuario = null;
  }
  next();
});

// 🔥 LUEGO verificar autenticación
router.use(requiereAutenticacion);

// Rutas
router.get('/', mostrarMercado);
router.get('/lista', listarCompras);
router.get('/nueva', mostrarFormularioCompra);
router.post('/crear', crearCompra);
router.get('/detalle/:id', obtenerDetalleCompra);

export default router;