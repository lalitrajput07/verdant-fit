import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'] },
    caloriesBurned: { type: Number, default: 0, min: 0 },
    steps: { type: Number, default: 0, min: 0 },
    activeMinutes: { type: Number, default: 0, min: 0 },
    distanceKm: { type: Number, default: 0, min: 0 },
    heartRateAvg: { type: Number, default: 68, min: 35, max: 220 },
    heartRateResting: { type: Number, default: 60, min: 35, max: 140 },
    heartRatePeak: { type: Number, default: 138, min: 50, max: 220 },
    sleepHours: { type: Number, default: 7.4, min: 0, max: 24 },
    sleepQuality: {
      type: String,
      enum: ['Poor', 'Fair', 'Good', 'Optimal'],
      default: 'Good',
    },
    workoutCompleted: { type: Boolean, default: false },
    isSimulated: { type: Boolean, default: false },
    sourceLabel: { type: String, default: 'User Logged' },
  },
  { timestamps: true }
);

activityLogSchema.index({ user: 1, date: 1 }, { unique: true });

export default mongoose.model('ActivityLog', activityLogSchema);
