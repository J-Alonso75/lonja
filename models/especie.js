import { DataTypes } from 'sequelize';
import db from '../config/db.js';

const Especie = db.define('Especie', {
    id_epe: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    nombre: {
        type: DataTypes.STRING(25),
        allowNull: false
    },
    id_ite: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'Lote',
            key: 'id_ite'
        }
    },
    id_tpo: {
        type: DataTypes.SMALLINT,
        allowNull: false,
        references: {
            model: 'Tipo',
            key: 'id_tpo'
        }
    },
    imagen: {
        type: DataTypes.STRING(100),
        allowNull: true
    }
}, {
    tableName: 'Especie',
    timestamps: false
});

export default Especie;