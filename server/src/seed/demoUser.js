import User from '../models/User.js';
import { seedUserDemoData } from './userDemoSeed.js';

export const ensureDemoUser = async () => {
  const email = 'arjun@verdantfit.in';
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({
      name: 'Arjun Mehta',
      email,
      password: 'Password123',
      profile: {
        age: 29,
        gender: 'Male',
        heightCm: 176,
        currentWeightKg: 74.5,
        location: 'Bengaluru, India',
        bio: 'Building lean strength, staying consistent with 9k daily steps, and hitting clean Indian macro targets.',
      },
      goals: {
        primaryGoal: 'Maintain & Tone',
        activityLevel: 'Moderately Active',
        targetWeightKg: 71.0,
        dailyCalorieBurnGoal: 550,
        dailyCalorieIntakeGoal: 2150,
        dailyStepsGoal: 9000,
        dailyActiveMinutesGoal: 45,
        dailySleepGoalHours: 7.5,
        dailyWaterGoalMl: 2750,
        macroTargets: {
          proteinG: 135,
          carbsG: 225,
          fatsG: 65,
        },
        weeklyWorkoutsGoal: 5,
      },
    });
  }
  await seedUserDemoData(user);
  return user;
};
