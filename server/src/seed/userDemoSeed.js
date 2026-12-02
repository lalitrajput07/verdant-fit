import ActivityLog from '../models/ActivityLog.js';
import WeightLog from '../models/WeightLog.js';
import FitnessGoal from '../models/FitnessGoal.js';
import FeedbackRule from '../models/FeedbackRule.js';
import Coach from '../models/Coach.js';
import CoachMessage from '../models/CoachMessage.js';
import NutritionLog from '../models/NutritionLog.js';
import WorkoutPlan from '../models/WorkoutPlan.js';
import WorkoutSession from '../models/WorkoutSession.js';
import { computeBMI, shiftDateYMD } from '../utils/helpers.js';

/**
 * Seeds user-specific simulated baseline data for analytics, progress, goals,
 * feedback rules, and initial coach welcome message.
 * Every simulated entry carries isSimulated=true & clear sourceLabel so the UI labels it accurately.
 */
export const seedUserDemoData = async (user) => {
  const existingLogs = await ActivityLog.countDocuments({ user: user._id });
  if (existingLogs === 0) {
    const activityDocs = [];
    // Seed 28 days of realistic simulated wearable baseline activity (including today)
    for (let offset = -27; offset <= 0; offset += 1) {
      const date = shiftDateYMD(offset);
      const wave = Math.sin((offset + 28) * 0.65);
      const isRestDay = (offset + 28) % 6 === 0 && offset !== 0;

      const steps = isRestDay
        ? 5400 + Math.round((wave + 1) * 700)
        : 7600 + Math.round((wave + 1) * 1950);
      const activeMinutes = isRestDay
        ? 22 + Math.round((wave + 1) * 6)
        : 38 + Math.round((wave + 1) * 16);
      const caloriesBurned = Math.round(steps * 0.042 + activeMinutes * 5.6);
      const distanceKm = Number((steps * 0.00075).toFixed(2));
      const heartRateResting = Math.round(58 + (wave + 1) * 2.5);
      const heartRateAvg = isRestDay ? 66 : Math.round(72 + (wave + 1) * 5);
      const heartRatePeak = isRestDay ? 116 : Math.round(145 + (wave + 1) * 14);
      const sleepHours = Number((6.9 + (Math.cos(offset * 0.5) + 1) * 0.65).toFixed(1));
      const sleepQuality =
        sleepHours >= 7.8 ? 'Optimal' : sleepHours >= 7.0 ? 'Good' : sleepHours >= 6.2 ? 'Fair' : 'Poor';

      activityDocs.push({
        user: user._id,
        date,
        caloriesBurned,
        steps,
        activeMinutes,
        distanceKm,
        heartRateAvg,
        heartRateResting,
        heartRatePeak,
        sleepHours,
        sleepQuality,
        workoutCompleted: !isRestDay && offset >= -7, // Recent 7-day realistic active streak
        isSimulated: true,
        sourceLabel: 'Simulated Wearable Demo',
      });
    }
    await ActivityLog.insertMany(activityDocs);
  }

  const existingWeights = await WeightLog.countDocuments({ user: user._id });
  if (existingWeights === 0) {
    const startW = Number(user.profile?.currentWeightKg || 72);
    const height = Number(user.profile?.heightCm || 172);
    const points = [
      { offset: -28, delta: 1.8, notes: 'Simulated baseline check-in' },
      { offset: -21, delta: 1.4, notes: 'Simulated weekly check-in' },
      { offset: -14, delta: 0.9, notes: 'Simulated weekly check-in' },
      { offset: -7, delta: 0.4, notes: 'Simulated weekly check-in' },
      { offset: 0, delta: 0, notes: 'Current baseline weight' },
    ];
    const weightDocs = points.map((pt) => {
      const weightKg = Number((startW + pt.delta).toFixed(1));
      return {
        user: user._id,
        date: shiftDateYMD(pt.offset),
        weightKg,
        bmi: computeBMI(weightKg, height),
        bodyFatPct: Number((21.5 + pt.delta * 0.4).toFixed(1)),
        notes: pt.notes,
        isSimulated: pt.offset !== 0,
      };
    });
    await WeightLog.insertMany(weightDocs);
  }

  const existingGoals = await FitnessGoal.countDocuments({ user: user._id });
  if (existingGoals === 0) {
    await FitnessGoal.insertMany([
      {
        user: user._id,
        title: 'Complete 20 Workouts This Month',
        category: 'Consistency',
        targetValue: 20,
        currentValue: 13,
        unit: 'sessions',
        deadline: shiftDateYMD(14),
        completed: false,
      },
      {
        user: user._id,
        title: 'Hit Daily 9,000 Steps Average',
        category: 'Cardio',
        targetValue: 9000,
        currentValue: 8250,
        unit: 'steps',
        deadline: shiftDateYMD(21),
        completed: false,
      },
      {
        user: user._id,
        title: 'Consistent 130g Daily Protein Intake',
        category: 'Nutrition',
        targetValue: 14,
        currentValue: 9,
        unit: 'days',
        deadline: shiftDateYMD(10),
        completed: false,
      },
    ]);
  }

  const existingRules = await FeedbackRule.countDocuments({ user: user._id });
  if (existingRules === 0) {
    await FeedbackRule.insertMany([
      {
        user: user._id,
        name: 'High-Strain Recovery Guard',
        metric: 'rpe',
        condition: 'gte',
        threshold: 8.5,
        severity: 'warning',
        guidance:
          'RPE >= 8.5 detected: Schedule an active mobility session or Zone 2 walk tomorrow and add +250ml electrolyte hydration.',
        enabled: true,
      },
      {
        user: user._id,
        name: 'Sleep Recovery Threshold',
        metric: 'sleepHours',
        condition: 'lt',
        threshold: 6.5,
        severity: 'advisory',
        guidance:
          'Sleep under 6.5 hrs lowers CNS readiness: reduce heavy compound sets by 15% and focus on crisp movement quality.',
        enabled: true,
      },
      {
        user: user._id,
        name: 'Protein Target Compliance',
        metric: 'proteinRatio',
        condition: 'gte',
        threshold: 85,
        severity: 'positive',
        guidance:
          'Protein intake >= 85% of goal: Optimal muscle protein synthesis window active. Keep hydration steady.',
        enabled: true,
      },
      {
        user: user._id,
        name: 'Elevated Peak Heart Rate Check',
        metric: 'heartRate',
        condition: 'gt',
        threshold: 168,
        severity: 'advisory',
        guidance:
          'Peak HR exceeded 168 bpm: Extend rest periods between intense sets by 20 seconds to restore aerobic recovery.',
        enabled: true,
      },
    ]);
  }

  const existingNutrition = await NutritionLog.countDocuments({ user: user._id });
  if (existingNutrition === 0) {
    await NutritionLog.create({
      user: user._id,
      date: shiftDateYMD(0),
      waterMl: 1250,
      entries: [
        {
          name: 'Moong Dal Chilla with Mint Chutney',
          mealType: 'Breakfast',
          dietType: 'Vegetarian',
          serving: '2 chillas',
          calories: 320,
          proteinG: 19,
          carbsG: 42,
          fatsG: 7,
        },
        {
          name: 'Paneer Tikka Quinoa & Kachumber Bowl',
          mealType: 'Lunch',
          dietType: 'Vegetarian',
          serving: '1 bowl',
          calories: 495,
          proteinG: 31,
          carbsG: 44,
          fatsG: 20,
        },
      ],
    });
  }

  const existingSessions = await WorkoutSession.countDocuments({ user: user._id });
  if (existingSessions === 0) {
    const plan = await WorkoutPlan.findOne({ slug: 'lean-strength-foundation' });
    if (plan) {
      await WorkoutSession.insertMany([
        {
          user: user._id,
          workoutPlan: plan._id,
          workoutTitle: plan.title,
          date: shiftDateYMD(-2),
          completedAt: new Date(Date.now() - 2 * 86400000),
          durationMinutes: 44,
          caloriesBurned: 355,
          rpe: 7,
          notes: 'Smooth goblet squat tempo, clean depth.',
        },
        {
          user: user._id,
          workoutPlan: plan._id,
          workoutTitle: plan.title,
          date: shiftDateYMD(-5),
          completedAt: new Date(Date.now() - 5 * 86400000),
          durationMinutes: 46,
          caloriesBurned: 370,
          rpe: 8,
          notes: 'Increased dumbbell row weight slightly.',
        },
      ]);
    }
  }

  const firstCoach = await Coach.findOne().sort({ rating: -1 });
  if (firstCoach) {
    const existingMsg = await CoachMessage.countDocuments({ user: user._id });
    if (existingMsg === 0) {
      await CoachMessage.create({
        user: user._id,
        coach: firstCoach._id,
        sender: 'coach',
        text: `Welcome aboard, ${user.name.split(' ')[0]}! I've reviewed your initial goals (${user.goals?.primaryGoal || 'Maintain & Tone'}). Feel free to ask about workout form, progressive overload, or book a 1-on-1 check-in anytime.`,
      });
    }
  }
};
