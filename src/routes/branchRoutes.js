import express from 'express';
import { 
  getAllBranches, 
  getBranch, 
  getBranchCategories 
} from '../controllers/branchController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// All GET routes work for both public and authenticated users
router.get('/', authenticateToken, getAllBranches);
router.get('/:branchId', authenticateToken, getBranch);
router.get('/:branchId/categories', authenticateToken, getBranchCategories);

export default router;