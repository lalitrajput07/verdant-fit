import NutritionLog from '../models/NutritionLog.js';
import { formatDateYMD } from '../utils/helpers.js';

const buildTotals = (log) => {
  const entries = log?.entries || [];
  return entries.reduce(
    (acc, item) => ({
      calories: acc.calories + (item.calories || 0),
      proteinG: acc.proteinG + (item.proteinG || 0),
      carbsG: acc.carbsG + (item.carbsG || 0),
      fatsG: acc.fatsG + (item.fatsG || 0),
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatsG: 0 }
  );
};

export const getNutritionByDate = async (req, res, next) => {
  try {
    const date = req.query.date || formatDateYMD();
    let log = await NutritionLog.findOne({ user: req.user._id, date });
    if (!log) {
      log = { user: req.user._id, date, waterMl: 0, entries: [] };
    }

    res.json({
      date,
      log,
      totals: buildTotals(log),
      targets: {
        calories: req.user.goals?.dailyCalorieIntakeGoal || 2100,
        waterMl: req.user.goals?.dailyWaterGoalMl || 2500,
        proteinG: req.user.goals?.macroTargets?.proteinG || 130,
        carbsG: req.user.goals?.macroTargets?.carbsG || 220,
        fatsG: req.user.goals?.macroTargets?.fatsG || 65,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const addFoodEntry = async (req, res, next) => {
  try {
    const date = req.body.date || formatDateYMD();
    const { name, mealType, dietType, serving, calories, proteinG, carbsG, fatsG } = req.body;

    if (!name || !mealType || calories === undefined) {
      return res.status(400).json({ message: 'Food name, meal type, and calories are required.' });
    }

    const entry = {
      name: name.trim(),
      mealType,
      dietType: dietType || 'Neutral',
      serving: serving || '1 serving',
      calories: Math.max(0, Number(calories)),
      proteinG: Math.max(0, Number(proteinG) || 0),
      carbsG: Math.max(0, Number(carbsG) || 0),
      fatsG: Math.max(0, Number(fatsG) || 0),
      loggedAt: new Date(),
    };

    const log = await NutritionLog.findOneAndUpdate(
      { user: req.user._id, date },
      { $push: { entries: entry }, $setOnInsert: { user: req.user._id, date, waterMl: 0 } },
      { upsert: true, new: true, runValidators: true }
    );

    res.status(201).json({ log, totals: buildTotals(log) });
  } catch (err) {
    next(err);
  }
};

export const updateFoodEntry = async (req, res, next) => {
  try {
    const { entryId } = req.params;
    const date = req.body.date || formatDateYMD();

    const log = await NutritionLog.findOne({ user: req.user._id, date });
    if (!log) return res.status(404).json({ message: 'Nutrition log not found for date.' });

    const entry = log.entries.id(entryId);
    if (!entry) return res.status(404).json({ message: 'Food item not found.' });

    if (req.body.name !== undefined) entry.name = req.body.name.trim();
    if (req.body.mealType !== undefined) entry.mealType = req.body.mealType;
    if (req.body.serving !== undefined) entry.serving = req.body.serving;
    if (req.body.calories !== undefined) entry.calories = Math.max(0, Number(req.body.calories));
    if (req.body.proteinG !== undefined) entry.proteinG = Math.max(0, Number(req.body.proteinG));
    if (req.body.carbsG !== undefined) entry.carbsG = Math.max(0, Number(req.body.carbsG));
    if (req.body.fatsG !== undefined) entry.fatsG = Math.max(0, Number(req.body.fatsG));

    await log.save();
    res.json({ log, totals: buildTotals(log) });
  } catch (err) {
    next(err);
  }
};

export const deleteFoodEntry = async (req, res, next) => {
  try {
    const { entryId } = req.params;
    const date = req.query.date || formatDateYMD();

    const log = await NutritionLog.findOne({ user: req.user._id, date });
    if (!log) return res.status(404).json({ message: 'Nutrition log not found.' });

    const entry = log.entries.id(entryId);
    if (!entry) return res.status(404).json({ message: 'Food item not found.' });

    entry.deleteOne();
    await log.save();

    res.json({ log, totals: buildTotals(log) });
  } catch (err) {
    next(err);
  }
};

export const updateWaterIntake = async (req, res, next) => {
  try {
    const date = req.body.date || formatDateYMD();
    const { deltaMl, waterMl } = req.body;

    let log = await NutritionLog.findOne({ user: req.user._id, date });
    if (!log) {
      log = await NutritionLog.create({ user: req.user._id, date, waterMl: 0, entries: [] });
    }

    if (waterMl !== undefined) {
      log.waterMl = Math.max(0, Number(waterMl));
    } else if (deltaMl !== undefined) {
      log.waterMl = Math.max(0, (log.waterMl || 0) + Number(deltaMl));
    }

    await log.save();
    res.json({ log, totals: buildTotals(log) });
  } catch (err) {
    next(err);
  }
};
