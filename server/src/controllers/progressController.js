import WeightLog from '../models/WeightLog.js';
import FitnessGoal from '../models/FitnessGoal.js';
import WorkoutSession from '../models/WorkoutSession.js';
import ActivityLog from '../models/ActivityLog.js';
import User from '../models/User.js';
import { computeBMI, formatDateYMD } from '../utils/helpers.js';

export const getProgressOverview = async (req, res, next) => {
  try {
    const [weightLogs, goals, sessions, activityLogs] = await Promise.all([
      WeightLog.find({ user: req.user._id }).sort({ date: 1 }),
      FitnessGoal.find({ user: req.user._id }).sort({ createdAt: 1 }),
      WorkoutSession.find({ user: req.user._id }).sort({ completedAt: -1 }),
      ActivityLog.find({ user: req.user._id }).sort({ date: 1 }),
    ]);

    const heightCm = req.user.profile?.heightCm || 172;
    const latestWeightKg =
      weightLogs.length > 0
        ? weightLogs[weightLogs.length - 1].weightKg
        : req.user.profile?.currentWeightKg || 72;

    const currentBmi = computeBMI(latestWeightKg, heightCm);

    res.json({
      weightLogs,
      goals,
      sessions,
      activityLogs,
      metrics: {
        latestWeightKg,
        startWeightKg: weightLogs[0]?.weightKg || latestWeightKg,
        targetWeightKg: req.user.goals?.targetWeightKg || 68,
        heightCm,
        currentBmi,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const addWeightLog = async (req, res, next) => {
  try {
    const { weightKg, date, bodyFatPct, notes } = req.body;
    const w = Number(weightKg);
    if (!w || w < 30 || w > 280) {
      return res.status(400).json({ message: 'Please enter a valid weight between 30 and 280 kg.' });
    }

    const heightCm = req.user.profile?.heightCm || 172;
    const bmi = computeBMI(w, heightCm);

    const log = await WeightLog.create({
      user: req.user._id,
      date: date || formatDateYMD(),
      weightKg: Number(w.toFixed(1)),
      bmi,
      bodyFatPct: bodyFatPct ? Number(bodyFatPct) : undefined,
      notes: notes || '',
      isSimulated: false,
    });

    await User.findByIdAndUpdate(req.user._id, {
      $set: { 'profile.currentWeightKg': Number(w.toFixed(1)) },
    });

    res.status(201).json({ weightLog: log });
  } catch (err) {
    next(err);
  }
};

export const deleteWeightLog = async (req, res, next) => {
  try {
    const deleted = await WeightLog.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deleted) return res.status(404).json({ message: 'Weight log not found.' });
    res.json({ message: 'Weight entry removed.' });
  } catch (err) {
    next(err);
  }
};

export const createGoal = async (req, res, next) => {
  try {
    const { title, category, targetValue, currentValue, unit, deadline } = req.body;
    if (!title || !targetValue || !unit) {
      return res.status(400).json({ message: 'Title, target value, and unit are required.' });
    }

    const target = Number(targetValue);
    const current = Number(currentValue) || 0;
    const goal = await FitnessGoal.create({
      user: req.user._id,
      title: title.trim(),
      category: category || 'Consistency',
      targetValue: target,
      currentValue: current,
      unit: unit.trim(),
      deadline: deadline || '',
      completed: current >= target,
    });

    res.status(201).json({ goal });
  } catch (err) {
    next(err);
  }
};

export const updateGoal = async (req, res, next) => {
  try {
    const goal = await FitnessGoal.findOne({ _id: req.params.id, user: req.user._id });
    if (!goal) return res.status(404).json({ message: 'Goal not found.' });

    if (req.body.title !== undefined) goal.title = req.body.title.trim();
    if (req.body.currentValue !== undefined) goal.currentValue = Math.max(0, Number(req.body.currentValue));
    if (req.body.targetValue !== undefined) goal.targetValue = Math.max(1, Number(req.body.targetValue));
    if (req.body.completed !== undefined) {
      goal.completed = Boolean(req.body.completed);
    } else {
      goal.completed = goal.currentValue >= goal.targetValue;
    }

    await goal.save();
    res.json({ goal });
  } catch (err) {
    next(err);
  }
};

export const deleteGoal = async (req, res, next) => {
  try {
    const deleted = await FitnessGoal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deleted) return res.status(404).json({ message: 'Goal not found.' });
    res.json({ message: 'Goal deleted.' });
  } catch (err) {
    next(err);
  }
};
