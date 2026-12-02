import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  Timer,
  CheckCircle2,
  Flame,
  Clock,
  History,
} from 'lucide-react';
import Layout from '../components/Layout.jsx';
import LoadingBlock from '../components/LoadingBlock.jsx';
import { DifficultyBadge } from '../components/Badge.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';

const formatMMSS = (sec) => {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
};

export default function WorkoutDetailsPage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [plan, setPlan] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  // Workout elapsed timer
  const [workoutRunning, setWorkoutRunning] = useState(false);
  const [workoutSeconds, setWorkoutSeconds] = useState(0);

  // Rest countdown timer
  const [restTarget, setRestTarget] = useState(45);
  const [restRemaining, setRestRemaining] = useState(45);
  const [restRunning, setRestRunning] = useState(false);

  // Checked sets: { "exerciseId-setIndex": true }
  const [completedSets, setCompletedSets] = useState({});
  const [rpe, setRpe] = useState(7);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const restIntervalRef = useRef(null);
  const workoutIntervalRef = useRef(null);

  const loadDetails = async () => {
    try {
      const { data } = await api.get(`/workouts/${id}`);
      setPlan(data.plan);
      setHistory(data.history || []);
      const firstRest = data.plan?.exercises?.[0]?.restSeconds || 45;
      setRestTarget(firstRest);
      setRestRemaining(firstRest);
    } catch {
      showToast('Failed to load workout details', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [id]);

  // Workout stopwatch tick
  useEffect(() => {
    if (!workoutRunning) return undefined;
    workoutIntervalRef.current = setInterval(() => {
      setWorkoutSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(workoutIntervalRef.current);
  }, [workoutRunning]);

  // Rest countdown tick
  useEffect(() => {
    if (!restRunning) return undefined;
    restIntervalRef.current = setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          showToast('Rest complete — ready for your next set!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(restIntervalRef.current);
  }, [restRunning, showToast]);

  const startRestTimer = (seconds) => {
    setRestTarget(seconds);
    setRestRemaining(seconds);
    setRestRunning(true);
  };

  const toggleSet = (exercise, setIdx) => {
    const key = `${exercise._id}-${setIdx}`;
    const willCheck = !completedSets[key];
    setCompletedSets((prev) => ({ ...prev, [key]: willCheck }));
    if (willCheck) {
      if (!workoutRunning) setWorkoutRunning(true);
      startRestTimer(exercise.restSeconds || 45);
    }
  };

  const handleCompleteWorkout = async (e) => {
    e.preventDefault();
    if (!plan) return;
    setSubmitting(true);
    try {
      const durationMinutes = Math.max(5, Math.round(workoutSeconds / 60) || plan.durationMinutes);
      const summarySets = (plan.exercises || []).map((ex) => {
        let count = 0;
        for (let i = 0; i < ex.sets; i += 1) {
          if (completedSets[`${ex._id}-${i}`]) count += 1;
        }
        return {
          exerciseName: ex.name,
          setsCompleted: count || ex.sets,
          repsCompleted: ex.reps,
        };
      });

      await api.post(`/workouts/${plan._id}/sessions`, {
        durationMinutes,
        caloriesBurned: plan.estimatedCalories,
        rpe: Number(rpe),
        notes,
        completedSets: summarySets,
      });

      setWorkoutRunning(false);
      setNotes('');
      showToast('Workout session logged to your history & activity rings!');
      loadDetails();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not log session', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Workout Details">
        <LoadingBlock text="Loading exercises and instructions..." />
      </Layout>
    );
  }

  if (!plan) {
    return (
      <Layout title="Workout Not Found">
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <p>This workout plan could not be found.</p>
          <Link to="/workouts" className="btn btn-primary" style={{ marginTop: 14 }}>
            Back to Workout Plans
          </Link>
        </div>
      </Layout>
    );
  }

  const totalSetsCount = (plan.exercises || []).reduce((sum, ex) => sum + ex.sets, 0);
  const checkedSetsCount = Object.values(completedSets).filter(Boolean).length;

  return (
    <Layout title={plan.title} subtitle={`${plan.category} · ${plan.difficulty}`}>
      <div style={{ marginBottom: 18 }}>
        <Link to="/workouts" className="btn btn-ghost btn-sm" style={{ paddingLeft: 4 }}>
          <ArrowLeft size={16} />
          <span>Back to Workout Plans</span>
        </Link>
      </div>

      {/* Header + Timers */}
      <div className="grid grid-dashboard" style={{ marginBottom: 24 }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <DifficultyBadge level={plan.difficulty} />
            <span className="badge badge-muted">{plan.category}</span>
            <span className="badge badge-emerald">
              <Clock size={12} /> {plan.durationMinutes} min
            </span>
            <span className="badge badge-emerald">
              <Flame size={12} /> {plan.estimatedCalories} kcal
            </span>
          </div>
          <h1 className="page-title">{plan.title}</h1>
          <p style={{ color: '#78847F', fontSize: 14.5 }}>{plan.description}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {(plan.equipment || []).map((eq) => (
              <span key={eq} className="badge badge-muted">
                Equipment: {eq}
              </span>
            ))}
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
              <span style={{ fontWeight: 600 }}>Session Set Progress</span>
              <span className="tabular" style={{ color: '#087F5B', fontWeight: 700 }}>
                {checkedSetsCount} / {totalSetsCount} sets completed
              </span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${totalSetsCount ? Math.round((checkedSetsCount / totalSetsCount) * 100) : 0}%` }}
              />
            </div>
          </div>
        </div>

        {/* Live Session + Rest Timers */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="card-title">Live Timers</h3>
            <Timer size={18} color="#087F5B" />
          </div>

          <div
            style={{
              padding: 16,
              borderRadius: 14,
              background: '#F7F9F8',
              border: '1px solid #E7ECE9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontSize: 12, color: '#78847F', fontWeight: 600 }}>Workout Elapsed</div>
              <div className="tabular" style={{ fontSize: 28, fontWeight: 700, color: '#18211E' }}>
                {formatMMSS(workoutSeconds)}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setWorkoutRunning((r) => !r)}
              >
                {workoutRunning ? <Pause size={15} /> : <Play size={15} />}
                <span>{workoutRunning ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setWorkoutRunning(false);
                  setWorkoutSeconds(0);
                }}
                aria-label="Reset workout timer"
              >
                <RotateCcw size={15} />
              </button>
            </div>
          </div>

          <div
            style={{
              padding: 16,
              borderRadius: 14,
              background: restRemaining === 0 ? '#DDF5EA' : '#FFFFFF',
              border: '1px solid #CBEAD9',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 12, color: '#087F5B', fontWeight: 600 }}>Rest Countdown</div>
                <div className="tabular" style={{ fontSize: 28, fontWeight: 700, color: '#18211E' }}>
                  {formatMMSS(restRemaining)}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => setRestRunning((r) => !r)}
                >
                  {restRunning ? <Pause size={15} /> : <Play size={15} />}
                  <span>{restRunning ? 'Pause' : 'Resume'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setRestRunning(false);
                    setRestRemaining(restTarget);
                  }}
                >
                  Reset
                </button>
              </div>
            </div>
            <div className="chip-group">
              {[20, 30, 45, 60, 90].map((sec) => (
                <button key={sec} type="button" className="chip" onClick={() => startRestTimer(sec)}>
                  {sec}s
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Exercises List */}
      <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 14 }}>
        Exercises ({plan.exercises?.length || 0})
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 28 }}>
        {(plan.exercises || []).map((ex, idx) => (
          <div
            key={ex._id || ex.name}
            className="card exercise-card-grid"
          >
            <div style={{ background: '#F7F9F8', borderRadius: 14, overflow: 'hidden', border: '1px solid #E7ECE9' }}>
              <img
                src={ex.image}
                alt={ex.name}
                style={{ width: '100%', height: 150, objectFit: 'contain', display: 'block' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#087F5B' }}>
                    EXERCISE {idx + 1} · {ex.muscleGroup}
                  </span>
                  <h3 style={{ fontSize: 18, fontWeight: 700, color: '#18211E' }}>{ex.name}</h3>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <span className="badge badge-emerald tabular">{ex.sets} Sets</span>
                  <span className="badge badge-muted tabular">{ex.reps}</span>
                  <button
                    type="button"
                    className="badge badge-muted"
                    style={{ cursor: 'pointer' }}
                    onClick={() => startRestTimer(ex.restSeconds || 45)}
                  >
                    Rest {ex.restSeconds}s ⏱
                  </button>
                </div>
              </div>

              <ol style={{ margin: 0, paddingLeft: 18, color: '#78847F', fontSize: 13.5, display: 'grid', gap: 4 }}>
                {(ex.instructions || []).map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: '#18211E' }}>Log Sets:</span>
                {Array.from({ length: ex.sets }).map((_, setIdx) => {
                  const active = Boolean(completedSets[`${ex._id}-${setIdx}`]);
                  return (
                    <button
                      key={setIdx}
                      type="button"
                      onClick={() => toggleSet(ex, setIdx)}
                      className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      <CheckCircle2 size={14} />
                      <span>Set {setIdx + 1}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Complete Workout Form & History */}
      <div className="grid grid-2">
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 6 }}>
            Finish &amp; Log Workout Session
          </h3>
          <p className="card-subtitle" style={{ marginBottom: 16 }}>
            Saves directly to MongoDB and updates your daily calories, active minutes, and streak.
          </p>
          <form onSubmit={handleCompleteWorkout} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label className="label">Perceived Effort (RPE: {rpe} / 10)</label>
              <input
                type="range"
                min="1"
                max="10"
                value={rpe}
                onChange={(e) => setRpe(e.target.value)}
                style={{ accentColor: '#087F5B' }}
              />
            </div>
            <div className="field">
              <label className="label">Session Notes</label>
              <textarea
                className="textarea"
                rows={2}
                placeholder="Felt strong on squats, steady breathing..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <CheckCircle2 size={16} />
              <span>{submitting ? 'Logging Session...' : 'Complete & Log Workout'}</span>
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <History size={17} color="#087F5B" />
              <span>Your History for This Plan</span>
            </h3>
          </div>
          {history.length === 0 ? (
            <p style={{ fontSize: 14, color: '#78847F' }}>
              No completed logs for this workout yet. Complete it once to track progression!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {history.map((item) => (
                <div
                  key={item._id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: '#F7F9F8',
                    border: '1px solid #E7ECE9',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      {item.date} · {item.durationMinutes} min
                    </div>
                    <div style={{ fontSize: 12.5, color: '#78847F' }}>
                      RPE {item.rpe}/10 {item.notes ? `— ${item.notes}` : ''}
                    </div>
                  </div>
                  <span className="badge badge-emerald tabular">{item.caloriesBurned} kcal</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
