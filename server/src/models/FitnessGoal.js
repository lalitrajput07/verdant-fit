import mongoose from 'mongoose';

const fitnessGoalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Weight', 'Strength', 'Cardio', 'Nutrition', 'Consistency'],
      default: 'Consistency',
    },
    targetValue: { type: Number, required: true, min: 1 },
    currentValue: { type: Number, default: 0, min: 0 },
    unit: { type: String, required: true, trim: true },
    deadline: { type: String, default: '' },
    completed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('FitnessGoal', fitnessGoalSchema);
