import mongoose from 'mongoose';

const exerciseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    muscleGroup: { type: String, required: true },
    sets: { type: Number, required: true, min: 1 },
    reps: { type: String, required: true },
    restSeconds: { type: Number, default: 45, min: 5 },
    durationSeconds: { type: Number, default: 45, min: 10 },
    instructions: [{ type: String }],
    image: { type: String, required: true },
  },
  { _id: true }
);

const workoutPlanSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      required: true,
    },
    category: {
      type: String,
      enum: ['Strength', 'Cardio', 'HIIT', 'Yoga & Mobility', 'Core'],
      required: true,
    },
    durationMinutes: { type: Number, required: true, min: 5 },
    estimatedCalories: { type: Number, required: true, min: 20 },
    equipment: [{ type: String }],
    targetMuscles: [{ type: String }],
    coverImage: { type: String, required: true },
    exercises: [exerciseSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    bookmarkedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

export default mongoose.model('WorkoutPlan', workoutPlanSchema);
