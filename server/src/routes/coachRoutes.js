import { Router } from 'express';
import {
  getCoachHub,
  bookCoachSession,
  updateBookingStatus,
  sendCoachMessage,
  createFeedbackRule,
  toggleFeedbackRule,
  deleteFeedbackRule,
  evaluateExerciseCheckin,
} from '../controllers/coachController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', getCoachHub);
router.post('/bookings', bookCoachSession);
router.patch('/bookings/:id', updateBookingStatus);
router.post('/messages', sendCoachMessage);
router.post('/rules', createFeedbackRule);
router.patch('/rules/:id/toggle', toggleFeedbackRule);
router.delete('/rules/:id', deleteFeedbackRule);
router.post('/evaluate', evaluateExerciseCheckin);

export default router;
