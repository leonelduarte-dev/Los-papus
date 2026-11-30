import { Router } from 'express';
import asyncHandler from '../middlewares/asyncHandler.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { login, logout, profile, register, updateProfile } from '../controllers/authController.js';

const router = Router();
router.post('/registro', asyncHandler(register));
router.post('/login', asyncHandler(login));
router.post('/logout', requireAuth, logout);
router.get('/perfil', requireAuth, asyncHandler(profile));
router.put('/perfil', requireAuth, asyncHandler(updateProfile));

export default router;
