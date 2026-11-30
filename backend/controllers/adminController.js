import pool from '../config/database.js';
import { ApiError } from '../middlewares/errors.js';
import { listReports } from './reportesController.js';

const validStatuses = ['Pendiente', 'En revisión', 'En proceso', 'Reparado'];

export async function updateStatus(req, res) {
  const { estado, comentario = '' } = req.body || {};
  if (!validStatuses.includes(estado)) {
    throw new ApiError(400, `El estado debe ser uno de: ${validStatuses.join(', ')}.`);
  }
  if (typeof comentario !== 'string' || comentario.length > 1000) {
    throw new ApiError(400, 'El comentario debe tener como máximo 1000 caracteres.');
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      'SELECT estado FROM reportes WHERE id_reporte = ? FOR UPDATE',
      [req.reportId],
    );
    if (!rows.length) throw new ApiError(404, 'No se encontró el reporte.');
    const previous = rows[0].estado;
    await connection.execute(
      `UPDATE reportes SET estado = ?, fecha_actualizacion = CURRENT_TIMESTAMP WHERE id_reporte = ?`,
      [estado, req.reportId],
    );
    await connection.execute(
      `INSERT INTO historial_reportes
        (id_reporte, id_administrador, estado_anterior, estado_nuevo, comentario)
       VALUES (?, ?, ?, ?, ?)`,
      [req.reportId, req.user.id_usuario, previous, estado, comentario.trim() || null],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  const [reports] = await pool.execute(
    `SELECT id_reporte, estado, fecha_actualizacion FROM reportes WHERE id_reporte = ?`,
    [req.reportId],
  );
  return res.json({ report: reports[0] });
}

export async function listUsers(req, res) {
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 50, 1), 100);
  const offset = Math.max(Number.parseInt(req.query.offset, 10) || 0, 0);
  const [users] = await pool.execute(
    `SELECT u.id_usuario, u.nombre, u.apellido, u.correo_electronico, u.telefono, u.rol, u.fecha_registro,
      COUNT(r.id_reporte) AS total_reportes
     FROM usuarios u LEFT JOIN reportes r ON r.id_usuario = u.id_usuario
     GROUP BY u.id_usuario ORDER BY u.fecha_registro DESC LIMIT ? OFFSET ?`,
    [limit, offset],
  );
  return res.json({ users });
}

export async function statistics(req, res) {
  const [[totals]] = await pool.execute('SELECT COUNT(*) AS total_reportes FROM reportes');
  const [statuses] = await pool.execute(
    `SELECT estado, COUNT(*) AS cantidad FROM reportes GROUP BY estado ORDER BY estado`,
  );
  const [severity] = await pool.execute(
    `SELECT nivel_gravedad, COUNT(*) AS cantidad FROM reportes GROUP BY nivel_gravedad ORDER BY nivel_gravedad`,
  );
  return res.json({ total_reportes: totals.total_reportes, por_estado: statuses, por_gravedad: severity });
}

export { listReports as adminListReports };
