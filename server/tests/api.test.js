import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import app from '../src/app.js';
import { seedCatalog } from '../src/seed/catalogSeed.js';

let mongod;
let userAToken = '';
let userBToken = '';
let workoutPlanId = '';

describe('VerdantFit Full-Stack API & Persistence Tests', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await seedCatalog();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('GET /api/health returns service ok', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/dashboard');
    assert.equal(res.status, 401);
  });

  it('Page 1: Signup, validation, Login, Remember Me & Password Recovery work end-to-end', async () => {
    const badSignup = await request(app).post('/api/auth/signup').send({
      name: 'X',
      email: 'bad-email',
      password: '123',
    });
    assert.equal(badSignup.status, 400);

    const signupA = await request(app).post('/api/auth/signup').send({
      name: 'Riya Kapoor',
      email: 'riya@example.com',
      password: 'Password123',
      rememberMe: true,
      heightCm: 165,
      currentWeightKg: 62,
      targetWeightKg: 58,
      primaryGoal: 'Lose Weight',
    });
    assert.equal(signupA.status, 201);
    assert.ok(signupA.body.token);
    assert.equal(signupA.body.rememberMe, true);
    userAToken = signupA.body.token;

    // Create second user to verify user-specific isolation
    const signupB = await request(app).post('/api/auth/signup').send({
      name: 'Dev Patel',
      email: 'dev@example.com',
      password: 'Password123',
    });
    assert.equal(signupB.status, 201);
    userBToken = signupB.body.token;

    // Password recovery flow
    const forgotRes = await request(app).post('/api/auth/forgot-password').send({
      email: 'riya@example.com',
    });
    assert.equal(forgotRes.status, 200);
    assert.ok(forgotRes.body.simulatedRecoveryCode);

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      email: 'riya@example.com',
      code: forgotRes.body.simulatedRecoveryCode,
      newPassword: 'NewPassword456',
    });
    assert.equal(resetRes.status, 200);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'riya@example.com',
      password: 'NewPassword456',
      rememberMe: true,
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token);
    userAToken = loginRes.body.token;
  });

  it('Page 2: Dashboard loads simulated demo baseline and updates to User Logged on activity save', async () => {
    const dashBefore = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(dashBefore.status, 200);
    assert.equal(dashBefore.body.today.isSimulated, true);
    assert.ok(dashBefore.body.weeklyActivity.length >= 7);

    const logRes = await request(app)
      .put('/api/dashboard/activity')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        caloriesBurned: 615,
        steps: 10450,
        activeMinutes: 55,
        heartRateAvg: 74,
        sleepHours: 8.1,
        sleepQuality: 'Optimal',
        workoutCompleted: true,
      });
    assert.equal(logRes.status, 200);
    assert.equal(logRes.body.activity.isSimulated, false);
    assert.equal(logRes.body.activity.sourceLabel, 'User Logged');
    assert.equal(logRes.body.activity.steps, 10450);

    // Ensure User B still has isolated independent data
    const dashB = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${userBToken}`);
    assert.equal(dashB.status, 200);
    assert.notEqual(dashB.body.today.steps, 10450);
  });

  it('Page 3 & 4: Workout Plans filters, Custom Plan, Workout Details & Session History', async () => {
    const listRes = await request(app)
      .get('/api/workouts?difficulty=Intermediate&category=Strength')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(listRes.status, 200);
    assert.ok(listRes.body.plans.length >= 1);
    workoutPlanId = listRes.body.plans[0]._id;

    const detailRes = await request(app)
      .get(`/api/workouts/${workoutPlanId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(detailRes.status, 200);
    assert.ok(detailRes.body.plan.exercises.length >= 3);

    const sessionRes = await request(app)
      .post(`/api/workouts/${workoutPlanId}/sessions`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        durationMinutes: 42,
        caloriesBurned: 340,
        rpe: 8,
        notes: 'Completed all sets cleanly.',
      });
    assert.equal(sessionRes.status, 201);

    const detailAfter = await request(app)
      .get(`/api/workouts/${workoutPlanId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    assert.ok(detailAfter.body.history.some((h) => h.notes === 'Completed all sets cleanly.'));
  });

  it('Page 5 & 6: Progress Tracking (Weight, BMI, Goals) & Fitness Analytics', async () => {
    const weightRes = await request(app)
      .post('/api/progress/weight')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ weightKg: 60.5, notes: 'Morning weigh-in' });
    assert.equal(weightRes.status, 201);
    assert.equal(weightRes.body.weightLog.bmi, 22.2);

    const goalRes = await request(app)
      .post('/api/progress/goals')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ title: 'Run 40 km', category: 'Cardio', targetValue: 40, currentValue: 15, unit: 'km' });
    assert.equal(goalRes.status, 201);

    const analyticsRes = await request(app)
      .get('/api/analytics?days=14')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(analyticsRes.status, 200);
    assert.ok(analyticsRes.body.logs.length === 14);
    assert.ok(analyticsRes.body.summary.simulatedCount > 0);
    assert.ok(analyticsRes.body.summary.userLoggedCount > 0);
  });

  it('Page 7 & 8: Indian Diet Plan (Veg/Non-Veg) & Nutrition Tracker CRUD + Water', async () => {
    const vegRes = await request(app)
      .get('/api/diet-plan?dietType=Vegetarian')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(vegRes.status, 200);
    assert.ok(vegRes.body.meals.length >= 6);
    assert.ok(vegRes.body.meals.every((m) => m.dietType === 'Vegetarian'));

    const nonVegRes = await request(app)
      .get('/api/diet-plan?dietType=Non-Vegetarian')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(nonVegRes.status, 200);
    assert.ok(nonVegRes.body.meals.length >= 6);
    assert.ok(nonVegRes.body.meals.every((m) => m.dietType === 'Non-Vegetarian'));

    const addFood = await request(app)
      .post('/api/nutrition/food')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        name: 'Tandoori Chicken Bowl',
        mealType: 'Dinner',
        dietType: 'Non-Vegetarian',
        calories: 510,
        proteinG: 44,
        carbsG: 42,
        fatsG: 14,
      });
    assert.equal(addFood.status, 201);
    const addedId = addFood.body.log.entries.at(-1)._id;

    const editFood = await request(app)
      .put(`/api/nutrition/food/${addedId}`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ calories: 530 });
    assert.equal(editFood.status, 200);

    const waterRes = await request(app)
      .put('/api/nutrition/water')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ deltaMl: 500 });
    assert.equal(waterRes.status, 200);
    assert.ok(waterRes.body.log.waterMl >= 500);

    const delFood = await request(app)
      .delete(`/api/nutrition/food/${addedId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(delFood.status, 200);
  });

  it('Page 9 & 10: Coach Hub (Bookings, Messages, Feedback Rules) & Profile Settings', async () => {
    const hubRes = await request(app)
      .get('/api/coach')
      .set('Authorization', `Bearer ${userAToken}`);
    assert.equal(hubRes.status, 200);
    assert.ok(hubRes.body.coaches.length >= 4);
    assert.ok(hubRes.body.evaluatedRules.length >= 3);

    const coachId = hubRes.body.coaches[0]._id;

    const bookRes = await request(app)
      .post('/api/coach/bookings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        coachId,
        date: '2026-12-10',
        timeSlot: '07:00 AM',
        focusArea: 'Form Review',
      });
    assert.equal(bookRes.status, 201);

    const msgRes = await request(app)
      .post('/api/coach/messages')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ coachId, text: 'How should I balance vegetarian protein today?' });
    assert.equal(msgRes.status, 201);
    assert.equal(msgRes.body.userMessage.sender, 'user');
    assert.equal(msgRes.body.coachReply.sender, 'coach');

    const evalRes = await request(app)
      .post('/api/coach/evaluate')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ rpe: 9, heartRate: 175, sleepHours: 5.8, proteinRatio: 90 });
    assert.equal(evalRes.status, 200);
    assert.ok(evalRes.body.results.some((r) => r.triggered));

    const profRes = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        name: 'Riya Kapoor Updated',
        goals: { dailyStepsGoal: 11000 },
        notifications: { hydrationNudges: false },
      });
    assert.equal(profRes.status, 200);
    assert.equal(profRes.body.user.name, 'Riya Kapoor Updated');
    assert.equal(profRes.body.user.goals.dailyStepsGoal, 11000);
    assert.equal(profRes.body.user.notifications.hydrationNudges, false);

    const pwRes = await request(app)
      .put('/api/auth/change-password')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ currentPassword: 'NewPassword456', newPassword: 'FinalPassword789' });
    assert.equal(pwRes.status, 200);
  });
});
