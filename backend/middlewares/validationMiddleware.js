import fs from 'node:fs/promises';
import path from 'node:path';
import { uploadDirectory } from './uploadMiddleware.js';
import { ApiError } from './errors.js';

function isValidCoordinates(latitude, longitude) {
  return latitude !== '' && longitude !== ''
    && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude))
    && Number(latitude) >= -90 && Number(latitude) <= 90
    && Number(longitude) >= -180 && Number(longitude) <= 180;
}

function validateReport(req) {
  const { titulo, descripcion, latitud, longitud, direccion, comunidad } = req.body || {};
  if (typeof titulo !== 'string' || titulo.trim().length < 3 || titulo.trim().length > 160) {
    throw new ApiError(400, 'El título debe tener entre 3 y 160 caracteres.');
  }
  if (typeof descripcion !== 'string' || descripcion.trim().length < 10 || descripcion.trim().length > 5000) {
    throw new ApiError(400, 'La descripción debe tener entre 10 y 5000 caracteres.');
  }
  if (!isValidCoordinates(latitud, longitud)) {
    throw new ApiError(400, 'La latitud o longitud no son válidas.');
  }
  if (typeof direccion !== 'string' || direccion.trim().length > 255) {
    throw new ApiError(400, 'La dirección debe tener como máximo 255 caracteres.');
  }
  if (comunidad !== undefined && (typeof comunidad !== 'string' || comunidad.trim().length > 100)) {
    throw new ApiError(400, 'La comunidad debe tener como máximo 100 caracteres.');
  }
  if (req.body?.nivel_gravedad && !['bajo', 'medio', 'alto'].includes(req.body.nivel_gravedad)) {
    throw new ApiError(400, 'El nivel de gravedad debe ser bajo, medio o alto.');
  }
}

export async function validateReportPayload(req, res, next) {
  try {
    validateReport(req);
    next();
  } catch (error) {
    if (req.file) {
      try {
        await fs.unlink(path.join(uploadDirectory, path.basename(req.file.filename)));
      } catch (cleanupError) {
        if (cleanupError.code !== 'ENOENT') console.error('Could not remove invalid upload:', cleanupError);
      }
    }
    next(error);
  }
}

export function validateId(req, res, next) {
  const candidate = req.params.id.replace(/^BA-/i, '');
  if (!/^\d+$/.test(candidate) || Number(candidate) < 1) {
    return next(new ApiError(400, 'El identificador del reporte no es válido.'));
  }
  req.reportId = Number(candidate);
  return next();
}
