import { Router } from 'express';
import asyncHandler from '../middlewares/asyncHandler.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import requireAdmin from '../middlewares/adminMiddleware.js';
import { adminListReports, listUsers, statistics, updateStatus } from '../controllers/adminController.js';
import { validateId } from '../middlewares/validationMiddleware.js';

const router = Router();
router.use(requireAuth, requireAdmin);
router.get('/reportes', asyncHandler(adminListReports));
router.put('/reportes/:id/estado', validateId, asyncHandler(updateStatus));
router.get('/estadisticas', asyncHandler(statistics));
router.get('/usuarios', asyncHandler(listUsers));

export default router;
