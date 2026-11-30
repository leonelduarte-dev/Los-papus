import jwt from 'jsonwebtoken';
import pool from '../config/database.js';
import asyncHandler from './asyncHandler.js';
import { ApiError } from './errors.js';

async function loadUser(req) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new ApiError(401, 'Se requiere iniciar sesión.');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'La sesión no es válida o expiró.');
  }

  const [rows] = await pool.execute(
    'SELECT id_usuario, nombre, apellido, correo_electronico, telefono, rol FROM usuarios WHERE id_usuario = ?',
    [payload.sub],
  );
  if (!rows.length) throw new ApiError(401, 'La sesión no es válida.');
  req.user = rows[0];
}

export const requireAuth = asyncHandler(async (req, res, next) => {
  await loadUser(req);
  next();
});

export const optionalAuth = asyncHandler(async (req, res, next) => {
  if ((req.get('authorization') || '').startsWith('Bearer ')) await loadUser(req);
  next();
});
