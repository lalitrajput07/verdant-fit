import { useEffect, useState } from 'react';
import {
  Flame,
  Footprints,
  Clock,
  MapPin,
  HeartPulse,
  Moon,
  Info,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import Layout from '../components/Layout.jsx';
import LoadingBlock from '../components/LoadingBlock.jsx';
import Modal from '../components/Modal.jsx';
import { SimulatedBadge } from '../components/Badge.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';

export default function AnalyticsPage() {
  const { showToast } = useToast();
  const [days, setDays] = useState(14);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    caloriesBurned: 520,
    steps: 9200,
    activeMinutes: 48,
    distanceKm: 6.9,
    heartRateAvg: 73,
    heartRateResting: 58,
    heartRatePeak: 152,
    sleepHours: 7.6,
    sleepQuality: 'Good',
    workoutCompleted: true,
  });

  const loadAnalytics = async (numDays = days) => {
    setLoading(true);
    try {
      const res = await api.get('/analytics', { params: { days: numDays } });
      setData(res.data);
    } catch {
      showToast('Failed to load fitness analytics', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics(days);
  }, [days]);

  const handleSaveDay = async (e) => {
    e.preventDefault();
    try {
      await api.put('/analytics/day', form);
      showToast('Day biometrics saved as User Logged!');
      setModalOpen(false);
      loadAnalytics(days);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save analytics day', 'error');
    }
  };

  if (loading || !data) {
    return (
      <Layout title="Fitness Analytics" subtitle="Biometrics, movement volume & sleep quality">
        <LoadingBlock text="Loading analytics charts..." />
      </Layout>
    );
  }

  const { logs, summary, goals } = data;
  const chartLogs = logs.map((l) => ({
    day: l.date.slice(5),
    fullDate: l.date,
    calories: l.caloriesBurned,
    steps: l.steps,
    activeMinutes: l.activeMinutes,
    distanceKm: l.distanceKm,
    hrAvg: l.heartRateAvg,
    hrResting: l.heartRateResting,
    hrPeak: l.heartRatePeak,
    sleepHours: l.sleepHours,
    source: l.isSimulated ? 'Simulated Demo' : 'User Logged',
  }));

  return (
    <Layout title="Fitness Analytics" subtitle="Multi-metric wearable & workout telemetry">
      <div className="page-header">
        <div>
          <h1 className="page-title">Fitness Analytics</h1>
          <p className="page-subtitle">
            Calories, steps, active minutes, distance, heart rate zones, and sleep trends.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <div className="segmented">
            {[7, 14, 30].map((d) => (
              <button
                key={d}
                type="button"
                className={days === d ? 'active' : ''}
                onClick={() => setDays(d)}
              >
                {d} Days
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} />
            <span>Log Biometrics</span>
          </button>
        </div>
      </div>

      {/* Transparency Banner for Simulated vs Real User-Logged Values */}
      <div
        className="card"
        style={{
          marginBottom: 22,
          padding: '14px 18px',
          background: '#FFFFFF',
          borderColor: '#CBEAD9',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5 }}>
          <Info size={18} color="#087F5B" />
          <span>
            <strong>Data Provenance:</strong> Unlogged historical days display clearly labeled{' '}
            <span className="badge badge-simulated">Simulated Demo</span> wearable baseline values (
            {summary.simulatedCount} days), while entries you record or sync from workouts are marked{' '}
            <span className="badge badge-emerald">User Logged</span> ({summary.userLoggedCount} days).
          </span>
        </div>
      </div>

      {/* 6 Summary Metric Cards */}
      <div className="grid grid-3" style={{ marginBottom: 22 }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: '#78847F', fontWeight: 500 }}>Avg Daily Calories</span>
            <Flame size={17} color="#087F5B" />
          </div>
          <div className="tabular" style={{ fontSize: 25, fontWeight: 700, marginTop: 6 }}>
            {summary.avgCaloriesBurned} kcal
          </div>
          <div style={{ fontSize: 12, color: '#78847F', marginTop: 4 }}>
            Total {summary.totalCaloriesBurned.toLocaleString()} kcal over {days}d
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: '#78847F', fontWeight: 500 }}>Avg Daily Steps</span>
            <Footprints size={17} color="#087F5B" />
          </div>
          <div className="tabular" style={{ fontSize: 25, fontWeight: 700, marginTop: 6 }}>
            {summary.avgSteps.toLocaleString()}
          </div>
          <div style={{ fontSize: 12, color: '#78847F', marginTop: 4 }}>
            Total {summary.totalSteps.toLocaleString()} steps
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: '#78847F', fontWeight: 500 }}>Active Minutes &amp; Distance</span>
            <MapPin size={17} color="#087F5B" />
          </div>
          <div className="tabular" style={{ fontSize: 25, fontWeight: 700, marginTop: 6 }}>
            {summary.avgActiveMinutes}m · {summary.totalDistanceKm} km
          </div>
          <div style={{ fontSize: 12, color: '#78847F', marginTop: 4 }}>
            Total {summary.totalActiveMinutes} active minutes
          </div>
        </div>
      </div>

      {/* 6 Charts covering Calories, Steps, Active Minutes, Distance, Heart Rate, Sleep */}
      <div className="grid grid-2" style={{ marginBottom: 22 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Calories Burned</h3>
              <p className="card-subtitle">Daily expenditure vs {goals?.dailyCalorieBurnGoal || 550} kcal target</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 235 }}>
            <ResponsiveContainer>
              <AreaChart data={chartLogs}>
                <defs>
                  <linearGradient id="calGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#087F5B" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#087F5B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECE9" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#78847F', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#78847F', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E7ECE9' }} />
                <ReferenceLine y={goals?.dailyCalorieBurnGoal || 550} stroke="#087F5B" strokeDasharray="4 4" />
                <Area type="monotone" dataKey="calories" name="Calories" stroke="#087F5B" strokeWidth={2.2} fill="url(#calGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Daily Steps</h3>
              <p className="card-subtitle">Target line at {(goals?.dailyStepsGoal || 9000).toLocaleString()} steps</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 235 }}>
            <ResponsiveContainer>
              <BarChart data={chartLogs}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECE9" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#78847F', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#78847F', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E7ECE9' }} />
                <ReferenceLine y={goals?.dailyStepsGoal || 9000} stroke="#087F5B" strokeDasharray="4 4" />
                <Bar dataKey="steps" name="Steps" fill="#087F5B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Active Minutes</h3>
              <p className="card-subtitle">Moderate-to-vigorous movement duration</p>
            </div>
            <Clock size={17} color="#087F5B" />
          </div>
          <div style={{ width: '100%', height: 235 }}>
            <ResponsiveContainer>
              <BarChart data={chartLogs}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECE9" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#78847F', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#78847F', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E7ECE9' }} />
                <Bar dataKey="activeMinutes" name="Active Min" fill="#0CA678" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Distance Covered (km)</h3>
              <p className="card-subtitle">Walking, running, and session mileage</p>
            </div>
            <MapPin size={17} color="#087F5B" />
          </div>
          <div style={{ width: '100%', height: 235 }}>
            <ResponsiveContainer>
              <LineChart data={chartLogs}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECE9" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#78847F', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#78847F', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E7ECE9' }} />
                <Line type="monotone" dataKey="distanceKm" name="Distance (km)" stroke="#087F5B" strokeWidth={2.3} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Heart Rate Profile (bpm)</h3>
              <p className="card-subtitle">Resting vs daily average vs session peak</p>
            </div>
            <HeartPulse size={17} color="#087F5B" />
          </div>
          <div style={{ width: '100%', height: 235 }}>
            <ResponsiveContainer>
              <LineChart data={chartLogs}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECE9" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#78847F', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#78847F', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E7ECE9' }} />
                <Line type="monotone" dataKey="hrPeak" name="Peak HR" stroke="#2F9E44" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="hrAvg" name="Avg HR" stroke="#087F5B" strokeWidth={2.3} dot={false} />
                <Line type="monotone" dataKey="hrResting" name="Resting HR" stroke="#78847F" strokeWidth={1.8} strokeDasharray="4 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Sleep Duration (hours)</h3>
              <p className="card-subtitle">Avg {summary.avgSleepHours} hrs/night vs {goals?.dailySleepGoalHours || 7.5}h target</p>
            </div>
            <Moon size={17} color="#087F5B" />
          </div>
          <div style={{ width: '100%', height: 235 }}>
            <ResponsiveContainer>
              <AreaChart data={chartLogs}>
                <defs>
                  <linearGradient id="sleepGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0CA678" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#0CA678" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECE9" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#78847F', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[4, 10]} tick={{ fill: '#78847F', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E7ECE9' }} />
                <ReferenceLine y={goals?.dailySleepGoalHours || 7.5} stroke="#087F5B" strokeDasharray="4 4" />
                <Area type="monotone" dataKey="sleepHours" name="Sleep (hrs)" stroke="#087F5B" strokeWidth={2.2} fill="url(#sleepGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Telemetry Table with Explicit Source Labels */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Daily Telemetry Log</h3>
            <p className="card-subtitle">Clearly distinguishes simulated wearable demos from your logged entries</p>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Calories</th>
                <th>Steps</th>
                <th>Active Min</th>
                <th>Distance</th>
                <th>Avg / Rest HR</th>
                <th>Sleep</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {[...logs].reverse().slice(0, 12).map((l) => (
                <tr key={l._id}>
                  <td className="tabular">{l.date}</td>
                  <td className="tabular">{l.caloriesBurned} kcal</td>
                  <td className="tabular">{l.steps.toLocaleString()}</td>
                  <td className="tabular">{l.activeMinutes} min</td>
                  <td className="tabular">{l.distanceKm} km</td>
                  <td className="tabular">
                    {l.heartRateAvg} / {l.heartRateResting} bpm
                  </td>
                  <td className="tabular">
                    {l.sleepHours}h ({l.sleepQuality})
                  </td>
                  <td>
                    <SimulatedBadge isSimulated={l.isSimulated} label={l.sourceLabel} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Biometrics for Date"
        subtitle="Creates or updates a User Logged record in MongoDB"
      >
        <form onSubmit={handleSaveDay} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="grid grid-2" style={{ gap: 10 }}>
            <div className="field">
              <label className="label">Date</label>
              <input
                type="date"
                className="input"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label className="label">Calories Burned</label>
              <input
                type="number"
                className="input"
                value={form.caloriesBurned}
                onChange={(e) => setForm({ ...form, caloriesBurned: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label className="label">Steps</label>
              <input
                type="number"
                className="input"
                value={form.steps}
                onChange={(e) => setForm({ ...form, steps: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label className="label">Active Minutes</label>
              <input
                type="number"
                className="input"
                value={form.activeMinutes}
                onChange={(e) => setForm({ ...form, activeMinutes: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label className="label">Distance (km)</label>
              <input
                type="number"
                step="0.1"
                className="input"
                value={form.distanceKm}
                onChange={(e) => setForm({ ...form, distanceKm: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Avg Heart Rate</label>
              <input
                type="number"
                className="input"
                value={form.heartRateAvg}
                onChange={(e) => setForm({ ...form, heartRateAvg: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Peak Heart Rate</label>
              <input
                type="number"
                className="input"
                value={form.heartRatePeak}
                onChange={(e) => setForm({ ...form, heartRatePeak: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Sleep (hrs)</label>
              <input
                type="number"
                step="0.1"
                className="input"
                value={form.sleepHours}
                onChange={(e) => setForm({ ...form, sleepHours: e.target.value })}
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Biometrics
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
