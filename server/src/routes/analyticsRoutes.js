import { Router } from 'express';
import { getAnalytics, logAnalyticsDay } from '../controllers/analyticsController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', getAnalytics);
router.put('/day', logAnalyticsDay);

export default router;
