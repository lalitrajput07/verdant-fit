import { Router } from 'express';
import { getDietMeals } from '../controllers/dietController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', getDietMeals);

export default router;
