import express from "express";
import session from "express-session"; 
import path from "path";
import { fileURLToPath } from "url";
import inicio from "./routes/inicio_router.js";
import authRoutes from './routes/auth/authRoutes.js';
import usuariosRoutes from './routes/auth/usuariosRoutes.js';
import comprasRoutes from './routes/compras/comprasRoutes.js';
import compradorRoutes from './routes/comprador/compradorRoutes.js';
import registrosRoutes from './routes/registros/registros.js';
import productoRouter from './routes/productos/productoRouter.js';
import db from "./config/db.js";

// Configuración de paths para ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middleware de sesión
app.use(session({
    secret: process.env.SESSION_SECRET || 'lonja_veracruz_secret_key_2025',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false,
        maxAge: 24 * 60 * 60 * 1000,
        httpOnly: true
    }
}));

// Pasar datos de usuario a vistas
app.use((req, res, next) => {
    res.locals.usuario = req.session.usuario || null;
    next();
});

// Parsear datos de formularios y JSON
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Configurar motor de plantillas Pug
app.set("view engine", "pug");
app.set("views", path.join(__dirname, "views"));

// Archivos estáticos
app.use(express.static(path.join(__dirname, 'public')));

// Conexión a base de datos
db.authenticate()
  .then(() => db.sync())
  .catch(error => console.log("Error de conexión:", error));

// Rutas principales
app.use("/", inicio);
app.use('/auth', authRoutes);
app.use('/credenciales', usuariosRoutes);
app.use('/compras', comprasRoutes);
app.use('/comprador', compradorRoutes);
app.use('/registros', registrosRoutes);
app.use('/productos', productoRouter);

// Manejo de errores
app.use((req, res) => res.status(404).send("Página no encontrada"));
app.use((error, req, res, next) => {
    console.error(error);
    res.status(500).send('Error interno del servidor');
});

// Iniciar servidor
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Servidor en: http://localhost:${port}`));