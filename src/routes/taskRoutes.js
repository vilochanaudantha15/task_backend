import express from 'express';
import {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  addComment,
  getTaskStats,
  getDashboardStats,
  updateTaskStatusBulk,
  getTaskActivity
} from '../controllers/taskController.js';
import { authenticateToken, requireAuth } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken, requireAuth);

// Task routes
router.get('/', getAllTasks);
router.get('/stats', getTaskStats);
router.get('/dashboard-stats', getDashboardStats);
router.get('/:id', getTaskById);
router.get('/:id/activity', getTaskActivity);
router.post('/', createTask);
router.put('/:id', updateTask);
router.put('/bulk/status', updateTaskStatusBulk);
router.delete('/:id', deleteTask);

// Comment routes
router.post('/:id/comments', addComment);

export default router;