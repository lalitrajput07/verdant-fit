# VerdantFit — Minimalist White & Emerald Fitness Tracking & Coaching Dashboard

A full-stack **React + Vite + Node.js + Express + MongoDB** fitness tracking, Indian diet & macro planning, biometric analytics, and 1-on-1 coaching web application.

## Design System
- **Background:** `#F7F9F8`
- **Cards:** `#FFFFFF`
- **Main Text:** `#18211E`
- **Secondary Text:** `#78847F`
- **Primary Green:** `#087F5B`
- **Light Green:** `#DDF5EA`
- **Border:** `#E7ECE9`

## Implemented Pages (All 10 Connected to MongoDB)
1. **Login, Signup & Password Recovery** (`/login`, `/signup`, `/forgot-password`) — Form validation, JWT authentication, 30-day Remember Me persistence, 6-digit recovery code reset flow, and one-click demo login.
2. **Dashboard** (`/dashboard`) — Daily calories, steps, heart rate, sleep, animated SVG progress rings, active streak, quick actions, and weekly Recharts activity charts.
3. **Workout Plans** (`/workouts`) — Difficulty filters, exercise categories, search, bookmarks, and custom user workout creation.
4. **Workout Details** (`/workouts/:id`) — Exercise illustrations, step-by-step instructions, live workout stopwatch + rest countdown timer, interactive set logging, RPE & session history.
5. **Progress Tracking** (`/progress`) — Weight logging, automatic BMI computation & health band classification, fitness milestone manager, and Weekly/Monthly chart views.
6. **Fitness Analytics** (`/analytics`) — Recharts visualizations for calories, steps, active minutes, distance, heart rate zones, and sleep duration with explicit `Simulated Demo` vs `User Logged` source badges.
7. **Indian Diet Plan** (`/diet-plan`) — Authentic Indian vegetarian and non-vegetarian meals across Breakfast, Lunch, Evening Snack, and Dinner with macros and one-click logging to Nutrition Tracker.
8. **Nutrition Tracker** (`/nutrition`) — Daily calorie, protein, carbs, fats, and water intake management with meal-slot food CRUD and quick Indian staples.
9. **Coach & Exercise Feedback** (`/coach`) — Trainer profiles with ratings, session booking & status management, persistent messaging with automated check-ins, and a live Exercise Feedback Rules evaluator.
10. **Profile & Settings** (`/profile`) — Personal metrics, fitness & macro goals, password updates, notification toggles, simulated demo baseline reset, and logout.

## Prerequisites
- **Node.js** 18+ (tested with v24)
- **MongoDB**: Connects to `MONGO_URI` (`mongodb://127.0.0.1:27017/verdant_fit`) when running, or automatically launches a persistent local WiredTiger MongoDB instance stored in `server/data/mongodb` during development if port 27017 is not running.

## Setup Instructions

1. **Install dependencies**
   ```bash
   npm run install:all
   ```
   *(Or manually run `npm install` inside both `server/` and `client/`.)*

2. **Configure environment**
   Check `server/.env` (created from `server/.env.example`):
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/verdant_fit
   JWT_SECRET=verdant_fit_dev_secret_change_in_production_2026
   CLIENT_URL=http://localhost:5173
   NODE_ENV=development
   ```

3. **Run Backend & Frontend**
   In terminal 1 (make sure MongoDB is running):
   ```bash
   npm run dev:server
   ```
   In terminal 2:
   ```bash
   npm run dev:client
   ```
   Open `http://localhost:5173` in your browser.

4. **Demo Credentials**
   - Email: `arjun@verdantfit.in`
   - Password: `Password123`
   *(Or create any brand-new account via `/signup`.)*

5. **Run Automated API & Persistence Tests**
   ```bash
   npm run test:api
   ```
