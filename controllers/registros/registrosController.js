import Compra from '../../models/compra.js';
import Lote from '../../models/lote.js';
import Comprador from '../../models/comprador.js';
import Especie from '../../models/especie.js';
import Tipo from '../../models/tipo.js';
import ExcelJS from 'exceljs';
import { Op } from 'sequelize';

export const mostrarRegistros = async (req, res) => {
  try {
    const { fecha_desde, fecha_hasta, comprador_id, producto_id } = req.query;
    
    const whereCompra = {};
    const whereEspecie = {};

    // Aplicar filtros de fecha
    if (fecha_desde || fecha_hasta) {
      whereCompra.fecha = {};
      if (fecha_desde) {
        const desde = new Date(fecha_desde);
        desde.setHours(0, 0, 0, 0);
        whereCompra.fecha[Op.gte] = desde;
      }
      if (fecha_hasta) {
        const hasta = new Date(fecha_hasta);
        hasta.setHours(23, 59, 59, 999);
        whereCompra.fecha[Op.lte] = hasta;
      }
    }

    // Aplicar filtro de comprador
    if (comprador_id && comprador_id.trim() !== '') {
      whereCompra.codigo_cpr = comprador_id;
    }

    // Aplicar filtro de producto
    if (producto_id && producto_id.trim() !== '') {
      whereEspecie.id_epe = producto_id;
    }

    const includeConfig = [
      { model: Comprador, required: true },
      {
        model: Lote,
        required: true,
        include: [{
          model: Especie,
          required: true,
          where: Object.keys(whereEspecie).length > 0 ? whereEspecie : undefined,
          include: [{ model: Tipo }]
        }]
      }
    ];

    const [ventas, compradores, productos] = await Promise.all([
      Compra.findAll({
        where: Object.keys(whereCompra).length > 0 ? whereCompra : undefined,
        include: includeConfig,
        order: [['fecha', 'DESC']]
      }),
      Comprador.findAll({
        attributes: ['codigo_cpr', 'nombre', 'apellido_paterno'],
        order: [['nombre', 'ASC']]
      }),
      Especie.findAll({
        attributes: ['id_epe', 'nombre'],
        order: [['nombre', 'ASC']]
      })
    ]);

    // Calcular resumen
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const mañana = new Date(hoy.getTime() + 24 * 60 * 60 * 1000);
    const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);

    let whereResumenHoy = { fecha: { [Op.gte]: hoy, [Op.lt]: mañana } };
    let whereResumenMes = { fecha: { [Op.gte]: inicioMes } };

    if (comprador_id && comprador_id.trim() !== '') {
      whereResumenHoy.codigo_cpr = comprador_id;
      whereResumenMes.codigo_cpr = comprador_id;
    }

    const [ventasHoy, ventasMes, totalVentas, totalCompras] = await Promise.all([
      Compra.sum('precio_total', { where: whereResumenHoy }),
      Compra.sum('precio_total', { where: whereResumenMes }),
      Compra.sum('precio_total', {
        where: Object.keys(whereCompra).length > 0 ? whereCompra : undefined
      }),
      Compra.count({
        where: Object.keys(whereCompra).length > 0 ? whereCompra : undefined
      })
    ]);

    const resumen = {
      ventasHoy: ventasHoy || 0,
      ventasMes: ventasMes || 0,
      totalVentas: totalVentas || 0,
      totalCompras: totalCompras || 0
    };

    // Construir mensaje de filtros
    let mensajeFiltro = '';
    if (fecha_desde || fecha_hasta || comprador_id || producto_id) {
      const filtrosActivos = [];
      if (fecha_desde && fecha_hasta) filtrosActivos.push(`Desde ${fecha_desde} hasta ${fecha_hasta}`);
      else if (fecha_desde) filtrosActivos.push(`Desde ${fecha_desde}`);
      else if (fecha_hasta) filtrosActivos.push(`Hasta ${fecha_hasta}`);
      
      if (comprador_id) {
        const comprador = compradores.find(c => c.codigo_cpr == comprador_id);
        if (comprador) filtrosActivos.push(`Comprador: ${comprador.nombre}`);
      }
      
      if (producto_id) {
        const producto = productos.find(p => p.id_epe == producto_id);
        if (producto) filtrosActivos.push(`Producto: ${producto.nombre}`);
      }
      
      mensajeFiltro = 'Filtros aplicados: ' + (filtrosActivos.join(', ') || '');
    }

    res.render('registros/registros', {
      pagina: 'Registros de Ventas',
      ventas,
      resumen,
      compradores,
      productos,
      filtros: req.query,
      mensajeFiltro,
      usuario: req.session.usuario || null 
    });

  } catch (error) {
    res.render('registros/index', {
      pagina: 'Registros de Ventas',
      ventas: [],
      resumen: {},
      compradores: [],
      productos: [],
      error: 'Error al cargar los registros',
      usuario: req.session.usuario || null
    });
  }
};

