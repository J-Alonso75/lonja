import { DataTypes } from 'sequelize';
import db from '../config/db.js';

const Compra = db.define('Compra', {
    id_cmp: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    codigo_cpr: {
        type: DataTypes.SMALLINT,
        allowNull: false,
        references: {
            model: 'Comprador',
            key: 'codigo_cpr'
        }
    },
    id_ite: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'Lote',
            key: 'id_ite'
        }
    },
      kilos_compra: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
    precio_kilo_final: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    precio_total: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    fecha: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: 'Compra',
    timestamps: false
});

export default Compra;