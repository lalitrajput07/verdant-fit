import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Clock, Flame, Bookmark, Plus, ArrowRight } from 'lucide-react';
import Layout from '../components/Layout.jsx';
import Modal from '../components/Modal.jsx';
import LoadingBlock from '../components/LoadingBlock.jsx';
import { DifficultyBadge } from '../components/Badge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';

const DIFFICULTIES = ['All', 'Beginner', 'Intermediate', 'Advanced'];
const CATEGORIES = ['All', 'Strength', 'Cardio', 'HIIT', 'Yoga & Mobility', 'Core'];

export default function WorkoutPlansPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [difficulty, setDifficulty] = useState('All');
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [customForm, setCustomForm] = useState({
    title: '',
    description: '',
    difficulty: 'Intermediate',
    category: 'Strength',
    durationMinutes: 35,
    estimatedCalories: 280,
    targetMuscles: 'Full Body, Core',
    exerciseName: 'Dumbbell Thrusters',
    sets: 3,
    reps: '12 reps',
    restSeconds: 45,
  });

  const fetchPlans = async () => {
    try {
      const { data } = await api.get('/workouts', {
        params: {
          difficulty,
          category,
          search,
          bookmarked: onlyBookmarked ? 'true' : undefined,
        },
      });
      setPlans(data.plans);
    } catch {
      showToast('Failed to load workout plans', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchPlans, 150);
    return () => clearTimeout(t);
  }, [difficulty, category, search, onlyBookmarked]);

  const handleBookmark = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const { data } = await api.post(`/workouts/${id}/bookmark`);
      setPlans((prev) => prev.map((p) => (p._id === id ? data.plan : p)));
      showToast(data.bookmarked ? 'Workout saved to bookmarks' : 'Removed from bookmarks');
    } catch {
      showToast('Could not update bookmark', 'error');
    }
  };

  const handleCreateCustom = async (e) => {
    e.preventDefault();
    try {
      await api.post('/workouts', {
        title: customForm.title,
        description: customForm.description,
        difficulty: customForm.difficulty,
        category: customForm.category,
        durationMinutes: Number(customForm.durationMinutes),
        estimatedCalories: Number(customForm.estimatedCalories),
        targetMuscles: customForm.targetMuscles
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        exercises: [
          {
            name: customForm.exerciseName,
            muscleGroup: customForm.targetMuscles || 'Full Body',
            sets: Number(customForm.sets),
            reps: customForm.reps,
            restSeconds: Number(customForm.restSeconds),
            durationSeconds: 45,
            image: '/images/exercises/squat-strength.svg',
            instructions: ['Keep core engaged, maintain steady tempo, and breathe through each repetition.'],
          },
        ],
      });
      showToast('Custom workout plan created!');
      setCreateOpen(false);
      setCustomForm({ ...customForm, title: '', description: '' });
      fetchPlans();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create workout plan', 'error');
    }
  };

  return (
    <Layout title="Workout Plans" subtitle="Structured programs filtered by level and training style">
      <div className="page-header">
        <div>
          <h1 className="page-title">Workout Plans</h1>
          <p className="page-subtitle">
            Browse guided sessions or craft your own custom workout routine.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus size={16} />
          <span>Create Custom Plan</span>
        </button>
      </div>

      {/* Filters & Search Bar */}
      <div className="card" style={{ marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: 420 }}>
            <Search
              size={16}
              color="#78847F"
              style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              className="input"
              style={{ paddingLeft: 38 }}
              placeholder="Search workouts, muscles, or exercises..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            type="button"
            className={`chip ${onlyBookmarked ? 'active' : ''}`}
            onClick={() => setOnlyBookmarked((v) => !v)}
          >
            <Bookmark size={14} style={{ marginRight: 5, verticalAlign: 'middle' }} />
            Saved Only
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#78847F', marginBottom: 6 }}>
              Difficulty
            </div>
            <div className="chip-group">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`chip ${difficulty === d ? 'active' : ''}`}
                  onClick={() => setDifficulty(d)}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#78847F', marginBottom: 6 }}>
              Category
            </div>
            <div className="chip-group">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`chip ${category === c ? 'active' : ''}`}
                  onClick={() => setCategory(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingBlock text="Loading workout plans..." />
      ) : plans.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <h3 style={{ marginBottom: 6 }}>No workouts match your filters</h3>
          <p style={{ color: '#78847F', fontSize: 14, marginBottom: 16 }}>
            Try clearing your search or switching difficulty/category filters.
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setDifficulty('All');
              setCategory('All');
              setSearch('');
              setOnlyBookmarked(false);
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-3">
          {plans.map((plan) => {
            const isSaved = (plan.bookmarkedBy || []).some((id) => id === user?._id);
            return (
              <Link
                key={plan._id}
                to={`/workouts/${plan._id}`}
                className="card card-interactive"
                style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: 18 }}
              >
                <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', background: '#F7F9F8' }}>
                  <img
                    src={plan.coverImage}
                    alt={plan.title}
                    style={{ width: '100%', height: 155, objectFit: 'contain', display: 'block' }}
                  />
                  <button
                    type="button"
                    onClick={(e) => handleBookmark(e, plan._id)}
                    aria-label="Toggle bookmark"
                    style={{
                      position: 'absolute',
                      top: 10,
                      right: 10,
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      border: '1px solid #E7ECE9',
                      background: isSaved ? '#087F5B' : '#FFFFFF',
                      color: isSaved ? '#FFFFFF' : '#78847F',
                      display: 'grid',
                      placeItems: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <Bookmark size={15} fill={isSaved ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span className="badge badge-muted">{plan.category}</span>
                  <DifficultyBadge level={plan.difficulty} />
                </div>

                <div>
                  <h3 style={{ fontSize: 17, fontWeight: 700, color: '#18211E', marginBottom: 6 }}>{plan.title}</h3>
                  <p style={{ fontSize: 13.5, color: '#78847F', lineHeight: 1.5 }}>{plan.description}</p>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(plan.targetMuscles || []).slice(0, 3).map((m) => (
                    <span key={m} style={{ fontSize: 11.5, color: '#087F5B', background: '#DDF5EA', padding: '3px 8px', borderRadius: 6, fontWeight: 600 }}>
                      {m}
                    </span>
                  ))}
                </div>

                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: 12,
                    borderTop: '1px solid #E7ECE9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: 13,
                    color: '#78847F',
                  }}
                >
                  <div style={{ display: 'flex', gap: 14 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Clock size={14} color="#087F5B" />
                      {plan.durationMinutes} min
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Flame size={14} color="#087F5B" />
                      {plan.estimatedCalories} kcal
                    </span>
                  </div>
                  <span style={{ color: '#087F5B', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    Start <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Custom Workout Plan"
        subtitle="Saved personally to your account in MongoDB"
      >
        <form onSubmit={handleCreateCustom} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          <div className="field">
            <label className="label">Workout Title</label>
            <input
              className="input"
              required
              placeholder="Evening Kettlebell & Core"
              value={customForm.title}
              onChange={(e) => setCustomForm({ ...customForm, title: e.target.value })}
            />
          </div>
          <div className="field">
            <label className="label">Description</label>
            <textarea
              className="textarea"
              rows={2}
              required
              placeholder="Short conditioning circuit..."
              value={customForm.description}
              onChange={(e) => setCustomForm({ ...customForm, description: e.target.value })}
            />
          </div>
          <div className="grid grid-2" style={{ gap: 10 }}>
            <div className="field">
              <label className="label">Difficulty</label>
              <select
                className="select"
                value={customForm.difficulty}
                onChange={(e) => setCustomForm({ ...customForm, difficulty: e.target.value })}
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div className="field">
              <label className="label">Category</label>
              <select
                className="select"
                value={customForm.category}
                onChange={(e) => setCustomForm({ ...customForm, category: e.target.value })}
              >
                <option value="Strength">Strength</option>
                <option value="Cardio">Cardio</option>
                <option value="HIIT">HIIT</option>
                <option value="Yoga & Mobility">Yoga & Mobility</option>
                <option value="Core">Core</option>
              </select>
            </div>
            <div className="field">
              <label className="label">Duration (min)</label>
              <input
                type="number"
                className="input"
                value={customForm.durationMinutes}
                onChange={(e) => setCustomForm({ ...customForm, durationMinutes: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Est. Calories</label>
              <input
                type="number"
                className="input"
                value={customForm.estimatedCalories}
                onChange={(e) => setCustomForm({ ...customForm, estimatedCalories: e.target.value })}
              />
            </div>
          </div>
          <div className="field">
            <label className="label">Starter Exercise Name</label>
            <input
              className="input"
              required
              value={customForm.exerciseName}
              onChange={(e) => setCustomForm({ ...customForm, exerciseName: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Create Plan
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
