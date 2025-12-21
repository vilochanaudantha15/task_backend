import express from 'express';
import { getDashboardStats } from '../controllers/dashboardController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Dashboard requires authentication
router.get('/stats', authenticateToken, getDashboardStats);

export default router;