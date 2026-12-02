import ActivityLog from '../models/ActivityLog.js';
import NutritionLog from '../models/NutritionLog.js';
import WorkoutSession from '../models/WorkoutSession.js';
import WeightLog from '../models/WeightLog.js';
import { formatDateYMD, shiftDateYMD } from '../utils/helpers.js';
import { calculateStreak } from '../utils/streakCalculator.js';

export const getDashboardSummary = async (req, res, next) => {
  try {
    const todayStr = formatDateYMD();
    const weekAgoStr = shiftDateYMD(-6);

    const [allActivityLogs, todayNutrition, recentSessions, latestWeight] = await Promise.all([
      ActivityLog.find({ user: req.user._id }).sort({ date: 1 }),
      NutritionLog.findOne({ user: req.user._id, date: todayStr }),
      WorkoutSession.find({ user: req.user._id }).sort({ completedAt: -1 }).limit(5),
      WeightLog.findOne({ user: req.user._id }).sort({ date: -1 }),
    ]);

    const todayActivity = allActivityLogs.find((l) => l.date === todayStr) || {
      date: todayStr,
      caloriesBurned: 0,
      steps: 0,
      activeMinutes: 0,
      distanceKm: 0,
      heartRateAvg: 68,
      heartRateResting: 60,
      heartRatePeak: 120,
      sleepHours: 0,
      sleepQuality: 'Good',
      workoutCompleted: false,
      isSimulated: false,
      sourceLabel: 'No data logged today',
    };

    const weeklyActivity = allActivityLogs.filter((l) => l.date >= weekAgoStr && l.date <= todayStr);

    const streak = calculateStreak(allActivityLogs);

    const nutritionTotals = (todayNutrition?.entries || []).reduce(
      (acc, item) => ({
        calories: acc.calories + (item.calories || 0),
        proteinG: acc.proteinG + (item.proteinG || 0),
        carbsG: acc.carbsG + (item.carbsG || 0),
        fatsG: acc.fatsG + (item.fatsG || 0),
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatsG: 0 }
    );

    res.json({
      todayDate: todayStr,
      today: {
        ...todayActivity.toObject?.() || todayActivity,
        waterMl: todayNutrition?.waterMl || 0,
        caloriesConsumed: nutritionTotals.calories,
        proteinG: nutritionTotals.proteinG,
      },
      goals: req.user.goals,
      streak,
      weeklyActivity,
      recentSessions,
      latestWeight,
    });
  } catch (err) {
    next(err);
  }
};

export const upsertTodayActivity = async (req, res, next) => {
  try {
    const date = req.body.date || formatDateYMD();
    const {
      caloriesBurned,
      steps,
      activeMinutes,
      distanceKm,
      heartRateAvg,
      heartRateResting,
      heartRatePeak,
      sleepHours,
      sleepQuality,
      workoutCompleted,
    } = req.body;

    const existing = await ActivityLog.findOne({ user: req.user._id, date });

    const payload = {
      user: req.user._id,
      date,
      caloriesBurned: caloriesBurned !== undefined ? Number(caloriesBurned) : existing?.caloriesBurned ?? 0,
      steps: steps !== undefined ? Number(steps) : existing?.steps ?? 0,
      activeMinutes: activeMinutes !== undefined ? Number(activeMinutes) : existing?.activeMinutes ?? 0,
      distanceKm:
        distanceKm !== undefined
          ? Number(distanceKm)
          : steps !== undefined
          ? Number((Number(steps) * 0.00075).toFixed(2))
          : existing?.distanceKm ?? 0,
      heartRateAvg: heartRateAvg !== undefined ? Number(heartRateAvg) : existing?.heartRateAvg ?? 68,
      heartRateResting: heartRateResting !== undefined ? Number(heartRateResting) : existing?.heartRateResting ?? 60,
      heartRatePeak: heartRatePeak !== undefined ? Number(heartRatePeak) : existing?.heartRatePeak ?? 138,
      sleepHours: sleepHours !== undefined ? Number(sleepHours) : existing?.sleepHours ?? 7.5,
      sleepQuality: sleepQuality || existing?.sleepQuality || 'Good',
      workoutCompleted:
        workoutCompleted !== undefined ? Boolean(workoutCompleted) : existing?.workoutCompleted ?? false,
      isSimulated: false,
      sourceLabel: 'User Logged',
    };

    const updated = await ActivityLog.findOneAndUpdate(
      { user: req.user._id, date },
      { $set: payload },
      { upsert: true, new: true, runValidators: true }
    );

    res.json({ activity: updated });
  } catch (err) {
    next(err);
  }
};
