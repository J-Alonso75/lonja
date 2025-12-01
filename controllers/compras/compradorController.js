import Comprador from '../../models/comprador.js';
import Usuario from '../../models/login/usuario.js';

export const mostrarFormularioComprador = async (req, res) => {
  try {
    // Obtener usuario de la sesión - ADAPTADO PARA AMBOS FORMATOS
    const sessionData = req.session.usuario || req.user || null;
    
    if (!sessionData) {
      req.session.errorMessage = 'Debes iniciar sesión para acceder a tu perfil';
      return res.redirect('/auth/login');
    }

    // Normalizar datos del usuario (manejar tanto 'id' como 'id_usuario')
    const usuarioNormalizado = {
      id_usuario: sessionData.id_usuario || sessionData.id, // ✅ Maneja ambos
      nombre: sessionData.nombre,
      correo: sessionData.correo,
      roles: sessionData.roles || [],
      comprador_id: sessionData.comprador_id || null
    };

    // Verificar si ya tiene un comprador asociado
    const compradorExistente = await Comprador.findOne({
      where: { id_usuario: usuarioNormalizado.id_usuario }
    });

    // Determinar título
    const tituloPagina = compradorExistente 
      ? 'Actualizar Perfil de Comprador' 
      : 'Completar Perfil de Comprador';

    res.render('comprador/perfil', {
      pagina: tituloPagina,
      comprador: compradorExistente,
      usuario: usuarioNormalizado, // ✅ Usamos el usuario normalizado
      successMessage: req.session.successMessage || null,
      errorMessage: req.session.errorMessage || null,
      nombreTemp: req.session.nombreTemp || '',
      apellidoPTemp: req.session.apellidoPTemp || '',
      apellidoMTemp: req.session.apellidoMTemp || '',
      direccionTemp: req.session.direccionTemp || ''
    });

    // Limpiar mensajes
    req.session.successMessage = null;
    req.session.errorMessage = null;
    req.session.nombreTemp = null;
    req.session.apellidoPTemp = null;
    req.session.apellidoMTemp = null;
    req.session.direccionTemp = null;

  } catch (error) {
    console.error('❌ Error al cargar formulario comprador:', error);
    
    req.session.errorMessage = 'Error al cargar el formulario de perfil';
    res.redirect('/compras');
  }
};

export const crearActualizarComprador = async (req, res) => {
  try {
    // Obtener usuario de la sesión - ADAPTADO PARA AMBOS FORMATOS
    const sessionData = req.session.usuario || req.user || null;
    
    if (!sessionData) {
      req.session.errorMessage = 'Debes iniciar sesión para actualizar tu perfil';
      return res.redirect('/auth/login');
    }

    // Normalizar datos del usuario
    const usuarioNormalizado = {
      id_usuario: sessionData.id_usuario || sessionData.id, // ✅ Maneja ambos
      nombre: sessionData.nombre,
      correo: sessionData.correo,
      roles: sessionData.roles || [],
      comprador_id: sessionData.comprador_id || null
    };

    const { nombre, apellido_paterno, apellido_materno, direccion } = req.body;

    // Guardar datos en sesión
    req.session.nombreTemp = nombre || '';
    req.session.apellidoPTemp = apellido_paterno || '';
    req.session.apellidoMTemp = apellido_materno || '';
    req.session.direccionTemp = direccion || '';

    // Validaciones
    if (!nombre || !apellido_paterno || !apellido_materno || !direccion) {
      req.session.errorMessage = 'Todos los campos son obligatorios';
      return res.redirect('/comprador/perfil');
    }

    // Verificar si ya existe un comprador
    const compradorExistente = await Comprador.findOne({
      where: { id_usuario: usuarioNormalizado.id_usuario }
    });

    if (compradorExistente) {
      // Actualizar comprador existente
      await compradorExistente.update({
        nombre: nombre.trim(),
        apellido_paterno: apellido_paterno.trim(),
        apellido_materno: apellido_materno.trim(),
        direccion: direccion.trim(),
        correo: usuarioNormalizado.correo
      });
      
      req.session.successMessage = 'Perfil de comprador actualizado exitosamente';
    } else {
      // Crear nuevo comprador
      const nuevoComprador = await Comprador.create({
        nombre: nombre.trim(),
        apellido_paterno: apellido_paterno.trim(),
        apellido_materno: apellido_materno.trim(),
        direccion: direccion.trim(),
        correo: usuarioNormalizado.correo,
        id_usuario: usuarioNormalizado.id_usuario
      });
      
      req.session.successMessage = 'Perfil de comprador creado exitosamente. ¡Ya puedes realizar compras!';
      
      // ✅ ACTUALIZAR LA SESIÓN con el codigo_cpr
      req.session.usuario = {
        ...sessionData,
        comprador_id: nuevoComprador.codigo_cpr
      };
    }

    // Limpiar datos temporales
    req.session.nombreTemp = null;
    req.session.apellidoPTemp = null;
    req.session.apellidoMTemp = null;
    req.session.direccionTemp = null;

    // Verificar si hay una compra pendiente
    if (req.session.loteIdPendiente) {
      const loteId = req.session.loteIdPendiente;
      delete req.session.loteIdPendiente; // Limpiar
      return res.redirect(`/compras/nueva?loteId=${loteId}`);
    }

    res.redirect('/compras');

  } catch (error) {
    console.error('❌ Error al guardar comprador:', error);
    
    let errorMsg = 'Error al guardar el perfil de comprador';
    if (error.name === 'SequelizeValidationError') {
      errorMsg = 'Datos inválidos. Verifica la información ingresada.';
    } else if (error.name === 'SequelizeUniqueConstraintError') {
      errorMsg = 'Ya existe un comprador con estos datos.';
    }
    
    req.session.errorMessage = errorMsg;
    res.redirect('/comprador/perfil');
  }
};