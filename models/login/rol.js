import { DataTypes } from 'sequelize';
import db from '../../config/db.js';

const Rol = db.define('Rol', {
    id_rol: {
        primaryKey: true,
        type: DataTypes.INTEGER,
        autoIncrement: true,
        allowNull: false
    },
    nombre: {
        type: DataTypes.STRING(30),
        allowNull: false,
        unique: true
    },
    descripcion: {
        type: DataTypes.STRING(100),
        allowNull: true
    }
}, {
    tableName: 'Rol',
    timestamps: false
});

export default Rol;