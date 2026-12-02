import { Router } from 'express';
import { getProfile, updateProfile, reseedSimulatedDemoData } from '../controllers/profileController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', getProfile);
router.put('/', updateProfile);
router.post('/reseed-demo', reseedSimulatedDemoData);

export default router;
