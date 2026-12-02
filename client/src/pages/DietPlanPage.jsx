import { useEffect, useState } from 'react';
import { Search, Clock, Plus, Leaf, Flame } from 'lucide-react';
import Layout from '../components/Layout.jsx';
import LoadingBlock from '../components/LoadingBlock.jsx';
import { DietBadge } from '../components/Badge.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';

const DIET_TYPES = ['All', 'Vegetarian', 'Non-Vegetarian'];
const SLOTS = ['All', 'Breakfast', 'Lunch', 'Evening Snack', 'Dinner'];
const GOALS = ['All', 'Fat Loss', 'Muscle Gain', 'Balanced'];

const mapMealSlotToTracker = (slot) => (slot === 'Evening Snack' ? 'Snack' : slot);

export default function DietPlanPage() {
  const { showToast } = useToast();
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dietType, setDietType] = useState('All');
  const [mealSlot, setMealSlot] = useState('All');
  const [goalTag, setGoalTag] = useState('All');
  const [search, setSearch] = useState('');
  const [addingId, setAddingId] = useState(null);

  const loadMeals = async () => {
    try {
      const { data } = await api.get('/diet-plan', {
        params: { dietType, mealSlot, goalTag, search },
      });
      setMeals(data.meals);
    } catch {
      showToast('Failed to load diet catalog', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadMeals, 120);
    return () => clearTimeout(t);
  }, [dietType, mealSlot, goalTag, search]);

  const handleAddToTracker = async (meal) => {
    setAddingId(meal._id);
    try {
      await api.post('/nutrition/food', {
        name: meal.name,
        mealType: mapMealSlotToTracker(meal.mealSlot),
        dietType: meal.dietType,
        serving: meal.servingSize,
        calories: meal.calories,
        proteinG: meal.proteinG,
        carbsG: meal.carbsG,
        fatsG: meal.fatsG,
      });
      showToast(`Added "${meal.name}" to today's Nutrition Tracker!`);
    } catch {
      showToast('Could not add meal to tracker', 'error');
    } finally {
      setAddingId(null);
    }
  };

  return (
    <Layout title="Indian Diet Plan" subtitle="Balanced vegetarian & non-vegetarian Indian meal blueprints">
      <div className="page-header">
        <div>
          <h1 className="page-title">Indian Diet Plan</h1>
          <p className="page-subtitle">
            Curated vegetarian and non-vegetarian Indian meals with complete macro profiles and instant logging.
          </p>
        </div>
        <span className="badge badge-emerald">
          <Leaf size={13} /> {meals.length} Meals Available
        </span>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 400 }}>
            <Search
              size={16}
              color="#78847F"
              style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              className="input"
              style={{ paddingLeft: 38 }}
              placeholder="Search paneer, dal, chicken, oats, fish..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="segmented">
            {DIET_TYPES.map((dt) => (
              <button
                key={dt}
                type="button"
                className={dietType === dt ? 'active' : ''}
                onClick={() => setDietType(dt)}
              >
                {dt}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#78847F', marginBottom: 6 }}>
              Meal Slot
            </div>
            <div className="chip-group">
              {SLOTS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`chip ${mealSlot === s ? 'active' : ''}`}
                  onClick={() => setMealSlot(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#78847F', marginBottom: 6 }}>
              Nutrition Focus
            </div>
            <div className="chip-group">
              {GOALS.map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`chip ${goalTag === g ? 'active' : ''}`}
                  onClick={() => setGoalTag(g)}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingBlock text="Loading Indian meal catalog..." />
      ) : meals.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <h3>No meals match these filters</h3>
          <p style={{ color: '#78847F', fontSize: 14, marginTop: 6 }}>
            Try selecting &quot;All&quot; for meal slot or diet preference.
          </p>
        </div>
      ) : (
        <div className="grid grid-2">
          {meals.map((meal) => (
            <div key={meal._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                  <DietBadge type={meal.dietType} />
                  <span className="badge badge-muted">{meal.mealSlot}</span>
                  <span className="badge badge-muted">{meal.goalTag}</span>
                </div>
                <span style={{ fontSize: 12, color: '#78847F', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={13} /> {meal.prepTimeMinutes}m
                </span>
              </div>

              <div>
                <h3 style={{ fontSize: 18, fontWeight: 700, color: '#18211E' }}>{meal.name}</h3>
                <div style={{ fontSize: 12.5, color: '#087F5B', fontWeight: 600, marginTop: 2 }}>
                  {meal.servingSize} · {meal.region}
                </div>
                <p style={{ fontSize: 13.5, color: '#78847F', marginTop: 8 }}>{meal.description}</p>
              </div>

              {/* Nutritional Breakdown Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(5, 1fr)',
                  gap: 8,
                  padding: '12px 10px',
                  background: '#F7F9F8',
                  borderRadius: 12,
                  border: '1px solid #E7ECE9',
                  textAlign: 'center',
                }}
              >
                <div>
                  <div className="tabular" style={{ fontWeight: 700, fontSize: 15, color: '#18211E' }}>
                    {meal.calories}
                  </div>
                  <div style={{ fontSize: 11, color: '#78847F' }}>kcal</div>
                </div>
                <div>
                  <div className="tabular" style={{ fontWeight: 700, fontSize: 15, color: '#087F5B' }}>
                    {meal.proteinG}g
                  </div>
                  <div style={{ fontSize: 11, color: '#78847F' }}>Protein</div>
                </div>
                <div>
                  <div className="tabular" style={{ fontWeight: 700, fontSize: 15 }}>
                    {meal.carbsG}g
                  </div>
                  <div style={{ fontSize: 11, color: '#78847F' }}>Carbs</div>
                </div>
                <div>
                  <div className="tabular" style={{ fontWeight: 700, fontSize: 15 }}>
                    {meal.fatsG}g
                  </div>
                  <div style={{ fontSize: 11, color: '#78847F' }}>Fats</div>
                </div>
                <div>
                  <div className="tabular" style={{ fontWeight: 700, fontSize: 15 }}>
                    {meal.fiberG}g
                  </div>
                  <div style={{ fontSize: 11, color: '#78847F' }}>Fiber</div>
                </div>
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#18211E', marginBottom: 4 }}>
                  Key Ingredients
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(meal.ingredients || []).map((ing) => (
                    <span
                      key={ing}
                      style={{
                        fontSize: 12,
                        color: '#78847F',
                        background: '#FFFFFF',
                        border: '1px solid #E7ECE9',
                        padding: '3px 8px',
                        borderRadius: 8,
                      }}
                    >
                      {ing}
                    </span>
                  ))}
                </div>
              </div>

              {meal.preparationNote && (
                <div style={{ fontSize: 12.5, color: '#78847F', fontStyle: 'italic' }}>
                  Tip: {meal.preparationNote}
                </div>
              )}

              <button
                type="button"
                className="btn btn-soft"
                style={{ marginTop: 'auto' }}
                onClick={() => handleAddToTracker(meal)}
                disabled={addingId === meal._id}
              >
                {addingId === meal._id ? (
                  'Adding...'
                ) : (
                  <>
                    <Plus size={16} />
                    <span>Add to Today&apos;s Nutrition Tracker</span>
                    <Flame size={14} />
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
