import { DataTypes } from 'sequelize';
import db from '../config/db.js';

const Tipo = db.define('Tipo', {
    id_tpo: {
        type: DataTypes.SMALLINT,
        primaryKey: true,
        autoIncrement: true
    },
    nombre: {
        type: DataTypes.STRING(30),
        allowNull: false
    }
}, {
    tableName: 'Tipo',
    timestamps: false
});

export default Tipo;