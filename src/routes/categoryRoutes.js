import express from 'express';
import { 
  getAllCategories, 
  getCategoryItems, 
  getCategory 
} from '../controllers/categoryController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// GET routes
router.get('/', authenticateToken, getAllCategories);
router.get('/:categoryId', authenticateToken, getCategory);

// IMPORTANT: This is the correct route pattern that matches frontend
router.get('/branches/:branchId/categories/:categoryId/items', authenticateToken, getCategoryItems);

export default router;