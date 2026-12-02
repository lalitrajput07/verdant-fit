import ActivityLog from '../models/ActivityLog.js';
import { formatDateYMD, shiftDateYMD } from '../utils/helpers.js';

export const getAnalytics = async (req, res, next) => {
  try {
    const days = Math.min(Math.max(Number(req.query.days) || 14, 7), 60);
    const startDate = shiftDateYMD(-(days - 1));
    const endDate = formatDateYMD();

    const logs = await ActivityLog.find({
      user: req.user._id,
      date: { $gte: startDate, $lte: endDate },
    }).sort({ date: 1 });

    const total = logs.reduce(
      (acc, l) => ({
        caloriesBurned: acc.caloriesBurned + (l.caloriesBurned || 0),
        steps: acc.steps + (l.steps || 0),
        activeMinutes: acc.activeMinutes + (l.activeMinutes || 0),
        distanceKm: acc.distanceKm + (l.distanceKm || 0),
        heartRateAvgSum: acc.heartRateAvgSum + (l.heartRateAvg || 0),
        sleepHoursSum: acc.sleepHoursSum + (l.sleepHours || 0),
        simulatedCount: acc.simulatedCount + (l.isSimulated ? 1 : 0),
        userLoggedCount: acc.userLoggedCount + (l.isSimulated ? 0 : 1),
      }),
      {
        caloriesBurned: 0,
        steps: 0,
        activeMinutes: 0,
        distanceKm: 0,
        heartRateAvgSum: 0,
        sleepHoursSum: 0,
        simulatedCount: 0,
        userLoggedCount: 0,
      }
    );

    const count = logs.length || 1;

    res.json({
      days,
      range: { startDate, endDate },
      logs,
      summary: {
        totalCaloriesBurned: total.caloriesBurned,
        avgCaloriesBurned: Math.round(total.caloriesBurned / count),
        totalSteps: total.steps,
        avgSteps: Math.round(total.steps / count),
        totalActiveMinutes: total.activeMinutes,
        avgActiveMinutes: Math.round(total.activeMinutes / count),
        totalDistanceKm: Number(total.distanceKm.toFixed(1)),
        avgHeartRate: Math.round(total.heartRateAvgSum / count),
        avgSleepHours: Number((total.sleepHoursSum / count).toFixed(1)),
        simulatedCount: total.simulatedCount,
        userLoggedCount: total.userLoggedCount,
      },
      goals: req.user.goals,
    });
  } catch (err) {
    next(err);
  }
};

export const logAnalyticsDay = async (req, res, next) => {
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

    const stepsNum = Number(steps) || 0;
    const activeNum = Number(activeMinutes) || 0;

    const updated = await ActivityLog.findOneAndUpdate(
      { user: req.user._id, date },
      {
        $set: {
          user: req.user._id,
          date,
          caloriesBurned: Number(caloriesBurned) || Math.round(stepsNum * 0.04 + activeNum * 5),
          steps: stepsNum,
          activeMinutes: activeNum,
          distanceKm: distanceKm !== undefined ? Number(distanceKm) : Number((stepsNum * 0.00075).toFixed(2)),
          heartRateAvg: Number(heartRateAvg) || 70,
          heartRateResting: Number(heartRateResting) || 60,
          heartRatePeak: Number(heartRatePeak) || 140,
          sleepHours: Number(sleepHours) || 7.5,
          sleepQuality: sleepQuality || 'Good',
          workoutCompleted: Boolean(workoutCompleted),
          isSimulated: false,
          sourceLabel: 'User Logged',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    res.json({ activity: updated });
  } catch (err) {
    next(err);
  }
};
