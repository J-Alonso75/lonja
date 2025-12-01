import Compra from '../../models/compra.js';
import Lote from '../../models/lote.js';
import Comprador from '../../models/comprador.js';
import Especie from '../../models/especie.js';
import Tipo from '../../models/tipo.js';
import { Op } from 'sequelize';

export const mostrarMercado = async (req, res) => {
  try {
    const { especie, tipo, precio_min, precio_max } = req.query;

    // Construir condiciones WHERE para Lote
    const whereLote = {
      kilos: { [Op.gt]: 0 }
    };

    // Construir condiciones WHERE para Especie
    const whereEspecie = {};
    
    // Construir condiciones WHERE para Tipo
    const whereTipo = {};

    // Aplicar filtro por especie
    if (especie && especie.trim() !== '') {
      whereEspecie.nombre = { 
        [Op.like]: `%${especie.trim()}%` 
      };
    }

    // Aplicar filtro por tipo
    if (tipo && tipo.trim() !== '') {
      whereTipo.nombre = { 
        [Op.like]: `%${tipo.trim()}%` 
      };
    }

    // Aplicar filtro por precio
    if (precio_min || precio_max) {
      whereLote.precio_kilo_saida = {};
      if (precio_min && precio_min.trim() !== '') {
        whereLote.precio_kilo_saida[Op.gte] = parseFloat(precio_min);
      }
      if (precio_max && precio_max.trim() !== '') {
        whereLote.precio_kilo_saida[Op.lte] = parseFloat(precio_max);
      }
    }

    // Configurar includes con condiciones
    const includeConfig = [
      {
        model: Especie,
        where: Object.keys(whereEspecie).length > 0 ? whereEspecie : undefined,
        required: true,
        include: [{
          model: Tipo,
          where: Object.keys(whereTipo).length > 0 ? whereTipo : undefined,
          required: Object.keys(whereTipo).length > 0
        }]
      }
    ];

    // Obtener lotes filtrados
    const lotes = await Lote.findAll({
      where: whereLote,
      include: includeConfig,
      order: [['fecha', 'DESC']]
    });

    // Obtener datos para los dropdowns
    const [especies, tipos] = await Promise.all([
      Especie.findAll({
        attributes: ['id_epe', 'nombre'],
        group: ['nombre'],
        order: [['nombre', 'ASC']]
      }),
      Tipo.findAll({
        attributes: ['id_tpo', 'nombre'],
        order: [['nombre', 'ASC']]
      })
    ]);

    res.render('compras/compras', {
      pagina: 'Mercado de Productos',
      lotes: lotes,
      especies: especies,
      tipos: tipos,
      usuario: req.session.usuario || req.user || {},
      filtros: req.query
    });

  } catch (error) {
    console.error('❌ Error al cargar el mercado:', error);
    res.render('compras/compras', {
      pagina: 'Mercado de Productos',
      lotes: [],
      especies: [],
      tipos: [],
      usuario: req.session.usuario || req.user || {},
      error: 'Error al cargar los productos del mercado'
    });
  }
};

export const listarCompras = async (req, res) => {
  try {
    const usuario = req.session.usuario || req.user || {};
    const { filtro_fecha, fecha_desde, fecha_hasta } = req.query;
    
    let compras;
    let whereConditions = {};

    // Aplicar filtros de fecha
    if (filtro_fecha) {
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      
      switch (filtro_fecha) {
        case 'hoy':
          whereConditions.fecha = {
            [Op.gte]: hoy,
            [Op.lt]: new Date(hoy.getTime() + 24 * 60 * 60 * 1000)
          };
          break;
        case 'ayer':
          const ayer = new Date(hoy.getTime() - 24 * 60 * 60 * 1000);
          whereConditions.fecha = {
            [Op.gte]: ayer,
            [Op.lt]: hoy
          };
          break;
        case 'semana':
          const inicioSemana = new Date(hoy);
          inicioSemana.setDate(hoy.getDate() - hoy.getDay());
          whereConditions.fecha = {
            [Op.gte]: inicioSemana
          };
          break;
        case 'mes':
          const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
          whereConditions.fecha = {
            [Op.gte]: inicioMes
          };
          break;
      }
    }

    // Filtro por fechas personalizadas
    if (fecha_desde && fecha_hasta) {
      const desde = new Date(fecha_desde);
      const hasta = new Date(fecha_hasta);
      hasta.setHours(23, 59, 59, 999);
      
      whereConditions.fecha = {
        [Op.gte]: desde,
        [Op.lte]: hasta
      };
    }

    if (usuario.roles && usuario.roles.includes('administrador')) {
      // Administrador ve todas las compras con filtros
      compras = await Compra.findAll({
        where: Object.keys(whereConditions).length > 0 ? whereConditions : undefined,
        include: [
          {
            model: Comprador
          },
          {
            model: Lote,
            include: [{
              model: Especie,
              include: [{
                model: Tipo
              }]
            }]
          }
        ],
        order: [['fecha', 'DESC']]
      });
    } else {
      // Usuarios compradores ven solo sus compras
      const comprador = await Comprador.findOne({
        where: { id_usuario: usuario.id }
      });

      if (comprador) {
        whereConditions.codigo_cpr = comprador.codigo_cpr;
        
        compras = await Compra.findAll({
          where: whereConditions,
          include: [
            {
              model: Comprador
            },
            {
              model: Lote,
              include: [{
                model: Especie,
                include: [{
                  model: Tipo
                }]
              }]
            }
          ],
          order: [['fecha', 'DESC']]
        });
      } else {
        compras = [];
      }
    }

    res.render('compras/lista', {
      pagina: (usuario.roles && usuario.roles.includes('administrador')) ? 'Todas las Compras' : 'Mis Compras',
      compras: compras,
      usuario: usuario,
      filtros: req.query
    });

  } catch (error) {
    console.error('Error al listar compras:', error);
    res.render('compras/lista', {
      pagina: 'Error',
      compras: [],
      usuario: req.session.usuario || req.user || {},
      error: 'Error al cargar las compras'
    });
  }
};

