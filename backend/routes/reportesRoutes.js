import { Router } from 'express';
import asyncHandler from '../middlewares/asyncHandler.js';
import { optionalAuth, requireAuth } from '../middlewares/authMiddleware.js';
import { addComment, listComments, listHistory } from '../controllers/comentariosController.js';
import {
  createReport, deleteReport, getReport, listMyReports, listReports, updateReport,
} from '../controllers/reportesController.js';
import { uploadPhoto } from '../middlewares/uploadMiddleware.js';
import { validateId, validateReportPayload } from '../middlewares/validationMiddleware.js';

const router = Router();
router.get('/', asyncHandler(listReports));
router.get('/usuario/mis-reportes', requireAuth, asyncHandler(listMyReports));
router.post('/', optionalAuth, uploadPhoto, validateReportPayload, asyncHandler(createReport));
router.get('/:id', validateId, asyncHandler(getReport));
router.put('/:id', requireAuth, validateId, uploadPhoto, validateReportPayload, asyncHandler(updateReport));
router.delete('/:id', requireAuth, validateId, asyncHandler(deleteReport));
router.post('/:id/comentarios', optionalAuth, validateId, asyncHandler(addComment));
router.get('/:id/comentarios', validateId, asyncHandler(listComments));
router.get('/:id/historial', validateId, asyncHandler(listHistory));

export default router;
