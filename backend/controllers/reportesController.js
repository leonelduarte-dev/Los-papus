import pool from '../config/database.js';
import { ApiError } from '../middlewares/errors.js';
import { uploadDirectory } from '../middlewares/uploadMiddleware.js';
import fs from 'node:fs/promises';
import path from 'node:path';

function publicImage(req, filename) {
  if (!filename) return '';
  const base = (process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  return `${base}/uploads/${encodeURIComponent(filename)}`;
}

function mapReport(req, row, comments = []) {
  const image = publicImage(req, row.fotografia);
  const location = `${row.latitud}, ${row.longitud}`;
  const reportCode = `BA-${String(row.id_reporte).padStart(6, '0')}`;
  return {
    id: row.id_reporte,
    code: reportCode,
    id_reporte: row.id_reporte,
    id_usuario: row.id_usuario,
    titulo: row.titulo,
    street: row.titulo,
    descripcion: row.descripcion,
    description: row.descripcion,
    nivel_gravedad: row.nivel_gravedad,
    latitud: row.latitud,
    latitude: row.latitud,
    longitud: row.longitud,
    longitude: row.longitud,
    direccion: row.direccion || '',
    comunidad: row.comunidad || '',
    community: row.comunidad || '',
    location,
    fotografia: image,
    image,
    estado: row.estado,
    status: row.estado,
    fecha_reporte: row.fecha_reporte,
    createdAt: row.fecha_reporte,
    fecha_actualizacion: row.fecha_actualizacion,
    comments,
  };
}

async function commentsFor(ids) {
  if (!ids.length) return new Map();
  const [rows] = await pool.query(
    `SELECT c.id_comentario, c.id_reporte, c.nombre_autor, c.comentario, c.fecha_comentario
     FROM comentarios c WHERE c.id_reporte IN (?) ORDER BY c.fecha_comentario ASC`,
    [ids],
  );
  const result = new Map();
  for (const row of rows) {
    if (!result.has(row.id_reporte)) result.set(row.id_reporte, []);
    result.get(row.id_reporte).push({
      id: row.id_comentario,
      author: row.nombre_autor || 'Vecino/a',
      text: row.comentario,
      createdAt: row.fecha_comentario,
    });
  }
  return result;
}

const reportSelect = `SELECT id_reporte, id_usuario, titulo, descripcion, nivel_gravedad,
  latitud, longitud, direccion, comunidad, fotografia, estado, fecha_reporte, fecha_actualizacion
  FROM reportes`;

export async function listReports(req, res) {
  const params = [];
  let where = '';
  if (req.query.estado) {
    where = ' WHERE estado = ?';
    params.push(req.query.estado);
  }
  const [rows] = await pool.execute(`${reportSelect}${where} ORDER BY fecha_reporte DESC`, params);
  const comments = await commentsFor(rows.map((row) => row.id_reporte));
  return res.json({ reports: rows.map((row) => mapReport(req, row, comments.get(row.id_reporte) || [])) });
}

export async function listMyReports(req, res) {
  const [rows] = await pool.execute(
    `${reportSelect} WHERE id_usuario = ? ORDER BY fecha_reporte DESC`,
    [req.user.id_usuario],
  );
  const comments = await commentsFor(rows.map((row) => row.id_reporte));
  return res.json({ reports: rows.map((row) => mapReport(req, row, comments.get(row.id_reporte) || [])) });
}

export async function getReport(req, res) {
  const [rows] = await pool.execute(`${reportSelect} WHERE id_reporte = ?`, [req.reportId]);
  if (!rows.length) throw new ApiError(404, 'No se encontró el reporte.');
  const comments = await commentsFor([rows[0].id_reporte]);
  return res.json({ report: mapReport(req, rows[0], comments.get(rows[0].id_reporte) || []) });
}

export async function createReport(req, res) {
  const { titulo, descripcion, latitud, longitud, direccion, comunidad, nivel_gravedad = 'medio' } = req.body;
  let result;
  try {
    [result] = await pool.execute(
      `INSERT INTO reportes
        (id_usuario, titulo, descripcion, nivel_gravedad, latitud, longitud, direccion, comunidad, fotografia, estado)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pendiente')`,
      [
        req.user?.id_usuario || null,
        titulo.trim(),
        descripcion.trim(),
        nivel_gravedad,
        Number(latitud),
        Number(longitud),
        direccion.trim() || null,
        comunidad?.trim() || null,
        req.file?.filename || null,
      ],
    );
  } catch (error) {
    await removeUploadedFile(req.file?.filename);
    throw error;
  }
  const [rows] = await pool.execute(`${reportSelect} WHERE id_reporte = ?`, [result.insertId]);
  return res.status(201).json({ report: mapReport(req, rows[0]) });
}

function canManageReport(req, ownerId) {
  return req.user && (req.user.rol === 'administrador' || req.user.id_usuario === ownerId);
}

export async function updateReport(req, res) {
  const [existing] = await pool.execute(
    'SELECT id_usuario, fotografia FROM reportes WHERE id_reporte = ?',
    [req.reportId],
  );
  if (!existing.length) throw new ApiError(404, 'No se encontró el reporte.');
  if (!canManageReport(req, existing[0].id_usuario)) {
    throw new ApiError(403, 'Solo quien registró el reporte o un administrador puede editarlo.');
  }
  const { titulo, descripcion, latitud, longitud, direccion, comunidad, nivel_gravedad = 'medio' } = req.body;
  try {
    await pool.execute(
      `UPDATE reportes SET titulo = ?, descripcion = ?, nivel_gravedad = ?, latitud = ?, longitud = ?,
        direccion = ?, comunidad = ?, fotografia = ?, fecha_actualizacion = CURRENT_TIMESTAMP
       WHERE id_reporte = ?`,
      [
        titulo.trim(), descripcion.trim(), nivel_gravedad, Number(latitud), Number(longitud),
        direccion.trim() || null, comunidad?.trim() || null,
        req.file?.filename || existing[0].fotografia, req.reportId,
      ],
    );
  } catch (error) {
    await removeUploadedFile(req.file?.filename);
    throw error;
  }
  if (req.file && existing[0].fotografia) await removeUploadedFile(existing[0].fotografia);
  const [rows] = await pool.execute(`${reportSelect} WHERE id_reporte = ?`, [req.reportId]);
  return res.json({ report: mapReport(req, rows[0]) });
}

export async function deleteReport(req, res) {
  const [existing] = await pool.execute('SELECT id_usuario, fotografia FROM reportes WHERE id_reporte = ?', [req.reportId]);
  if (!existing.length) throw new ApiError(404, 'No se encontró el reporte.');
  if (!canManageReport(req, existing[0].id_usuario)) {
    throw new ApiError(403, 'Solo quien registró el reporte o un administrador puede eliminarlo.');
  }
  await pool.execute('DELETE FROM reportes WHERE id_reporte = ?', [req.reportId]);
  await removeUploadedFile(existing[0].fotografia);
  return res.status(204).end();
}

export async function removeUploadedFile(filename) {
  if (!filename) return;
  try {
    await fs.unlink(path.join(uploadDirectory, path.basename(filename)));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