export const obtenerDetalleCompra = async (req, res) => {
  try {
    const { id } = req.params;
    
    const compra = await Compra.findByPk(id, {
      include: [
        {
          model: Comprador
        },
        {
          model: Lote,
          include: [{
            model: Especie,
            include: [{
              model: Tipo
            }]
          }]
        }
      ]
    });

    if (!compra) {
      return res.status(404).json({
        success: false,
        message: 'Compra no encontrada'
      });
    }

    res.json({
      success: true,
      data: compra
    });

  } catch (error) {
    console.error('Error al obtener detalle de compra:', error);
    res.status(500).json({
      success: false,
      message: 'Error al cargar los detalles de la compra'
    });
  }
};

export const mostrarFormularioCompra = async (req, res) => {
  try {
    const { loteId } = req.query;
    const usuario = req.session.usuario || req.user || {};

    // Obtener lotes disponibles con stock
    const lotes = await Lote.findAll({
      where: {
        kilos: { [Op.gt]: 0 }
      },
      include: [
        {
          model: Especie,
          include: [{
            model: Tipo
          }]
        }
      ],
      order: [['fecha', 'DESC']]
    });

    // Obtener compradores (solo para administradores)
    let compradores = [];
    if (usuario.roles && usuario.roles.includes('administrador')) {
      compradores = await Comprador.findAll({
        attributes: ['codigo_cpr', 'nombre', 'apellido_paterno'],
        order: [['nombre', 'ASC']]
      });
    }

    // Si viene un loteId específico, buscar ese lote
    let loteSeleccionado = null;
    if (loteId) {
      loteSeleccionado = await Lote.findByPk(loteId, {
        include: [
          {
            model: Especie,
            include: [{
              model: Tipo
            }]
          }
        ]
      });
      
      if (!loteSeleccionado) {
        req.flash('error', 'El lote seleccionado no existe');
        return res.redirect('/compras');
      }
      
      if (loteSeleccionado.kilos <= 0) {
        req.flash('error', 'El lote seleccionado no tiene stock disponible');
        return res.redirect('/compras');
      }
    }

    res.render('compras/nueva', {
      pagina: 'Nueva Compra',
      lotes: lotes,
      compradores: compradores,
      loteSeleccionado: loteSeleccionado,
      usuario: usuario
    });

  } catch (error) {
    console.error('❌ Error al mostrar formulario de compra:', error);
    req.flash('error', 'Error al cargar el formulario de compra');
    res.redirect('/compras');
  }
};

export const crearCompra = async (req, res) => {
  try {
    const { lote_select, comprador_id, kilos_compra, precio_kilo_final } = req.body;
    const usuario = req.session.usuario || req.user || {};

    // Validaciones básicas
    if (!lote_select || !kilos_compra || !precio_kilo_final) {
      return res.redirect('/compras/nueva?error=Faltan campos obligatorios');
    }

    // Buscar el lote
    const lote = await Lote.findByPk(lote_select);
    if (!lote) {
      return res.redirect('/compras/nueva?error=Lote no encontrado');
    }

    // Validar stock
    const kilosCompra = parseFloat(kilos_compra);
    if (kilosCompra > lote.kilos) {
      return res.redirect(`/compras/nueva?error=Stock insuficiente. Disponible: ${lote.kilos} kg&loteId=${lote_select}`);
    }

    // Determinar el comprador
    let codigoComprador;
    if (usuario.roles && usuario.roles.includes('administrador') && comprador_id) {
      // Administrador seleccionó un comprador
      codigoComprador = comprador_id;
    } else {
      // Usuario normal - buscar su comprador asociado
      const compradorUsuario = await Comprador.findOne({
        where: { id_usuario: usuario.id }
      });
      
      if (!compradorUsuario) {
        return res.redirect('/comprador/perfil?error=Completa tu perfil de comprador primero');
      }
      
      codigoComprador = compradorUsuario.codigo_cpr;
    }

    // Calcular total
    const precioTotal = kilosCompra * parseFloat(precio_kilo_final);

    // Crear la compra incluyendo kilos_compra
    const compra = await Compra.create({
      codigo_cpr: codigoComprador,
      id_ite: parseInt(lote_select),
      kilos_compra: kilosCompra,
      precio_kilo_final: parseFloat(precio_kilo_final),
      precio_total: precioTotal,
      fecha: new Date()
    });

    // Actualizar stock del lote
    const nuevoStock = lote.kilos - kilosCompra;
    await Lote.update(
      { kilos: nuevoStock },
      { where: { id_ite: parseInt(lote_select) } }
    );
    
    res.redirect(`/compras/lista?success=Compra realizada exitosamente! ID: ${compra.id_cmp}`);

  } catch (error) {
    console.error('❌ Error al crear compra:', error);
    res.redirect('/compras/nueva?error=Error al realizar la compra');
  }
};