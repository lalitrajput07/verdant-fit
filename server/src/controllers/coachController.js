import Coach from '../models/Coach.js';
import CoachBooking from '../models/CoachBooking.js';
import CoachMessage from '../models/CoachMessage.js';
import FeedbackRule from '../models/FeedbackRule.js';
import ActivityLog from '../models/ActivityLog.js';
import WorkoutSession from '../models/WorkoutSession.js';
import NutritionLog from '../models/NutritionLog.js';
import { formatDateYMD } from '../utils/helpers.js';
import { calculateStreak } from '../utils/streakCalculator.js';

const compareMetric = (value, condition, threshold) => {
  switch (condition) {
    case 'gt':
      return value > threshold;
    case 'lt':
      return value < threshold;
    case 'gte':
      return value >= threshold;
    case 'lte':
      return value <= threshold;
    default:
      return false;
  }
};

const evaluateRulesAgainstSnapshot = (rules, snapshot) => {
  return rules.map((rule) => {
    const actualValue = snapshot[rule.metric] ?? 0;
    const triggered = rule.enabled && compareMetric(actualValue, rule.condition, rule.threshold);
    return {
      rule,
      actualValue,
      triggered,
    };
  });
};

export const getCoachHub = async (req, res, next) => {
  try {
    const todayStr = formatDateYMD();
    const [coaches, bookings, messages, rules, activityLogs, latestSession, todayNutrition] = await Promise.all([
      Coach.find().sort({ rating: -1, experienceYears: -1 }),
      CoachBooking.find({ user: req.user._id }).populate('coach').sort({ date: 1, createdAt: -1 }),
      CoachMessage.find({ user: req.user._id }).sort({ createdAt: 1 }),
      FeedbackRule.find({ user: req.user._id }).sort({ createdAt: 1 }),
      ActivityLog.find({ user: req.user._id }).sort({ date: -1 }),
      WorkoutSession.findOne({ user: req.user._id }).sort({ completedAt: -1 }),
      NutritionLog.findOne({ user: req.user._id, date: todayStr }),
    ]);

    const todayActivity = activityLogs.find((l) => l.date === todayStr) || activityLogs[0];
    const streak = calculateStreak(activityLogs);
    const proteinConsumed = (todayNutrition?.entries || []).reduce((s, e) => s + (e.proteinG || 0), 0);
    const proteinTarget = req.user.goals?.macroTargets?.proteinG || 130;
    const proteinRatio = Math.round((proteinConsumed / proteinTarget) * 100);

    const snapshot = {
      rpe: latestSession?.rpe ?? 7,
      heartRate: todayActivity?.heartRatePeak ?? 142,
      sleepHours: todayActivity?.sleepHours ?? 7.4,
      proteinRatio,
      steps: todayActivity?.steps ?? 0,
      streak: streak.currentStreak,
    };

    const evaluatedRules = evaluateRulesAgainstSnapshot(rules, snapshot);

    res.json({
      coaches,
      bookings,
      messages,
      rules,
      snapshot,
      evaluatedRules,
    });
  } catch (err) {
    next(err);
  }
};

export const bookCoachSession = async (req, res, next) => {
  try {
    const { coachId, date, timeSlot, focusArea, notes } = req.body;
    if (!coachId || !date || !timeSlot || !focusArea) {
      return res.status(400).json({ message: 'Coach, date, time slot, and focus area are required.' });
    }

    const coach = await Coach.findById(coachId);
    if (!coach) return res.status(404).json({ message: 'Coach not found.' });

    const booking = await CoachBooking.create({
      user: req.user._id,
      coach: coach._id,
      date,
      timeSlot,
      focusArea: focusArea.trim(),
      notes: notes || '',
      status: 'Scheduled',
    });

    const populated = await booking.populate('coach');
    res.status(201).json({ booking: populated });
  } catch (err) {
    next(err);
  }
};

export const updateBookingStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Scheduled', 'Completed', 'Cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Invalid booking status.' });
    }

    const booking = await CoachBooking.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: { status } },
      { new: true }
    ).populate('coach');

    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    res.json({ booking });
  } catch (err) {
    next(err);
  }
};

