import { Lote, Especie, Tipo } from '../../models/asociacion/asociacion.js';

export const mostrarFormularioProducto = async (req, res) => {
    try {
        const tipos = await Tipo.findAll({ 
            order: [['nombre', 'ASC']],
            attributes: ['id_tpo', 'nombre']
        });
        
        res.render('productos/altaProducto', {
            pagina: 'Alta de Producto',
            tipos: tipos
        });
        
    } catch (error) {
        res.render('productos/altaProducto', {
            pagina: 'Alta de Producto',
            tipos: [],
            error: 'Error al cargar el formulario'
        });
    }
};

export const registrarProducto = async (req, res) => {
    const { nombre, id_tpo, kilos, numero_cajas, precio_kilo_saida, fecha } = req.body;
    
    try {
        // Validaciones
        const errores = [];
        if (!nombre || nombre.trim().length === 0) errores.push('El nombre del producto es requerido');
        if (!id_tpo || isNaN(id_tpo)) errores.push('Debe seleccionar un tipo de producto válido');
        if (!kilos || parseFloat(kilos) <= 0) errores.push('El peso debe ser mayor a 0 kg');
        if (!precio_kilo_saida || parseFloat(precio_kilo_saida) <= 0) errores.push('El precio por kg debe ser mayor a $0');
        
        const tipoExistente = await Tipo.findByPk(id_tpo);
        if (!tipoExistente) errores.push('El tipo de producto seleccionado no existe');
        
        if (errores.length > 0) {
            const tipos = await Tipo.findAll({ 
                order: [['nombre', 'ASC']],
                attributes: ['id_tpo', 'nombre']
            });
            
            return res.render('productos/altaProducto', {
                pagina: 'Alta de Producto',
                tipos,
                error: errores.join(', '),
                datosFormulario: req.body
            });
        }
        
        // Transacción
        const transaction = await Lote.sequelize.transaction();
        
        try {
            const nuevoLote = await Lote.create({
                kilos: parseFloat(kilos),
                numero_cajas: parseInt(numero_cajas) || 0,
                precio_kilo_saida: parseFloat(precio_kilo_saida),
                fecha: fecha || new Date()
            }, { transaction });
            
            await Especie.create({
                nombre: nombre.trim(),
                id_tpo: parseInt(id_tpo),
                id_ite: nuevoLote.id_ite,
                imagen: null
            }, { transaction });
            
            await transaction.commit();
            res.redirect('/productos?exito=Producto registrado exitosamente');
            
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
        
    } catch (error) {
        const tipos = await Tipo.findAll({ 
            order: [['nombre', 'ASC']],
            attributes: ['id_tpo', 'nombre']
        });
        
        let mensajeError = 'Error al registrar el producto';
        if (error.name === 'SequelizeUniqueConstraintError') mensajeError = 'Ya existe un producto con ese nombre';
        else if (error.name === 'SequelizeValidationError') mensajeError = 'Error de validación: ' + error.errors.map(e => e.message).join(', ');
        else if (error.name === 'SequelizeForeignKeyConstraintError') mensajeError = 'Error de referencia: El tipo de producto no existe';
        
        res.render('productos/altaProducto', {
            pagina: 'Alta de Producto',
            tipos,
            error: mensajeError,
            datosFormulario: req.body
        });
    }
};

export const listarProductos = async (req, res) => {
    try {
        const productos = await Especie.findAll({
            include: [
                {
                    model: Lote,
                    attributes: ['id_ite', 'kilos', 'numero_cajas', 'precio_kilo_saida', 'fecha']
                },
                {
                    model: Tipo,
                    attributes: ['id_tpo', 'nombre']
                }
            ],
            order: [['nombre', 'ASC']]
        });
        
        res.render('productos/lista', {
            pagina: 'Productos Registrados',
            productos
        });
        
    } catch (error) {
        res.render('productos/lista', {
            pagina: 'Productos Registrados',
            productos: [],
            error: 'Error al cargar los productos'
        });
    }
};