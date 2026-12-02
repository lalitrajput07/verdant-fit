import mongoose from 'mongoose';

const workoutSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workoutPlan: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkoutPlan', required: true, index: true },
    workoutTitle: { type: String, required: true },
    date: { type: String, required: true },
    completedAt: { type: Date, default: Date.now },
    durationMinutes: { type: Number, required: true, min: 1 },
    caloriesBurned: { type: Number, required: true, min: 1 },
    rpe: { type: Number, min: 1, max: 10, default: 7 },
    notes: { type: String, default: '' },
    completedSets: [
      {
        exerciseName: String,
        setsCompleted: Number,
        repsCompleted: String,
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model('WorkoutSession', workoutSessionSchema);
