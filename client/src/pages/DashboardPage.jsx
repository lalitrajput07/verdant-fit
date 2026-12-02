import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  Footprints,
  HeartPulse,
  Moon,
  Award,
  Plus,
  Droplets,
  Dumbbell,
  Utensils,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import Layout from '../components/Layout.jsx';
import StatCard from '../components/StatCard.jsx';
import ProgressRing from '../components/ProgressRing.jsx';
import Modal from '../components/Modal.jsx';
import LoadingBlock from '../components/LoadingBlock.jsx';
import { SimulatedBadge } from '../components/Badge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [activityForm, setActivityForm] = useState({
    caloriesBurned: 480,
    steps: 8500,
    activeMinutes: 45,
    heartRateAvg: 72,
    heartRateResting: 59,
    sleepHours: 7.5,
    sleepQuality: 'Good',
    workoutCompleted: true,
  });

  const loadDashboard = async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
      const t = res.data.today;
      if (t) {
        setActivityForm({
          caloriesBurned: t.caloriesBurned || 480,
          steps: t.steps || 8500,
          activeMinutes: t.activeMinutes || 45,
          heartRateAvg: t.heartRateAvg || 72,
          heartRateResting: t.heartRateResting || 59,
          sleepHours: t.sleepHours || 7.5,
          sleepQuality: t.sleepQuality || 'Good',
          workoutCompleted: Boolean(t.workoutCompleted),
        });
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load dashboard', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleQuickWater = async () => {
    try {
      await api.put('/nutrition/water', { deltaMl: 250 });
      showToast('+250ml water logged!');
      loadDashboard();
    } catch {
      showToast('Could not log water', 'error');
    }
  };

  const handleSaveActivity = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/dashboard/activity', activityForm);
      showToast("Today's activity saved & labeled User Logged!");
      setModalOpen(false);
      loadDashboard();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update activity', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !data) {
    return (
      <Layout title="Dashboard" subtitle="Daily readiness and activity overview">
        <LoadingBlock text="Loading your daily activity..." />
      </Layout>
    );
  }

  const { today, goals, streak, weeklyActivity, recentSessions, latestWeight } = data;

  const chartData = weeklyActivity.map((item) => ({
    day: item.date.slice(5),
    calories: item.caloriesBurned,
    steps: item.steps,
    source: item.isSimulated ? 'Simulated Demo' : 'User Logged',
  }));

  return (
    <Layout
      title={`Good day, ${user?.name?.split(' ')[0] || 'Athlete'}`}
      subtitle={`Daily summary for ${data.todayDate}`}
    >
      <div className="page-header">
        <div>
          <h1 className="page-title">Daily Overview</h1>
          <p className="page-subtitle">
            Monitor daily activity, movement rings, streaks, and recovery cues.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={handleQuickWater}>
            <Droplets size={16} color="#087F5B" />
            <span>+250 ml Water</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} />
            <span>Log Today&apos;s Activity</span>
          </button>
        </div>
      </div>

      {/* Top 4 Key Biometric Stat Cards */}
      <div className="grid grid-4" style={{ marginBottom: 22 }}>
        <StatCard
          icon={Flame}
          label="Calories Burned"
          value={`${today.caloriesBurned} kcal`}
          target={`Target: ${goals?.dailyCalorieBurnGoal || 550} kcal`}
          badge={<SimulatedBadge isSimulated={today.isSimulated} />}
        />
        <StatCard
          icon={Footprints}
          label="Daily Steps"
          value={today.steps.toLocaleString()}
          target={`Goal: ${(goals?.dailyStepsGoal || 9000).toLocaleString()} steps (${today.distanceKm || 0} km)`}
          badge={<SimulatedBadge isSimulated={today.isSimulated} />}
        />
        <StatCard
          icon={HeartPulse}
          label="Heart Rate"
          value={`${today.heartRateAvg} bpm`}
          target={`Resting ${today.heartRateResting} bpm · Peak ${today.heartRatePeak} bpm`}
          badge={<SimulatedBadge isSimulated={today.isSimulated} />}
        />
        <StatCard
          icon={Moon}
          label="Sleep Recovery"
          value={`${today.sleepHours} hrs`}
          target={`Quality: ${today.sleepQuality} · Goal ${goals?.dailySleepGoalHours || 7.5}h`}
          badge={<SimulatedBadge isSimulated={today.isSimulated} />}
        />
      </div>

      {/* Progress Rings + Streak & Quick Actions */}
      <div className="grid grid-dashboard" style={{ marginBottom: 22 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Daily Goal Rings</h3>
              <p className="card-subtitle">Real-time completion against your personalized daily targets</p>
            </div>
            <SimulatedBadge isSimulated={today.isSimulated} label={today.sourceLabel} />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
              gap: 20,
              paddingTop: 8,
            }}
          >
            <ProgressRing
              value={today.caloriesBurned}
              max={goals?.dailyCalorieBurnGoal || 550}
              label="Active Burn"
              sublabel={`of ${goals?.dailyCalorieBurnGoal || 550} kcal`}
              unit=" kcal"
            />
            <ProgressRing
              value={today.steps}
              max={goals?.dailyStepsGoal || 9000}
              label="Steps"
              sublabel={`of ${(goals?.dailyStepsGoal || 9000).toLocaleString()}`}
            />
            <ProgressRing
              value={today.activeMinutes}
              max={goals?.dailyActiveMinutesGoal || 45}
              label="Active Time"
              sublabel={`of ${goals?.dailyActiveMinutesGoal || 45} min`}
              unit="m"
            />
            <ProgressRing
              value={today.waterMl || 0}
              max={goals?.dailyWaterGoalMl || 2500}
              label="Hydration"
              sublabel={`of ${goals?.dailyWaterGoalMl || 2500} ml`}
              unit="ml"
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div
            className="card"
            style={{
              background: 'linear-gradient(135deg, #FFFFFF 0%, #EDF8F3 100%)',
              borderColor: '#CBEAD9',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    background: '#087F5B',
                    color: '#FFFFFF',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <Award size={20} />
                </div>
                <div>
                  <div style={{ fontSize: 13, color: '#78847F', fontWeight: 600 }}>Active Streak</div>
                  <div className="tabular" style={{ fontSize: 26, fontWeight: 700, color: '#18211E' }}>
                    {streak.currentStreak} Days
                  </div>
                </div>
              </div>
              <span className="badge badge-emerald">Best: {streak.longestStreak}d</span>
            </div>
            <p style={{ fontSize: 13, color: '#78847F' }}>
              Active {streak.activeDaysLast7} of the last 7 days. Keep logging steps or workouts to extend your streak.
            </p>
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>
              Quick Actions
            </h3>
            <div className="grid grid-2" style={{ gap: 10 }}>
              <Link to="/workouts" className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start' }}>
                <Dumbbell size={15} color="#087F5B" />
                <span>Start Workout</span>
              </Link>
              <Link to="/nutrition" className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start' }}>
                <Utensils size={15} color="#087F5B" />
                <span>Log Indian Meal</span>
              </Link>
              <Link to="/progress" className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start' }}>
                <TrendingUp size={15} color="#087F5B" />
                <span>
                  Weight ({latestWeight?.weightKg || user?.profile?.currentWeightKg} kg)
                </span>
              </Link>
              <Link to="/coach" className="btn btn-soft btn-sm" style={{ justifyContent: 'flex-start' }}>
                <HeartPulse size={15} color="#087F5B" />
                <span>Ask Coach</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Activity Charts */}
      <div className="grid grid-2" style={{ marginBottom: 22 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Weekly Calories Burned</h3>
              <p className="card-subtitle">7-day active energy trend (includes labeled simulated baseline days)</p>
            </div>
            <span className="badge badge-simulated">Mixed / Demo Baseline</span>
          </div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="emeraldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#087F5B" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#087F5B" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECE9" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#78847F', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#78847F', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    background: '#FFFFFF',
                    border: '1px solid #E7ECE9',
                    borderRadius: 12,
                    fontSize: 13,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="calories"
                  name="Calories (kcal)"
                  stroke="#087F5B"
                  strokeWidth={2.5}
                  fill="url(#emeraldFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Weekly Steps Volume</h3>
              <p className="card-subtitle">Daily step counts across the past 7 days</p>
            </div>
            <Link to="/analytics" className="btn btn-ghost btn-sm" style={{ color: '#087F5B' }}>
              Full Analytics →
            </Link>
          </div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECE9" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#78847F', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#78847F', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    background: '#FFFFFF',
                    border: '1px solid #E7ECE9',
                    borderRadius: 12,
                    fontSize: 13,
                  }}
                />
                <Bar dataKey="steps" name="Steps" fill="#087F5B" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Workout Sessions + Nutrition Snapshot */}
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Workout Sessions</h3>
            <Link to="/workouts" className="btn btn-ghost btn-sm" style={{ color: '#087F5B' }}>
              Explore Plans →
            </Link>
          </div>
          {recentSessions.length === 0 ? (
            <p style={{ color: '#78847F', fontSize: 14 }}>No workouts completed yet. Pick a plan to get started!</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {recentSessions.map((s) => (
                <div
                  key={s._id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: '#F7F9F8',
                    border: '1px solid #E7ECE9',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14, color: '#18211E' }}>{s.workoutTitle}</div>
                    <div style={{ fontSize: 12, color: '#78847F' }}>
                      {s.date} · {s.durationMinutes} min · RPE {s.rpe}/10
                    </div>
                  </div>
                  <span className="badge badge-emerald tabular">{s.caloriesBurned} kcal</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Today&apos;s Nutrition Balance</h3>
            <Link to="/nutrition" className="btn btn-ghost btn-sm" style={{ color: '#087F5B' }}>
              Manage Intake →
            </Link>
          </div>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div style={{ padding: 14, background: '#F7F9F8', borderRadius: 12, border: '1px solid #E7ECE9' }}>
              <div style={{ fontSize: 12, color: '#78847F' }}>Calories Consumed</div>
              <div className="tabular" style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>
                {today.caloriesConsumed || 0} kcal
              </div>
              <div style={{ fontSize: 12, color: '#78847F' }}>
                Target: {goals?.dailyCalorieIntakeGoal || 2100} kcal
              </div>
            </div>
            <div style={{ padding: 14, background: '#F7F9F8', borderRadius: 12, border: '1px solid #E7ECE9' }}>
              <div style={{ fontSize: 12, color: '#78847F' }}>Protein Logged</div>
              <div className="tabular" style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>
                {today.proteinG || 0} g
              </div>
              <div style={{ fontSize: 12, color: '#78847F' }}>
                Target: {goals?.macroTargets?.proteinG || 130} g
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Log Today's Activity Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Today's Activity"
        subtitle="Submitting real values replaces today's simulated baseline with a User Logged record."
      >
        <form onSubmit={handleSaveActivity} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label className="label">Calories Burned (kcal)</label>
              <input
                type="number"
                className="input"
                value={activityForm.caloriesBurned}
                onChange={(e) => setActivityForm({ ...activityForm, caloriesBurned: Number(e.target.value) })}
                required
              />
            </div>
            <div className="field">
              <label className="label">Steps</label>
              <input
                type="number"
                className="input"
                value={activityForm.steps}
                onChange={(e) => setActivityForm({ ...activityForm, steps: Number(e.target.value) })}
                required
              />
            </div>
            <div className="field">
              <label className="label">Active Minutes</label>
              <input
                type="number"
                className="input"
                value={activityForm.activeMinutes}
                onChange={(e) => setActivityForm({ ...activityForm, activeMinutes: Number(e.target.value) })}
                required
              />
            </div>
            <div className="field">
              <label className="label">Avg Heart Rate (bpm)</label>
              <input
                type="number"
                className="input"
                value={activityForm.heartRateAvg}
                onChange={(e) => setActivityForm({ ...activityForm, heartRateAvg: Number(e.target.value) })}
                required
              />
            </div>
            <div className="field">
              <label className="label">Sleep Hours</label>
              <input
                type="number"
                step="0.1"
                className="input"
                value={activityForm.sleepHours}
                onChange={(e) => setActivityForm({ ...activityForm, sleepHours: Number(e.target.value) })}
                required
              />
            </div>
            <div className="field">
              <label className="label">Sleep Quality</label>
              <select
                className="select"
                value={activityForm.sleepQuality}
                onChange={(e) => setActivityForm({ ...activityForm, sleepQuality: e.target.value })}
              >
                <option value="Optimal">Optimal</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
                <option value="Poor">Poor</option>
              </select>
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={activityForm.workoutCompleted}
              onChange={(e) => setActivityForm({ ...activityForm, workoutCompleted: e.target.checked })}
              style={{ accentColor: '#087F5B' }}
            />
            <span>Mark today&apos;s workout as completed (counts toward streak)</span>
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Activity'}
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