const buildCoachAutoReply = (coach, userText, user) => {
  const lower = userText.toLowerCase();
  const firstName = user.name.split(' ')[0];

  if (lower.includes('pain') || lower.includes('sore') || lower.includes('knee') || lower.includes('back')) {
    return `[Automated Coach Check-in] Thanks for flagging that, ${firstName}. Reduce load by 20% on movements bothering that joint, prioritize a 10-minute mobility warmup, and let's review your form on our next video check-in.`;
  }
  if (lower.includes('diet') || lower.includes('protein') || lower.includes('meal') || lower.includes('veg')) {
    return `[Automated Coach Check-in] For ${user.goals?.primaryGoal || 'your goal'}, aim for ${user.goals?.macroTargets?.proteinG || 130}g protein daily—pairing paneer/soya/dal-chana or lean chicken/eggs across 4 meals keeps recovery high.`;
  }
  if (lower.includes('book') || lower.includes('session') || lower.includes('time')) {
    return `[Automated Coach Check-in] I have open slots at ${coach.availabilitySlots.join(', ')}. Use the session booking panel to lock in a time and I'll prepare a custom progression block!`;
  }
  return `[Automated Coach Check-in] Great update, ${firstName}! Stay consistent with your ${user.goals?.dailyStepsGoal || 9000}-step target and hydrate steadily today. Keep logging your RPE after sessions so our feedback rules stay calibrated.`;
};

export const sendCoachMessage = async (req, res, next) => {
  try {
    const { coachId, text } = req.body;
    if (!coachId || !text || !text.trim()) {
      return res.status(400).json({ message: 'Coach and message text are required.' });
    }

    const coach = await Coach.findById(coachId);
    if (!coach) return res.status(404).json({ message: 'Coach not found.' });

    const userMsg = await CoachMessage.create({
      user: req.user._id,
      coach: coach._id,
      sender: 'user',
      text: text.trim(),
    });

    const coachMsg = await CoachMessage.create({
      user: req.user._id,
      coach: coach._id,
      sender: 'coach',
      text: buildCoachAutoReply(coach, text.trim(), req.user),
    });

    res.status(201).json({ userMessage: userMsg, coachReply: coachMsg });
  } catch (err) {
    next(err);
  }
};

export const createFeedbackRule = async (req, res, next) => {
  try {
    const { name, metric, condition, threshold, severity, guidance } = req.body;
    if (!name || !metric || !condition || threshold === undefined || !guidance) {
      return res.status(400).json({ message: 'All feedback rule fields are required.' });
    }

    const rule = await FeedbackRule.create({
      user: req.user._id,
      name: name.trim(),
      metric,
      condition,
      threshold: Number(threshold),
      severity: severity || 'advisory',
      guidance: guidance.trim(),
      enabled: true,
    });

    res.status(201).json({ rule });
  } catch (err) {
    next(err);
  }
};

export const toggleFeedbackRule = async (req, res, next) => {
  try {
    const rule = await FeedbackRule.findOne({ _id: req.params.id, user: req.user._id });
    if (!rule) return res.status(404).json({ message: 'Feedback rule not found.' });

    rule.enabled = !rule.enabled;
    await rule.save();
    res.json({ rule });
  } catch (err) {
    next(err);
  }
};

export const deleteFeedbackRule = async (req, res, next) => {
  try {
    const deleted = await FeedbackRule.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deleted) return res.status(404).json({ message: 'Feedback rule not found.' });
    res.json({ message: 'Rule removed.' });
  } catch (err) {
    next(err);
  }
};

export const evaluateExerciseCheckin = async (req, res, next) => {
  try {
    const { rpe, heartRate, sleepHours, proteinRatio, steps, streak } = req.body;
    const rules = await FeedbackRule.find({ user: req.user._id });

    const testSnapshot = {
      rpe: Number(rpe) || 7,
      heartRate: Number(heartRate) || 140,
      sleepHours: Number(sleepHours) || 7.5,
      proteinRatio: Number(proteinRatio) || 90,
      steps: Number(steps) || 8500,
      streak: Number(streak) || 3,
    };

    const results = evaluateRulesAgainstSnapshot(rules, testSnapshot);
    res.json({ snapshot: testSnapshot, results });
  } catch (err) {
    next(err);
  }
};