export const obtenerDetalleVenta = async (req, res) => {
  try {
    const { id } = req.params;
    const venta = await Compra.findByPk(id, {
      include: [
        { model: Comprador },
        {
          model: Lote,
          include: [{
            model: Especie,
            include: [{ model: Tipo }]
          }]
        }
      ]
    });

    if (!venta) {
      return res.status(404).json({ success: false, message: 'Venta no encontrada' });
    }

    res.json({ success: true, data: venta });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al cargar los detalles' });
  }
};

export const exportarRegistros = async (req, res) => {
  try {
    const { fecha_desde, fecha_hasta, comprador_id, producto_id } = req.query;
    const whereCompra = {};
    const whereEspecie = {};

    if (fecha_desde || fecha_hasta) {
      whereCompra.fecha = {};
      if (fecha_desde) {
        const desde = new Date(fecha_desde);
        desde.setHours(0, 0, 0, 0);
        whereCompra.fecha[Op.gte] = desde;
      }
      if (fecha_hasta) {
        const hasta = new Date(fecha_hasta);
        hasta.setHours(23, 59, 59, 999);
        whereCompra.fecha[Op.lte] = hasta;
      }
    }

    if (comprador_id && comprador_id.trim() !== '') whereCompra.codigo_cpr = comprador_id;
    if (producto_id && producto_id.trim() !== '') whereEspecie.id_epe = producto_id;

    const ventas = await Compra.findAll({
      where: Object.keys(whereCompra).length > 0 ? whereCompra : undefined,
      include: [
        { model: Comprador, required: true },
        {
          model: Lote,
          required: true,
          include: [{
            model: Especie,
            required: true,
            where: Object.keys(whereEspecie).length > 0 ? whereEspecie : undefined,
            include: [{ model: Tipo }]
          }]
        }
      ],
      order: [['fecha', 'DESC']]
    });

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Registros de Ventas');

    worksheet.columns = [
      { header: 'ID Venta', key: 'id', width: 10 },
      { header: 'Fecha', key: 'fecha', width: 15 },
      { header: 'Comprador', key: 'comprador', width: 25 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Producto', key: 'producto', width: 20 },
      { header: 'Tipo', key: 'tipo', width: 15 },
      { header: 'Cantidad (kg)', key: 'cantidad', width: 12 },
      { header: 'Precio Unitario', key: 'precio_unitario', width: 15 },
      { header: 'Total', key: 'total', width: 15 },
      { header: 'Estado', key: 'estado', width: 12 }
    ];

    // Estilo encabezado
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '4472C4' } };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    // Agregar datos
    ventas.forEach((venta, index) => {
      const comprador = venta.Comprador;
      const especie = venta.Lote?.Especie;
      const tipo = especie?.Tipo;

      worksheet.addRow({
        id: venta.id_cmp,
        fecha: venta.fecha ? new Date(venta.fecha).toLocaleDateString('es-MX') : 'N/A',
        comprador: comprador ? `${comprador.nombre} ${comprador.apellido_paterno}` : 'N/A',
        email: comprador?.correo || 'N/A',
        producto: especie?.nombre || 'N/A',
        tipo: tipo?.nombre || 'N/A',
        cantidad: venta.kilos_compra || 0,
        precio_unitario: venta.precio_kilo_final || 0,
        total: venta.precio_total || 0,
        estado: 'Completada'
      });

      const dataRow = worksheet.getRow(index + 2);
      dataRow.getCell('cantidad').numFmt = '0.00';
      dataRow.getCell('precio_unitario').numFmt = '"$"#,##0.00';
      dataRow.getCell('total').numFmt = '"$"#,##0.00';
    });

    // Totales
    const totalVentas = ventas.reduce((sum, venta) => sum + parseFloat(venta.precio_total), 0);
    const totalKilos = ventas.reduce((sum, venta) => sum + parseFloat(venta.kilos_compra), 0);

    worksheet.addRow({ comprador: 'TOTALES:', cantidad: totalKilos, total: totalVentas });
    const totalesRow = worksheet.getRow(ventas.length + 3);
    totalesRow.font = { bold: true };
    totalesRow.getCell('cantidad').numFmt = '0.00';
    totalesRow.getCell('total').numFmt = '"$"#,##0.00';

    // Información del reporte
    worksheet.addRow({});
    worksheet.addRow({ comprador: 'INFORMACIÓN DEL REPORTE:' }).font = { bold: true };
    
    const filtrosActivos = [];
    if (fecha_desde && fecha_hasta) filtrosActivos.push(`Desde ${fecha_desde} hasta ${fecha_hasta}`);
    else if (fecha_desde) filtrosActivos.push(`Desde ${fecha_desde}`);
    else if (fecha_hasta) filtrosActivos.push(`Hasta ${fecha_hasta}`);
    if (comprador_id) filtrosActivos.push('Filtro por comprador');
    if (producto_id) filtrosActivos.push('Filtro por producto');
    
    worksheet.addRow({ comprador: 'Filtros aplicados: ' + (filtrosActivos.join(', ') || 'Todos los registros') });
    worksheet.addRow({ comprador: `Total de ventas exportadas: ${ventas.length}` });
    worksheet.addRow({ comprador: `Fecha de exportación: ${new Date().toLocaleString('es-MX')}` });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="registros-ventas-${new Date().toISOString().split('T')[0]}.xlsx"`);

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al exportar los registros' });
  }
};