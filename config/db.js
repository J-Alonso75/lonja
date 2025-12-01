import { Sequelize } from "sequelize";
import dotenv from 'dotenv';

dotenv.config();

const db = new Sequelize('lonnja', 'root', 'Alonso2025', {
    host: '127.0.0.1',
    port: '3306',
    dialect: 'mariadb',
    pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
    },
    logging: false 
});

// Probar conexión
db.authenticate()
    .then(() => console.log('✅ Conectado a MariaDB - Lonja System'))
    .catch(err => console.error('❌ Error conectando a la BD:', err));

export default db;