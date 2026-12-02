import mongoose from 'mongoose';

const coachMessageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    coach: { type: mongoose.Schema.Types.ObjectId, ref: 'Coach', required: true, index: true },
    sender: { type: String, enum: ['user', 'coach'], required: true },
    text: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('CoachMessage', coachMessageSchema);
