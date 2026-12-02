import mongoose from 'mongoose';

const coachSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true },
    specialty: { type: String, required: true },
    certifications: [{ type: String }],
    experienceYears: { type: Number, required: true, min: 1 },
    rating: { type: Number, default: 4.9, min: 1, max: 5 },
    reviewCount: { type: Number, default: 40 },
    bio: { type: String, required: true },
    availabilitySlots: [{ type: String }],
    languages: [{ type: String }],
    avatarInitials: { type: String, required: true },
    accentColor: { type: String, default: '#087F5B' },
  },
  { timestamps: true }
);

export default mongoose.model('Coach', coachSchema);
