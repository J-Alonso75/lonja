import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Usuario, Rol } from '../../models/asociacion/asociacion.js';
import { Op } from 'sequelize';

// Configuración
const JWT_SECRET = process.env.JWT_SECRET || 'lonja_veracruz_secret_2025';
const JWT_EXPIRES_IN = '24h';

export const login = async (req, res) => {
    try {
        const { username, password } = req.body;

        // Validar campos obligatorios
        if (!username || !password) {
            return res.redirect('/auth/login?error=Usuario+y+contraseña+son+requeridos');
        }

        // Buscar usuario por correo o nombre de usuario
        let usuario = await Usuario.findOne({
            where: {
                [Op.or]: [
                    { correo: username },
                    { nombre: username }
                ]
            },
            include: [{
                model: Rol,
                as: 'roles',
                through: { attributes: [] },
                attributes: ['id_rol', 'nombre']
            }]
        });

        if (!usuario) {
            return res.redirect('/auth/login?error=Credenciales+inválidas');
        }

        // Verificar si el usuario está activo
        if (!usuario.activo) {
            return res.redirect('/auth/login?error=Usuario+inactivo.+Contacte+al+administrador.');
        }

        // Verificar contraseña
        const passwordValido = await bcrypt.compare(password, usuario.password);
        if (!passwordValido) {
            return res.redirect('/auth/login?error=Credenciales+inválidas');
        }

        // ✅ CREAR SESIÓN (para la aplicación web)
        req.session.usuario = {
            id: usuario.id_usuario,
            nombre: usuario.nombre,
            correo: usuario.correo,
            roles: usuario.roles.map(rol => rol.nombre)
        };

        // ✅ También generar token JWT (por si necesitas APIs)
        const token = jwt.sign(
            {
                id: usuario.id_usuario,
                nombre: usuario.nombre,
                correo: usuario.correo,
                roles: usuario.roles.map(rol => rol.nombre)
            },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );

        // ✅ REDIRIGIR A LA PÁGINA DE INICIO
        res.redirect('/');

    } catch (error) {
        console.error('❌ Error en login:', error);
        res.redirect('/auth/login?error=Error+interno+del+servidor');
    }
};

export const logout = (req, res) => {
    // ✅ DESTRUIR SESIÓN Y REDIRIGIR AL LOGIN
    req.session.destroy((err) => {
        if (err) {
            console.error('Error al cerrar sesión:', err);
        }
        res.redirect('/auth/login?success=Sesión+cerrada+correctamente');
    });
};

// ✅ MANTENEMOS REGISTRAR INTACTO (para APIs o futuro uso)
export const registrar = async (req, res) => {
    try {
        const { nombre, correo, password, roles } = req.body;

        // Validaciones básicas
        if (!nombre || !correo || !password) {
            return res.status(400).json({
                success: false,
                message: 'Nombre, correo y contraseña son requeridos'
            });
        }

        // Verificar si el usuario ya existe
        const usuarioExistente = await Usuario.findOne({
            where: { correo }
        });

        if (usuarioExistente) {
            return res.status(400).json({
                success: false,
                message: 'El correo ya está registrado'
            });
        }

        // Hash de la contraseña
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // Crear usuario
        const nuevoUsuario = await Usuario.create({
            nombre,
            correo,
            password: passwordHash,
            confirmar: true,
            activo: true
        });

        // Asignar roles (por defecto 'usuario' si no se especifica)
        const rolesAAsignar = roles && roles.length > 0 ? roles : [2]; // 2 = usuario
        await nuevoUsuario.setRoles(rolesAAsignar);

        // Obtener usuario con roles
        const usuarioConRoles = await Usuario.findByPk(nuevoUsuario.id_usuario, {
            include: [{
                model: Rol,
                as: 'roles',
                through: { attributes: [] },
                attributes: ['id_rol', 'nombre']
            }]
        });

        // Generar token
        const token = jwt.sign(
            {
                id: usuarioConRoles.id_usuario,
                nombre: usuarioConRoles.nombre,
                correo: usuarioConRoles.correo,
                roles: usuarioConRoles.roles.map(rol => rol.nombre)
            },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );

        res.status(201).json({
            success: true,
            message: 'Usuario registrado exitosamente',
            data: {
                usuario: {
                    id: usuarioConRoles.id_usuario,
                    nombre: usuarioConRoles.nombre,
                    correo: usuarioConRoles.correo,
                    roles: usuarioConRoles.roles.map(rol => rol.nombre)
                },
                token
            }
        });

    } catch (error) {
        console.error('❌ Error en registro:', error);
        res.status(500).json({
            success: false,
            message: 'Error al registrar usuario',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// ✅ MANTENEMOS GET PERFIL INTACTO (para APIs o futuro uso)
export const getPerfil = async (req, res) => {
    try {
        // req.usuario debería estar disponible desde el middleware de autenticación JWT
        const usuario = await Usuario.findByPk(req.usuario.id, {
            attributes: { exclude: ['password'] },
            include: [{
                model: Rol,
                as: 'roles',
                through: { attributes: [] },
                attributes: ['id_rol', 'nombre']
            }]
        });

        if (!usuario) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        res.json({
            success: true,
            data: usuario
        });

    } catch (error) {
        console.error('❌ Error obteniendo perfil:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener perfil',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

export const mostrarFormularioLogin = (req, res) => {
    res.render('auth/login', { 
        error: req.query.error || null,
        success: req.query.success || null,
        csrfToken: req.csrfToken ? req.csrfToken() : ''
    });
};

export const mostrarFormularioRegistro = (req, res) => {
    res.render('auth/registrar', {
        error: req.query.error || null,
        csrfToken: req.csrfToken ? req.csrfToken() : ''
    });
};