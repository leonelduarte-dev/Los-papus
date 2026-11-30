import pool from '../config/database.js';
import { ApiError } from '../middlewares/errors.js';

export async function addComment(req, res) {
  const body = req.body || {};
  const text = body.comentario ?? body.text;
  const author = body.nombre_autor ?? body.author ?? '';
  if (typeof text !== 'string' || !text.trim() || text.trim().length > 500) {
    throw new ApiError(400, 'El comentario debe tener entre 1 y 500 caracteres.');
  }
  if (typeof author !== 'string' || author.trim().length > 60) {
    throw new ApiError(400, 'El nombre debe tener como máximo 60 caracteres.');
  }
  const [report] = await pool.execute('SELECT id_reporte FROM reportes WHERE id_reporte = ?', [req.reportId]);
  if (!report.length) throw new ApiError(404, 'No se encontró el reporte.');
  const [result] = await pool.execute(
    `INSERT INTO comentarios (id_reporte, id_usuario, nombre_autor, comentario)
     VALUES (?, ?, ?, ?)`,
    [req.reportId, req.user?.id_usuario || null, author.trim() || null, text.trim()],
  );
  return res.status(201).json({
    comment: {
      id: result.insertId,
      author: author.trim() || 'Vecino/a',
      text: text.trim(),
      createdAt: new Date().toISOString(),
    },
  });
}

export async function listComments(req, res) {
  const [report] = await pool.execute('SELECT id_reporte FROM reportes WHERE id_reporte = ?', [req.reportId]);
  if (!report.length) throw new ApiError(404, 'No se encontró el reporte.');
  const [rows] = await pool.execute(
    `SELECT id_comentario, nombre_autor, comentario, fecha_comentario
     FROM comentarios WHERE id_reporte = ? ORDER BY fecha_comentario ASC`,
    [req.reportId],
  );
  return res.json({
    comments: rows.map((row) => ({
      id: row.id_comentario,
      author: row.nombre_autor || 'Vecino/a',
      text: row.comentario,
      createdAt: row.fecha_comentario,
    })),
  });
}

export async function listHistory(req, res) {
  const [report] = await pool.execute('SELECT id_reporte FROM reportes WHERE id_reporte = ?', [req.reportId]);
  if (!report.length) throw new ApiError(404, 'No se encontró el reporte.');
  const [rows] = await pool.execute(
    `SELECT h.id_historial, h.estado_anterior, h.estado_nuevo, h.comentario, h.fecha_cambio,
      u.id_usuario AS id_administrador, u.nombre, u.apellido
     FROM historial_reportes h
     JOIN usuarios u ON u.id_usuario = h.id_administrador
     WHERE h.id_reporte = ? ORDER BY h.fecha_cambio DESC`,
    [req.reportId],
  );
  return res.json({ history: rows });
}
