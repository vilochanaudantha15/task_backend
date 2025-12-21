import express from 'express';
import {
  getItem,
  createItem,
  updateItem,
  deleteItem,
  searchItems
} from '../controllers/itemController.js';
import { authenticateToken } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

// GET routes work for both public and authenticated users
router.get('/search', authenticateToken, searchItems);
router.get('/:itemId', authenticateToken, getItem);

// POST/PUT/DELETE routes require authentication
router.post('/', authenticateToken, upload.array('images', 12), createItem);
router.put('/:itemId', authenticateToken, updateItem);
router.delete('/:itemId', authenticateToken, deleteItem);

export default router;