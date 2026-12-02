import mongoose from 'mongoose';

const dietMealSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    dietType: {
      type: String,
      enum: ['Vegetarian', 'Non-Vegetarian'],
      required: true,
    },
    mealSlot: {
      type: String,
      enum: ['Breakfast', 'Lunch', 'Evening Snack', 'Dinner'],
      required: true,
    },
    goalTag: {
      type: String,
      enum: ['Fat Loss', 'Muscle Gain', 'Balanced'],
      default: 'Balanced',
    },
    region: { type: String, default: 'Pan-Indian' },
    servingSize: { type: String, required: true },
    prepTimeMinutes: { type: Number, default: 20 },
    calories: { type: Number, required: true, min: 0 },
    proteinG: { type: Number, required: true, min: 0 },
    carbsG: { type: Number, required: true, min: 0 },
    fatsG: { type: Number, required: true, min: 0 },
    fiberG: { type: Number, default: 5, min: 0 },
    ingredients: [{ type: String }],
    description: { type: String, required: true },
    preparationNote: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('DietMeal', dietMealSchema);
