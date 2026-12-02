import { Router } from 'express';
import {
  getNutritionByDate,
  addFoodEntry,
  updateFoodEntry,
  deleteFoodEntry,
  updateWaterIntake,
} from '../controllers/nutritionController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', getNutritionByDate);
router.post('/food', addFoodEntry);
router.put('/food/:entryId', updateFoodEntry);
router.delete('/food/:entryId', deleteFoodEntry);
router.put('/water', updateWaterIntake);

export default router;
