import { Router } from 'express';
import {
  getWorkoutPlans,
  getWorkoutPlanById,
  createCustomWorkout,
  toggleBookmarkWorkout,
  logWorkoutSession,
  getUserWorkoutSessions,
} from '../controllers/workoutController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/sessions/history', getUserWorkoutSessions);
router.get('/', getWorkoutPlans);
router.post('/', createCustomWorkout);
router.get('/:id', getWorkoutPlanById);
router.post('/:id/bookmark', toggleBookmarkWorkout);
router.post('/:id/sessions', logWorkoutSession);

export default router;
