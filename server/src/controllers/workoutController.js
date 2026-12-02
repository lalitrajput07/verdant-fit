import WorkoutPlan from '../models/WorkoutPlan.js';
import WorkoutSession from '../models/WorkoutSession.js';
import ActivityLog from '../models/ActivityLog.js';
import { formatDateYMD } from '../utils/helpers.js';

export const getWorkoutPlans = async (req, res, next) => {
  try {
    const { difficulty, category, search, bookmarked } = req.query;
    const query = {
      $or: [{ createdBy: null }, { createdBy: req.user._id }],
    };

    if (difficulty && difficulty !== 'All') query.difficulty = difficulty;
    if (category && category !== 'All') query.category = category;
    if (bookmarked === 'true') query.bookmarkedBy = req.user._id;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$and = [
        {
          $or: [
            { title: regex },
            { description: regex },
            { targetMuscles: regex },
            { 'exercises.name': regex },
          ],
        },
      ];
    }

    const plans = await WorkoutPlan.find(query).sort({ createdAt: 1 });
    res.json({ plans });
  } catch (err) {
    next(err);
  }
};

export const getWorkoutPlanById = async (req, res, next) => {
  try {
    const plan = await WorkoutPlan.findById(req.params.id);
    if (!plan) {
      return res.status(404).json({ message: 'Workout plan not found.' });
    }

    const history = await WorkoutSession.find({
      user: req.user._id,
      workoutPlan: plan._id,
    })
      .sort({ completedAt: -1 })
      .limit(15);

    res.json({ plan, history });
  } catch (err) {
    next(err);
  }
};

export const createCustomWorkout = async (req, res, next) => {
  try {
    const { title, description, difficulty, category, durationMinutes, estimatedCalories, targetMuscles, exercises } =
      req.body;

    if (!title || !description || !difficulty || !category) {
      return res.status(400).json({ message: 'Title, description, difficulty, and category are required.' });
    }

    const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
    const plan = await WorkoutPlan.create({
      title: title.trim(),
      slug,
      description: description.trim(),
      difficulty,
      category,
      durationMinutes: Number(durationMinutes) || 30,
      estimatedCalories: Number(estimatedCalories) || 250,
      equipment: ['Bodyweight / Dumbbells'],
      targetMuscles: Array.isArray(targetMuscles) && targetMuscles.length ? targetMuscles : ['Full Body'],
      coverImage: '/images/exercises/squat-strength.svg',
      exercises:
        Array.isArray(exercises) && exercises.length
          ? exercises
          : [
              {
                name: 'Controlled Bodyweight Circuit',
                muscleGroup: 'Full Body',
                sets: 3,
                reps: '12 reps',
                restSeconds: 45,
                durationSeconds: 45,
                image: '/images/exercises/squat-strength.svg',
                instructions: ['Move deliberately with steady breathing and full range of motion.'],
              },
            ],
      createdBy: req.user._id,
    });

    res.status(201).json({ plan });
  } catch (err) {
    next(err);
  }
};

export const toggleBookmarkWorkout = async (req, res, next) => {
  try {
    const plan = await WorkoutPlan.findById(req.params.id);
    if (!plan) return res.status(404).json({ message: 'Workout plan not found.' });

    const idx = plan.bookmarkedBy.findIndex((id) => id.toString() === req.user._id.toString());
    if (idx >= 0) {
      plan.bookmarkedBy.splice(idx, 1);
    } else {
      plan.bookmarkedBy.push(req.user._id);
    }
    await plan.save();

    res.json({ bookmarked: idx < 0, plan });
  } catch (err) {
    next(err);
  }
};

export const logWorkoutSession = async (req, res, next) => {
  try {
    const plan = await WorkoutPlan.findById(req.params.id);
    if (!plan) return res.status(404).json({ message: 'Workout plan not found.' });

    const { durationMinutes, caloriesBurned, rpe, notes, completedSets, date } = req.body;
    const sessionDate = date || formatDateYMD();
    const dur = Number(durationMinutes) || plan.durationMinutes;
    const cals = Number(caloriesBurned) || plan.estimatedCalories;

    const session = await WorkoutSession.create({
      user: req.user._id,
      workoutPlan: plan._id,
      workoutTitle: plan.title,
      date: sessionDate,
      completedAt: new Date(),
      durationMinutes: dur,
      caloriesBurned: cals,
      rpe: Number(rpe) || 7,
      notes: notes || '',
      completedSets: Array.isArray(completedSets) ? completedSets : [],
    });

    // Sync into ActivityLog for today/date so dashboard, analytics & streak update automatically
    const existingDay = await ActivityLog.findOne({ user: req.user._id, date: sessionDate });
    if (existingDay) {
      existingDay.caloriesBurned = (existingDay.isSimulated ? 0 : existingDay.caloriesBurned) + cals;
      existingDay.activeMinutes = (existingDay.isSimulated ? 0 : existingDay.activeMinutes) + dur;
      existingDay.workoutCompleted = true;
      existingDay.isSimulated = false;
      existingDay.sourceLabel = 'Workout Session Sync';
      await existingDay.save();
    } else {
      await ActivityLog.create({
        user: req.user._id,
        date: sessionDate,
        caloriesBurned: cals,
        steps: 3500,
        activeMinutes: dur,
        distanceKm: Number((dur * 0.08).toFixed(2)),
        heartRateAvg: 124,
        heartRateResting: 60,
        heartRatePeak: 158,
        sleepHours: 7.5,
        sleepQuality: 'Good',
        workoutCompleted: true,
        isSimulated: false,
        sourceLabel: 'Workout Session Sync',
      });
    }

    res.status(201).json({ session });
  } catch (err) {
    next(err);
  }
};

export const getUserWorkoutSessions = async (req, res, next) => {
  try {
    const sessions = await WorkoutSession.find({ user: req.user._id })
      .sort({ completedAt: -1 })
      .limit(30);
    res.json({ sessions });
  } catch (err) {
    next(err);
  }
};
