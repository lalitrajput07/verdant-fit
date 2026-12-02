import { Router } from 'express';
import {
  getProgressOverview,
  addWeightLog,
  deleteWeightLog,
  createGoal,
  updateGoal,
  deleteGoal,
} from '../controllers/progressController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', getProgressOverview);
router.post('/weight', addWeightLog);
router.delete('/weight/:id', deleteWeightLog);
router.post('/goals', createGoal);
router.put('/goals/:id', updateGoal);
router.delete('/goals/:id', deleteGoal);

export default router;
