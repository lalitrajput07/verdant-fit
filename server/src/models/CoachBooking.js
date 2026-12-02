import mongoose from 'mongoose';

const coachBookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    coach: { type: mongoose.Schema.Types.ObjectId, ref: 'Coach', required: true },
    date: { type: String, required: true, match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'] },
    timeSlot: { type: String, required: true },
    focusArea: { type: String, required: true, trim: true },
    notes: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['Scheduled', 'Completed', 'Cancelled'],
      default: 'Scheduled',
    },
  },
  { timestamps: true }
);

export default mongoose.model('CoachBooking', coachBookingSchema);
