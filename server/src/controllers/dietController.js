import DietMeal from '../models/DietMeal.js';

export const getDietMeals = async (req, res, next) => {
  try {
    const { dietType, mealSlot, goalTag, search } = req.query;
    const query = {};

    if (dietType && dietType !== 'All') query.dietType = dietType;
    if (mealSlot && mealSlot !== 'All') query.mealSlot = mealSlot;
    if (goalTag && goalTag !== 'All') query.goalTag = goalTag;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ name: regex }, { description: regex }, { ingredients: regex }];
    }

    const meals = await DietMeal.find(query).sort({ mealSlot: 1, dietType: 1, name: 1 });
    res.json({ meals });
  } catch (err) {
    next(err);
  }
};
