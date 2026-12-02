import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import WeightLog from '../models/WeightLog.js';
import FitnessGoal from '../models/FitnessGoal.js';
import FeedbackRule from '../models/FeedbackRule.js';
import { seedUserDemoData } from '../seed/userDemoSeed.js';

export const getProfile = async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, profile, goals, notifications } = req.body;
    const user = await User.findById(req.user._id);

    if (name && name.trim().length >= 2) {
      user.name = name.trim();
    }

    if (profile) {
      user.profile = {
        ...user.profile.toObject(),
        ...profile,
        age: profile.age !== undefined ? Number(profile.age) : user.profile.age,
        heightCm: profile.heightCm !== undefined ? Number(profile.heightCm) : user.profile.heightCm,
        currentWeightKg:
          profile.currentWeightKg !== undefined ? Number(profile.currentWeightKg) : user.profile.currentWeightKg,
      };
    }

    if (goals) {
      const currentMacro = user.goals.macroTargets?.toObject?.() || user.goals.macroTargets || {};
      user.goals = {
        ...user.goals.toObject(),
        ...goals,
        targetWeightKg: goals.targetWeightKg !== undefined ? Number(goals.targetWeightKg) : user.goals.targetWeightKg,
        dailyCalorieBurnGoal:
          goals.dailyCalorieBurnGoal !== undefined
            ? Number(goals.dailyCalorieBurnGoal)
            : user.goals.dailyCalorieBurnGoal,
        dailyCalorieIntakeGoal:
          goals.dailyCalorieIntakeGoal !== undefined
            ? Number(goals.dailyCalorieIntakeGoal)
            : user.goals.dailyCalorieIntakeGoal,
        dailyStepsGoal: goals.dailyStepsGoal !== undefined ? Number(goals.dailyStepsGoal) : user.goals.dailyStepsGoal,
        dailyActiveMinutesGoal:
          goals.dailyActiveMinutesGoal !== undefined
            ? Number(goals.dailyActiveMinutesGoal)
            : user.goals.dailyActiveMinutesGoal,
        dailySleepGoalHours:
          goals.dailySleepGoalHours !== undefined ? Number(goals.dailySleepGoalHours) : user.goals.dailySleepGoalHours,
        dailyWaterGoalMl:
          goals.dailyWaterGoalMl !== undefined ? Number(goals.dailyWaterGoalMl) : user.goals.dailyWaterGoalMl,
        weeklyWorkoutsGoal:
          goals.weeklyWorkoutsGoal !== undefined ? Number(goals.weeklyWorkoutsGoal) : user.goals.weeklyWorkoutsGoal,
        macroTargets: {
          ...currentMacro,
          ...(goals.macroTargets || {}),
        },
      };
    }

    if (notifications) {
      user.notifications = {
        ...user.notifications.toObject(),
        ...notifications,
      };
    }

    await user.save();
    res.json({ user: user.toSafeJSON(), message: 'Profile & settings updated.' });
  } catch (err) {
    next(err);
  }
};

export const reseedSimulatedDemoData = async (req, res, next) => {
  try {
    await Promise.all([
      ActivityLog.deleteMany({ user: req.user._id, isSimulated: true }),
      WeightLog.deleteMany({ user: req.user._id, isSimulated: true }),
    ]);

    const existingActivityCount = await ActivityLog.countDocuments({ user: req.user._id });
    if (existingActivityCount === 0) {
      await seedUserDemoData(req.user);
    } else {
      // Only ensure goals & rules exist without overwriting real user entries
      const goalsCount = await FitnessGoal.countDocuments({ user: req.user._id });
      const rulesCount = await FeedbackRule.countDocuments({ user: req.user._id });
      if (goalsCount === 0 || rulesCount === 0) {
        await seedUserDemoData(req.user);
      }
    }

    res.json({ message: 'Simulated demo baseline refreshed.' });
  } catch (err) {
    next(err);
  }
};
