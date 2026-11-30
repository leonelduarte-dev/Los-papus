import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import { ApiError } from './errors.js';

export const uploadDirectory = path.resolve(process.env.UPLOAD_DIR || 'uploads');
fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const storage = multer.diskStorage({
  destination: (req, file, callback) => callback(null, uploadDirectory),
  filename: (req, file, callback) => {
    const extension = file.mimetype === 'image/jpeg' ? '.jpg'
      : file.mimetype === 'image/png' ? '.png' : '.webp';
    callback(null, `${randomUUID()}${extension}`);
  },
});

const multerUpload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) {
      const error = new Error('La fotografía debe ser JPG, PNG o WebP.');
      error.status = 400;
      callback(error);
      return;
    }
    callback(null, true);
  },
}).single('fotografia');

function matchesImageSignature(buffer, mimetype) {
  if (mimetype === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimetype === 'image/png') {
    return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  return mimetype === 'image/webp'
    && buffer.toString('ascii', 0, 4) === 'RIFF'
    && buffer.toString('ascii', 8, 12) === 'WEBP';
}

export function uploadPhoto(req, res, next) {
  multerUpload(req, res, async (error) => {
    if (error) return next(error);
    if (!req.file) return next();
    try {
      const handle = await fs.promises.open(path.join(uploadDirectory, req.file.filename), 'r');
      let signature;
      try {
        signature = Buffer.alloc(12);
        await handle.read(signature, 0, signature.length, 0);
      } finally {
        await handle.close();
      }
      if (!matchesImageSignature(signature, req.file.mimetype)) {
        await fs.promises.unlink(path.join(uploadDirectory, req.file.filename));
        return next(new ApiError(400, 'El contenido del archivo no coincide con una imagen JPG, PNG o WebP válida.'));
      }
      return next();
    } catch (validationError) {
      if (validationError.code === 'ENOENT') return next(validationError);
      return next(validationError);
    }
  });
}
