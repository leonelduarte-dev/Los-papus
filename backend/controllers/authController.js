import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/database.js';
import { ApiError } from '../middlewares/errors.js';

const userFields = 'id_usuario, nombre, apellido, correo_electronico, telefono, rol, fecha_registro';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function issueToken(user) {
  return jwt.sign({ sub: String(user.id_usuario) }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });
}

function readPassword(body) {
  return body.contraseña ?? body.password;
}

export async function register(req, res) {
  const body = req.body || {};
  const { nombre, apellido, correo_electronico, telefono } = body;
  const password = readPassword(body);
  if (typeof nombre !== 'string' || nombre.trim().length < 2 || nombre.trim().length > 100
    || typeof apellido !== 'string' || apellido.trim().length < 2 || apellido.trim().length > 100) {
    throw new ApiError(400, 'Nombre y apellido deben tener entre 2 y 100 caracteres.');
  }
  if (typeof correo_electronico !== 'string' || !emailPattern.test(correo_electronico)
    || correo_electronico.length > 190) {
    throw new ApiError(400, 'Proporciona un correo electrónico válido.');
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
    throw new ApiError(400, 'La contraseña debe tener entre 8 y 72 caracteres.');
  }
  if (telefono !== undefined && telefono !== null
    && (typeof telefono !== 'string' || telefono.length > 30)) {
    throw new ApiError(400, 'El teléfono debe tener como máximo 30 caracteres.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [result] = await pool.execute(
    `INSERT INTO usuarios (nombre, apellido, correo_electronico, telefono, contraseña_hash, rol)
     VALUES (?, ?, ?, ?, ?, 'ciudadano')`,
    [nombre.trim(), apellido.trim(), correo_electronico.trim().toLowerCase(), telefono?.trim() || null, passwordHash],
  );
  const [rows] = await pool.execute(
    `SELECT ${userFields} FROM usuarios WHERE id_usuario = ?`,
    [result.insertId],
  );
  const user = rows[0];
  return res.status(201).json({ user, token: issueToken(user) });
}

export async function login(req, res) {
  const body = req.body || {};
  const { correo_electronico } = body;
  const password = readPassword(body);
  if (typeof correo_electronico !== 'string' || typeof password !== 'string') {
    throw new ApiError(400, 'Correo electrónico y contraseña son obligatorios.');
  }
  const [rows] = await pool.execute(
    `SELECT ${userFields}, contraseña_hash FROM usuarios WHERE correo_electronico = ?`,
    [correo_electronico.trim().toLowerCase()],
  );
  if (!rows.length || !(await bcrypt.compare(password, rows[0].contraseña_hash))) {
    throw new ApiError(401, 'Correo electrónico o contraseña incorrectos.');
  }
  const { contraseña_hash, ...user } = rows[0];
  return res.json({ user, token: issueToken(user) });
}

export async function profile(req, res) {
  const [rows] = await pool.execute(
    `SELECT ${userFields} FROM usuarios WHERE id_usuario = ?`,
    [req.user.id_usuario],
  );
  return res.json({ user: rows[0] });
}

export async function updateProfile(req, res) {
  const body = req.body || {};
  const allowed = ['nombre', 'apellido', 'telefono'];
  const updates = [];
  const values = [];
  for (const field of allowed) {
    if (Object.hasOwn(body, field)) {
      const value = body[field];
      const max = field === 'telefono' ? 30 : 100;
      if (typeof value !== 'string' || (field !== 'telefono' && value.trim().length < 2)
        || value.length > max) {
        throw new ApiError(400, `El campo ${field} no es válido.`);
      }
      updates.push(`${field} = ?`);
      values.push(value.trim() || null);
    }
  }
  if (!updates.length) throw new ApiError(400, 'Indica al menos un campo para actualizar.');
  values.push(req.user.id_usuario);
  await pool.execute(`UPDATE usuarios SET ${updates.join(', ')} WHERE id_usuario = ?`, values);
  return profile(req, res);
}

export function logout(req, res) {
  return res.json({ message: 'Sesión cerrada. Elimina el token almacenado en el cliente.' });
}
