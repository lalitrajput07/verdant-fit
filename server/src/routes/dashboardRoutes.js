import { Router } from 'express';
import { getDashboardSummary, upsertTodayActivity } from '../controllers/dashboardController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', getDashboardSummary);
router.put('/activity', upsertTodayActivity);

export default router;
