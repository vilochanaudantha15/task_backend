import express from 'express';
import {
  getAllBranches,
  getBranchById,
  createBranch,
  updateBranch,
  deleteBranch,
  getBranchStats,
  getBranchTasks
} from '../controllers/branchController.js';
import { authenticateToken, requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Public routes (authenticated)
router.get('/', authenticateToken, requireAuth, getAllBranches);
router.get('/:id', authenticateToken, requireAuth, getBranchById);
router.get('/:id/stats', authenticateToken, requireAuth, getBranchStats);
router.get('/:id/tasks', authenticateToken, requireAuth, getBranchTasks);

// Admin only routes
router.post('/', authenticateToken, requireAuth, requireAdmin, createBranch);
router.put('/:id', authenticateToken, requireAuth, requireAdmin, updateBranch);
router.delete('/:id', authenticateToken, requireAuth, requireAdmin, deleteBranch);

export default router;