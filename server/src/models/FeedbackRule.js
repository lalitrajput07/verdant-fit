import mongoose from 'mongoose';

const feedbackRuleSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    metric: {
      type: String,
      enum: ['rpe', 'heartRate', 'sleepHours', 'proteinRatio', 'steps', 'streak'],
      required: true,
    },
    condition: {
      type: String,
      enum: ['gt', 'lt', 'gte', 'lte'],
      required: true,
    },
    threshold: { type: Number, required: true },
    severity: {
      type: String,
      enum: ['positive', 'advisory', 'warning'],
      default: 'advisory',
    },
    guidance: { type: String, required: true, trim: true },
    enabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('FeedbackRule', feedbackRuleSchema);
