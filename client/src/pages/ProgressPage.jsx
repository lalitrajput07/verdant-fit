import { useEffect, useState } from 'react';
import { Scale, Target, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import Layout from '../components/Layout.jsx';
import LoadingBlock from '../components/LoadingBlock.jsx';
import Modal from '../components/Modal.jsx';
import { SimulatedBadge } from '../components/Badge.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';

const getBmiCategory = (bmi) => {
  if (bmi < 18.5) return { label: 'Underweight', cls: 'badge-warning' };
  if (bmi < 25) return { label: 'Healthy Weight', cls: 'badge-emerald' };
  if (bmi < 30) return { label: 'Overweight', cls: 'badge-warning' };
  return { label: 'Obese', cls: 'badge-danger' };
};

export default function ProgressPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('weekly'); // 'weekly' | 'monthly'

  const [weightInput, setWeightInput] = useState({ weightKg: '', bodyFatPct: '', notes: '' });
  const [goalModal, setGoalModal] = useState(false);
  const [goalForm, setGoalForm] = useState({
    title: '',
    category: 'Consistency',
    targetValue: 12,
    currentValue: 0,
    unit: 'sessions',
  });

  const loadProgress = async () => {
    try {
      const res = await api.get('/progress');
      setData(res.data);
      if (res.data.metrics?.latestWeightKg) {
        setWeightInput((prev) => ({ ...prev, weightKg: res.data.metrics.latestWeightKg }));
      }
    } catch {
      showToast('Failed to load progress metrics', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProgress();
  }, []);

  const handleLogWeight = async (e) => {
    e.preventDefault();
    try {
      await api.post('/progress/weight', weightInput);
      showToast('Weight & BMI entry saved!');
      setWeightInput((prev) => ({ ...prev, bodyFatPct: '', notes: '' }));
      loadProgress();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save weight entry', 'error');
    }
  };

  const handleDeleteWeight = async (id) => {
    try {
      await api.delete(`/progress/weight/${id}`);
      showToast('Weight entry removed');
      loadProgress();
    } catch {
      showToast('Could not remove entry', 'error');
    }
  };

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    try {
      await api.post('/progress/goals', goalForm);
      showToast('Fitness milestone added!');
      setGoalModal(false);
      setGoalForm({ title: '', category: 'Consistency', targetValue: 12, currentValue: 0, unit: 'sessions' });
      loadProgress();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not create goal', 'error');
    }
  };

  const handleIncrementGoal = async (goal, delta) => {
    try {
      await api.put(`/progress/goals/${goal._id}`, {
        currentValue: Math.max(0, goal.currentValue + delta),
      });
      loadProgress();
    } catch {
      showToast('Could not update goal', 'error');
    }
  };

  const handleDeleteGoal = async (id) => {
    try {
      await api.delete(`/progress/goals/${id}`);
      showToast('Goal deleted');
      loadProgress();
    } catch {
      showToast('Could not delete goal', 'error');
    }
  };

  if (loading || !data) {
    return (
      <Layout title="Progress Tracking" subtitle="Weight trends, BMI & milestone completion">
        <LoadingBlock text="Loading progress metrics..." />
      </Layout>
    );
  }

  const { weightLogs, goals, activityLogs, metrics } = data;
  const bmiInfo = getBmiCategory(metrics.currentBmi);

  const sliceDays = viewMode === 'weekly' ? 7 : 30;
  const filteredActivity = activityLogs.slice(-sliceDays).map((l) => ({
    date: l.date.slice(5),
    activeMinutes: l.activeMinutes,
    calories: l.caloriesBurned,
  }));

  const filteredWeight = (viewMode === 'weekly' ? weightLogs.slice(-4) : weightLogs).map((w) => ({
    date: w.date.slice(5),
    weight: w.weightKg,
    bmi: w.bmi,
  }));

  const completedGoalsCount = goals.filter((g) => g.completed).length;
  const overallGoalCompletion = goals.length
    ? Math.round(
        (goals.reduce((s, g) => s + Math.min(1, g.currentValue / (g.targetValue || 1)), 0) / goals.length) * 100
      )
    : 0;

  return (
    <Layout title="Progress Tracking" subtitle="Body composition, BMI health band & goal milestones">
      <div className="page-header">
        <div>
          <h1 className="page-title">Progress Tracking</h1>
          <p className="page-subtitle">
            Monitor weight trends, computed BMI, and milestone completion over time.
          </p>
        </div>

        <div className="segmented">
          <button
            type="button"
            className={viewMode === 'weekly' ? 'active' : ''}
            onClick={() => setViewMode('weekly')}
          >
            Weekly View
          </button>
          <button
            type="button"
            className={viewMode === 'monthly' ? 'active' : ''}
            onClick={() => setViewMode('monthly')}
          >
            Monthly View
          </button>
        </div>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-4" style={{ marginBottom: 22 }}>
        <div className="card">
          <div style={{ fontSize: 13, color: '#78847F', fontWeight: 500 }}>Current Weight</div>
          <div className="tabular" style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>
            {metrics.latestWeightKg} kg
          </div>
          <div style={{ fontSize: 12, color: '#087F5B', marginTop: 4, fontWeight: 600 }}>
            Target: {metrics.targetWeightKg} kg (
            {(metrics.latestWeightKg - metrics.targetWeightKg).toFixed(1)} kg delta)
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: '#78847F', fontWeight: 500 }}>Body Mass Index</span>
            <span className={`badge ${bmiInfo.cls}`}>{bmiInfo.label}</span>
          </div>
          <div className="tabular" style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>
            {metrics.currentBmi}
          </div>
          <div style={{ fontSize: 12, color: '#78847F', marginTop: 4 }}>
            Calculated from {metrics.heightCm} cm height
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: 13, color: '#78847F', fontWeight: 500 }}>Goal Completion</div>
          <div className="tabular" style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>
            {overallGoalCompletion}%
          </div>
          <div className="progress-track" style={{ marginTop: 10 }}>
            <div className="progress-fill" style={{ width: `${overallGoalCompletion}%` }} />
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: 13, color: '#78847F', fontWeight: 500 }}>Milestones Achieved</div>
          <div className="tabular" style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>
            {completedGoalsCount} / {goals.length}
          </div>
          <div style={{ fontSize: 12, color: '#78847F', marginTop: 4 }}>Active tracked goals</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-2" style={{ marginBottom: 22 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Weight &amp; BMI Trajectory</h3>
              <p className="card-subtitle">
                {viewMode === 'weekly' ? 'Recent check-ins' : 'Full check-in history'}
              </p>
            </div>
          </div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <LineChart data={filteredWeight}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECE9" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#78847F', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  domain={['dataMin - 2', 'dataMax + 2']}
                  tick={{ fill: '#78847F', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E7ECE9' }} />
                <Line
                  type="monotone"
                  dataKey="weight"
                  name="Weight (kg)"
                  stroke="#087F5B"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#087F5B' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Active Minutes ({viewMode === 'weekly' ? '7 Days' : '30 Days'})</h3>
              <p className="card-subtitle">Training consistency over selected period</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={filteredActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECE9" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#78847F', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#78847F', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E7ECE9' }} />
                <Bar dataKey="activeMinutes" name="Active Min" fill="#087F5B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Weight Logger + Fitness Milestones */}
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Scale size={17} color="#087F5B" />
              <span>Log Weight &amp; BMI Check-in</span>
            </h3>
          </div>
          <form onSubmit={handleLogWeight} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
            <div className="grid grid-2" style={{ gap: 10 }}>
              <div className="field">
                <label className="label">Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  className="input"
                  required
                  value={weightInput.weightKg}
                  onChange={(e) => setWeightInput({ ...weightInput, weightKg: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="label">Body Fat % (optional)</label>
                <input
                  type="number"
                  step="0.1"
                  className="input"
                  placeholder="19.5"
                  value={weightInput.bodyFatPct}
                  onChange={(e) => setWeightInput({ ...weightInput, bodyFatPct: e.target.value })}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <input
                className="input"
                placeholder="Check-in note (e.g. fasted morning weigh-in)"
                value={weightInput.notes}
                onChange={(e) => setWeightInput({ ...weightInput, notes: e.target.value })}
              />
              <button type="submit" className="btn btn-primary">
                Save
              </button>
            </div>
          </form>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Weight</th>
                  <th>BMI</th>
                  <th>Source</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {[...weightLogs].reverse().map((w) => (
                  <tr key={w._id}>
                    <td className="tabular">{w.date}</td>
                    <td className="tabular" style={{ fontWeight: 600 }}>
                      {w.weightKg} kg
                    </td>
                    <td className="tabular">{w.bmi}</td>
                    <td>
                      <SimulatedBadge isSimulated={w.isSimulated} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleDeleteWeight(w._id)}
                        aria-label="Delete weight log"
                      >
                        <Trash2 size={14} color="#78847F" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Target size={17} color="#087F5B" />
              <span>Fitness Goals &amp; Milestones</span>
            </h3>
            <button type="button" className="btn btn-soft btn-sm" onClick={() => setGoalModal(true)}>
              <Plus size={14} /> Add Goal
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {goals.map((g) => {
              const pct = Math.min(100, Math.round((g.currentValue / (g.targetValue || 1)) * 100));
              return (
                <div
                  key={g._id}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    background: '#F7F9F8',
                    border: '1px solid #E7ECE9',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                        {g.completed && <CheckCircle2 size={15} color="#087F5B" />}
                        <span>{g.title}</span>
                      </div>
                      <div style={{ fontSize: 12, color: '#78847F' }}>
                        {g.category} · {g.currentValue} / {g.targetValue} {g.unit} ({pct}%)
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleIncrementGoal(g, 1)}
                      >
                        +1
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleDeleteGoal(g._id)}
                        aria-label="Delete goal"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <Modal open={goalModal} onClose={() => setGoalModal(false)} title="New Fitness Goal">
        <form onSubmit={handleCreateGoal} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          <div className="field">
            <label className="label">Goal Title</label>
            <input
              className="input"
              required
              placeholder="Run 50 km this month"
              value={goalForm.title}
              onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
            />
          </div>
          <div className="grid grid-2" style={{ gap: 10 }}>
            <div className="field">
              <label className="label">Category</label>
              <select
                className="select"
                value={goalForm.category}
                onChange={(e) => setGoalForm({ ...goalForm, category: e.target.value })}
              >
                <option value="Consistency">Consistency</option>
                <option value="Strength">Strength</option>
                <option value="Cardio">Cardio</option>
                <option value="Nutrition">Nutrition</option>
                <option value="Weight">Weight</option>
              </select>
            </div>
            <div className="field">
              <label className="label">Unit</label>
              <input
                className="input"
                required
                value={goalForm.unit}
                onChange={(e) => setGoalForm({ ...goalForm, unit: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Current Progress</label>
              <input
                type="number"
                className="input"
                value={goalForm.currentValue}
                onChange={(e) => setGoalForm({ ...goalForm, currentValue: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Target Value</label>
              <input
                type="number"
                className="input"
                required
                value={goalForm.targetValue}
                onChange={(e) => setGoalForm({ ...goalForm, targetValue: e.target.value })}
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setGoalModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Create Goal
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
