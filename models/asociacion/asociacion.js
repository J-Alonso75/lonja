import Comprador from '../comprador.js';
import Lote from '../lote.js';
import Compra from '../compra.js';
import Especie from '../especie.js';
import Tipo from '../tipo.js';
import Usuario from '../login/usuario.js';
import Rol from '../login/rol.js';
import UsuarioRol from '../login/usuarioRol.js';

// Relaciones del sistema Lonja
Comprador.hasMany(Compra, { foreignKey: 'codigo_cpr' });
Compra.belongsTo(Comprador, { foreignKey: 'codigo_cpr' });

Lote.hasOne(Compra, { foreignKey: 'id_ite' });
Compra.belongsTo(Lote, { foreignKey: 'id_ite' });

Tipo.hasMany(Especie, { foreignKey: 'id_tpo' });
Especie.belongsTo(Tipo, { foreignKey: 'id_tpo' });

Lote.hasOne(Especie, { foreignKey: 'id_ite' });
Especie.belongsTo(Lote, { foreignKey: 'id_ite' });

// Relaciones de autenticación
Usuario.belongsToMany(Rol, {
    through: UsuarioRol,
    foreignKey: 'id_usuario',
    otherKey: 'id_rol',
    as: 'roles'
});

Rol.belongsToMany(Usuario, {
    through: UsuarioRol,
    foreignKey: 'id_rol',
    otherKey: 'id_usuario',
    as: 'usuarios'
});

Usuario.hasOne(Comprador, {
  foreignKey: 'id_usuario', // Agregar este campo al modelo Comprador
  as: 'comprador'
});

Comprador.belongsTo(Usuario, {
  foreignKey: 'id_usuario',
  as: 'usuario'
});

export { 
    Comprador, Lote, Compra, Especie, Tipo, 
    Usuario, Rol, UsuarioRol 
};