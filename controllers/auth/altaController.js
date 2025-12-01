import bcrypt from 'bcryptjs';
import { Op } from 'sequelize';
import { Usuario, Rol, Comprador } from '../../models/asociacion/asociacion.js';

export const mostrarAltaUsuario = async (req, res) => {
  try {
    res.render('auth/alta_usuario', {
      pagina: 'Registro de Usuario',
      error: req.query.error || null,
      success: req.query.success || null,
      nombre: req.query.nombre || '',
      correo: req.query.correo || ''
    });
  } catch (error) {
    console.error('Error al mostrar formulario de alta:', error);
    res.redirect('/credenciales/alta?error=Error+al+cargar+el+formulario');
  }
};

export const registrarUsuario = async (req, res) => {
  try {
    const { nombre, correo, password, confirmar_password } = req.body;

    // Validaciones básicas
    if (!nombre || !correo || !password || !confirmar_password) {
      return res.redirect('/credenciales/alta?error=Todos+los+campos+son+obligatorios');
    }

    if (password !== confirmar_password) {
      return res.redirect(`/credenciales/alta?error=Las+contraseñas+no+coinciden&nombre=${encodeURIComponent(nombre)}&correo=${encodeURIComponent(correo)}`);
    }

    if (password.length < 4) {
      return res.redirect(`/credenciales/alta?error=La+contraseña+debe+tener+al+menos+4+caracteres&nombre=${encodeURIComponent(nombre)}&correo=${encodeURIComponent(correo)}`);
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      return res.redirect(`/credenciales/alta?error=Formato+de+correo+inválido&nombre=${encodeURIComponent(nombre)}&correo=${encodeURIComponent(correo)}`);
    }

    // Verificar si el usuario ya existe
    const usuarioExistente = await Usuario.findOne({
      where: { correo }
    });

    if (usuarioExistente) {
      return res.redirect(`/credenciales/alta?error=El+correo+ya+está+registrado&nombre=${encodeURIComponent(nombre)}&correo=${encodeURIComponent(correo)}`);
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

    // Asignar rol por defecto (comprador - ID 2)
    await nuevoUsuario.setRoles([2]);

    // ✅ CREAR PERFIL DE COMPRADOR AUTOMÁTICAMENTE
    await Comprador.create({
      nombre: nombre.trim(),
      apellido_paterno: 'Por',
      apellido_materno: 'Definir',
      direccion: 'Dirección pendiente - actualiza tu perfil',
      correo: correo.toLowerCase().trim(),
      id_usuario: nuevoUsuario.id_usuario
    });

    res.redirect('/credenciales/login?success=Usuario+registrado+exitosamente.+Ya+puedes+iniciar+sesión');

  } catch (error) {
    console.error('❌ Error al registrar usuario:', error);
    
    let mensajeError = 'Error+al+registrar+usuario';
    
    if (error.name === 'SequelizeUniqueConstraintError') {
      mensajeError = 'El+correo+ya+está+registrado';
    } else if (error.name === 'SequelizeValidationError') {
      mensajeError = 'Datos+inválidos.+Verifica+los+campos';
    }

    res.redirect(`/credenciales/alta?error=${mensajeError}&nombre=${encodeURIComponent(req.body.nombre || '')}&correo=${encodeURIComponent(req.body.correo || '')}`);
  }
};

export const listarUsuarios = async (req, res) => {
  try {
    const usuarios = await Usuario.findAll({
      include: [{
        model: Rol,
        as: 'roles',
        through: { attributes: [] },
        attributes: ['id_rol', 'nombre']
      }],
      attributes: { 
        exclude: ['password'] 
      },
      order: [['fecha_creacion', 'DESC']]
    });

    res.render('auth/lista_usuarios', {
      pagina: 'Lista de Usuarios',
      usuarios: usuarios,
      error: req.query.error || null,
      success: req.query.success || null
    });

  } catch (error) {
    console.error('❌ Error al listar usuarios:', error);
    res.redirect('/credenciales/lista?error=Error+al+cargar+la+lista+de+usuarios');
  }
};

export const mostrarEditarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    
    const usuario = await Usuario.findByPk(id, {
      include: [{
        model: Rol,
        as: 'roles',
        through: { attributes: [] },
        attributes: ['id_rol']
      }],
      attributes: { exclude: ['password'] }
    });

    if (!usuario) {
      return res.redirect('/credenciales/lista?error=Usuario+no+encontrado');
    }

    // ✅ Buscar información del comprador
    const comprador = await Comprador.findOne({
      where: { id_usuario: id }
    });

    // Obtener el primer rol
    const rolActual = usuario.roles.length > 0 ? usuario.roles[0].id_rol.toString() : '2';

    res.render('auth/editar_usuario', {
      pagina: 'Editar Usuario',
      usuario: usuario,
      comprador: comprador,
      rolActual: rolActual,
      error: req.query.error || null,
      success: req.query.success || null
    });

  } catch (error) {
    console.error('❌ Error al cargar edición de usuario:', error);
    res.redirect('/credenciales/lista?error=Error+al+cargar+el+formulario+de+edición');
  }
};

