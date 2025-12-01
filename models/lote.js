import { DataTypes } from 'sequelize';
import db from '../config/db.js';

const Lote = db.define('Lote', {
    id_ite: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    kilos: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    numero_cajas: {
        type: DataTypes.SMALLINT,
        allowNull: false
    },
    precio_kilo_saida: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    fecha: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: 'Lote',
    timestamps: false
});

export default Lote;