import bcrypt from 'bcryptjs';
import { Usuario, Rol, Comprador } from '../../models/asociacion/asociacion.js';

// Controlador para registro público (sin rol seleccionable)
export const mostrarRegistroPublico = async (req, res) => {
  try {
    res.render('auth/registrar', {
      title: 'Registro de Usuario',
      user: req.user || null,
      successMessage: req.session.successMessage || null,
      errorMessage: req.session.errorMessage || null
    });
    
    // Limpiar mensajes después de mostrarlos
    req.session.successMessage = null;
    req.session.errorMessage = null;
    
  } catch (error) {
    console.error('❌ Error al mostrar formulario de registro:', error);
    res.status(500).send('Error al cargar el formulario de registro');
  }
};

export const registrarUsuarioPublico = async (req, res) => {
  try {
    const { nombre, correo, password, confirmar_password } = req.body;

    // Validaciones básicas
    if (!nombre || !correo || !password || !confirmar_password) {
      req.session.errorMessage = 'Todos los campos son obligatorios';
      return res.redirect('/auth/registrar');
    }

    if (password !== confirmar_password) {
      req.session.errorMessage = 'Las contraseñas no coinciden';
      return res.redirect('/auth/registrar');
    }

    if (password.length < 6) {
      req.session.errorMessage = 'La contraseña debe tener al menos 6 caracteres';
      return res.redirect('/auth/registrar');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      req.session.errorMessage = 'Formato de correo electrónico inválido';
      return res.redirect('/auth/registrar');
    }

    // Verificar si el usuario ya existe
    const usuarioExistente = await Usuario.findOne({
      where: { correo: correo.toLowerCase().trim() }
    });

    if (usuarioExistente) {
      req.session.errorMessage = 'El correo ya está registrado. ¿Ya tienes cuenta?';
      return res.redirect('/auth/registrar');
    }

    // Hash de la contraseña
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Crear usuario
    const nuevoUsuario = await Usuario.create({
      nombre: nombre.trim(),
      correo: correo.toLowerCase().trim(),
      password: passwordHash,
      confirmar: true,
      activo: true
    });

    // Asignar rol por defecto (comprador - ID 2) automáticamente
    try {
      await nuevoUsuario.setRoles([2]);
    } catch (rolError) {
      console.error('⚠️ Error al asignar rol, continuando...:', rolError);
    }

    // Crear perfil de comprador automáticamente
    try {
      await Comprador.create({
        nombre: nombre.trim(),
        apellido_paterno: 'Por',
        apellido_materno: 'Definir',
        direccion: 'Dirección pendiente - actualiza tu perfil',
        correo: correo.toLowerCase().trim(),
        id_usuario: nuevoUsuario.id_usuario
      });
    } catch (compradorError) {
      console.error('⚠️ Error al crear perfil de comprador, continuando...:', compradorError);
    }

    // Éxito - redirigir al login
    req.session.successMessage = '¡Registro exitoso! Ya puedes iniciar sesión.';
    res.redirect('/auth/login');

  } catch (error) {
    console.error('❌ Error al registrar usuario:', error);
    
    let mensajeError = 'Error al registrar usuario. Intenta nuevamente.';
    
    if (error.name === 'SequelizeUniqueConstraintError') {
      mensajeError = 'El correo ya está registrado. ¿Ya tienes cuenta?';
    } else if (error.name === 'SequelizeValidationError') {
      mensajeError = 'Datos inválidos. Verifica los campos.';
    }

    req.session.errorMessage = mensajeError;
    res.redirect('/auth/registrar');
  }
};