export const actualizarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      nombre, 
      correo, 
      rol, 
      activo,
      comprador_nombre,
      comprador_apellido_paterno,
      comprador_apellido_materno,
      comprador_direccion
    } = req.body;

    const usuario = await Usuario.findByPk(id);
    if (!usuario) {
      return res.redirect('/credenciales/lista?error=Usuario+no+encontrado');
    }

    // Validar que el correo no esté en uso por otro usuario
    if (correo !== usuario.correo) {
      const correoExistente = await Usuario.findOne({ 
        where: { 
          correo: correo,
          id_usuario: { [Op.ne]: id }
        } 
      });
      
      if (correoExistente) {
        return res.redirect(`/credenciales/editar/${id}?error=El+correo+ya+está+en+uso+por+otro+usuario`);
      }
    }

    // Actualizar datos del usuario
    await usuario.update({
      nombre: nombre.trim(),
      correo: correo.toLowerCase().trim(),
      activo: activo === 'on'
    });

    // ✅ Actualizar o crear comprador
    const compradorExistente = await Comprador.findOne({
      where: { id_usuario: id }
    });

    if (compradorExistente) {
      // Actualizar comprador existente
      await compradorExistente.update({
        nombre: comprador_nombre ? comprador_nombre.trim() : nombre.trim(),
        apellido_paterno: comprador_apellido_paterno ? comprador_apellido_paterno.trim() : compradorExistente.apellido_paterno,
        apellido_materno: comprador_apellido_materno ? comprador_apellido_materno.trim() : compradorExistente.apellido_materno,
        direccion: comprador_direccion ? comprador_direccion.trim() : compradorExistente.direccion,
        correo: correo.toLowerCase().trim()
      });
    } else if (rol === '2') {
      // Crear comprador si no existe y el rol es comprador
      await Comprador.create({
        nombre: comprador_nombre ? comprador_nombre.trim() : nombre.trim(),
        apellido_paterno: comprador_apellido_paterno ? comprador_apellido_paterno.trim() : 'Por',
        apellido_materno: comprador_apellido_materno ? comprador_apellido_materno.trim() : 'Definir',
        direccion: comprador_direccion ? comprador_direccion.trim() : 'Dirección pendiente',
        correo: correo.toLowerCase().trim(),
        id_usuario: id
      });
    }

    // Actualizar rol si se proporcionó
    if (rol) {
      const rolId = parseInt(rol);
      await usuario.setRoles([rolId]);
    }

    res.redirect('/credenciales/lista?success=Usuario+actualizado+exitosamente');

  } catch (error) {
    console.error('❌ Error al actualizar usuario:', error);
    res.redirect(`/credenciales/editar/${req.params.id}?error=Error+al+actualizar+usuario`);
  }
};

export const eliminarUsuario = async (req, res) => {
  try {
    const { id } = req.params;

    const usuario = await Usuario.findByPk(id);
    if (!usuario) {
      return res.redirect('/credenciales/lista?error=Usuario+no+encontrado');
    }

    // ✅ También eliminar el comprador si existe
    const comprador = await Comprador.findOne({
      where: { id_usuario: id }
    });
    
    if (comprador) {
      await comprador.destroy();
    }

    // Eliminar relaciones primero
    await usuario.setRoles([]);
    
    // Eliminar el usuario
    await usuario.destroy();

    res.redirect('/credenciales/lista?success=Usuario+eliminado+exitosamente');

  } catch (error) {
    console.error('❌ Error al eliminar usuario:', error);
    res.redirect('/credenciales/lista?error=Error+al+eliminar+usuario');
  }
};