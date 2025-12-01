import { DataTypes } from 'sequelize';
import db from '../../config/db.js';

const UsuarioRol = db.define('UsuarioRol', {
    id_usuario_rol: {
        primaryKey: true,
        type: DataTypes.INTEGER,
        autoIncrement: true,
        allowNull: false
    },
    id_usuario: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'Usuario',
            key: 'id_usuario'
        }
    },
    id_rol: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'Rol',
            key: 'id_rol'
        }
    }
}, {
    tableName: 'UsuarioRol',
    timestamps: false
});

export default UsuarioRol;