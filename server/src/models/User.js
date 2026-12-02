import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    profile: {
      age: { type: Number, default: 28, min: 13, max: 110 },
      gender: {
        type: String,
        enum: ['Male', 'Female', 'Non-binary', 'Prefer not to say'],
        default: 'Prefer not to say',
      },
      heightCm: { type: Number, default: 172, min: 100, max: 240 },
      currentWeightKg: { type: Number, default: 72, min: 30, max: 280 },
      location: { type: String, default: 'Bengaluru, India', trim: true },
      bio: { type: String, default: 'Focused on consistent strength, clean Indian nutrition, and mindful recovery.', trim: true },
      avatarColor: { type: String, default: '#087F5B' },
    },
    goals: {
      primaryGoal: {
        type: String,
        enum: ['Lose Weight', 'Build Muscle', 'Maintain & Tone', 'Improve Endurance'],
        default: 'Maintain & Tone',
      },
      activityLevel: {
        type: String,
        enum: ['Sedentary', 'Lightly Active', 'Moderately Active', 'Very Active'],
        default: 'Moderately Active',
      },
      targetWeightKg: { type: Number, default: 68, min: 30, max: 250 },
      dailyCalorieBurnGoal: { type: Number, default: 550, min: 100, max: 4000 },
      dailyCalorieIntakeGoal: { type: Number, default: 2100, min: 1000, max: 6000 },
      dailyStepsGoal: { type: Number, default: 9000, min: 1000, max: 50000 },
      dailyActiveMinutesGoal: { type: Number, default: 45, min: 10, max: 300 },
      dailySleepGoalHours: { type: Number, default: 7.5, min: 4, max: 14 },
      dailyWaterGoalMl: { type: Number, default: 2500, min: 500, max: 8000 },
      macroTargets: {
        proteinG: { type: Number, default: 130, min: 20, max: 400 },
        carbsG: { type: Number, default: 220, min: 20, max: 600 },
        fatsG: { type: Number, default: 65, min: 15, max: 250 },
      },
      weeklyWorkoutsGoal: { type: Number, default: 5, min: 1, max: 14 },
    },
    notifications: {
      workoutReminders: { type: Boolean, default: true },
      hydrationNudges: { type: Boolean, default: true },
      coachMessages: { type: Boolean, default: true },
      weeklyDigest: { type: Boolean, default: true },
      recoveryAlerts: { type: Boolean, default: true },
    },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpires;
  return obj;
};

export default mongoose.model('User', userSchema);
