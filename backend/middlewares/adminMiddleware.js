import { ApiError } from './errors.js';

export default function requireAdmin(req, res, next) {
  if (!req.user) return next(new ApiError(401, 'Se requiere iniciar sesión.'));
  if (req.user.rol !== 'administrador') {
    return next(new ApiError(403, 'Esta acción requiere permisos de administrador.'));
  }
  return next();
}
