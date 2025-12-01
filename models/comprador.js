import { DataTypes } from 'sequelize';
import db from '../config/db.js';

const Comprador = db.define('Comprador', {
    codigo_cpr: {
        type: DataTypes.SMALLINT,
        primaryKey: true,
        autoIncrement: true
    },
    nombre: {
        type: DataTypes.STRING(15),
        allowNull: false
    },
    apellido_paterno: {
        type: DataTypes.STRING(15),
        allowNull: false
    },
    apellido_materno: {
        type: DataTypes.STRING(15),
        allowNull: false
    },
    direccion: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    correo: {
        type: DataTypes.STRING(90),
        allowNull: false,
        validate: {
            isEmail: true
        }
    }
}, {
    tableName: 'Comprador',
    timestamps: false
});

export default Comprador;