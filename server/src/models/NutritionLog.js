import mongoose from 'mongoose';

const foodEntrySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    mealType: {
      type: String,
      enum: ['Breakfast', 'Lunch', 'Snack', 'Dinner'],
      required: true,
    },
    dietType: {
      type: String,
      enum: ['Vegetarian', 'Non-Vegetarian', 'Neutral'],
      default: 'Neutral',
    },
    serving: { type: String, default: '1 serving' },
    calories: { type: Number, required: true, min: 0 },
    proteinG: { type: Number, default: 0, min: 0 },
    carbsG: { type: Number, default: 0, min: 0 },
    fatsG: { type: Number, default: 0, min: 0 },
    loggedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const nutritionLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'] },
    waterMl: { type: Number, default: 0, min: 0 },
    entries: [foodEntrySchema],
  },
  { timestamps: true }
);

nutritionLogSchema.index({ user: 1, date: 1 }, { unique: true });

export default mongoose.model('NutritionLog', nutritionLogSchema);
