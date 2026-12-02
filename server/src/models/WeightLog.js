import mongoose from 'mongoose';

const weightLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'] },
    weightKg: { type: Number, required: true, min: 30, max: 280 },
    bmi: { type: Number, required: true, min: 10, max: 70 },
    bodyFatPct: { type: Number, min: 3, max: 60 },
    notes: { type: String, default: '', trim: true },
    isSimulated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

weightLogSchema.index({ user: 1, date: 1 });

export default mongoose.model('WeightLog', weightLogSchema);
