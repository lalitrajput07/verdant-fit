import { useEffect, useState } from 'react';
import { Droplets, Plus, Pencil, Trash2, Flame } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import Layout from '../components/Layout.jsx';
import Modal from '../components/Modal.jsx';
import LoadingBlock from '../components/LoadingBlock.jsx';
import { DietBadge } from '../components/Badge.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];

const QUICK_INDIAN_FOODS = [
  { name: '2 Whole Boiled Eggs', mealType: 'Breakfast', dietType: 'Non-Vegetarian', serving: '2 eggs', calories: 155, proteinG: 13, carbsG: 1, fatsG: 11 },
  { name: 'Homemade Paneer Bhurji (100g)', mealType: 'Lunch', dietType: 'Vegetarian', serving: '1 bowl', calories: 280, proteinG: 18, carbsG: 6, fatsG: 20 },
  { name: '2 Whole-Wheat Phulkas', mealType: 'Dinner', dietType: 'Vegetarian', serving: '2 rotis', calories: 180, proteinG: 6, carbsG: 36, fatsG: 1 },
  { name: 'Whey / Sattu Protein Shake', mealType: 'Snack', dietType: 'Vegetarian', serving: '300 ml', calories: 165, proteinG: 24, carbsG: 12, fatsG: 2 },
];

export default function NutritionTrackerPage() {
  const { showToast } = useToast();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [foodForm, setFoodForm] = useState({
    name: '',
    mealType: 'Breakfast',
    dietType: 'Vegetarian',
    serving: '1 serving',
    calories: '',
    proteinG: '',
    carbsG: '',
    fatsG: '',
  });

  const loadNutrition = async (targetDate = date) => {
    setLoading(true);
    try {
      const res = await api.get('/nutrition', { params: { date: targetDate } });
      setData(res.data);
    } catch {
      showToast('Failed to load nutrition log', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNutrition(date);
  }, [date]);

  const handleWaterDelta = async (deltaMl) => {
    try {
      await api.put('/nutrition/water', { date, deltaMl });
      loadNutrition(date);
    } catch {
      showToast('Could not update water intake', 'error');
    }
  };

  const openAddModal = () => {
    setEditingEntry(null);
    setFoodForm({
      name: '',
      mealType: 'Breakfast',
      dietType: 'Vegetarian',
      serving: '1 serving',
      calories: '',
      proteinG: '',
      carbsG: '',
      fatsG: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (entry) => {
    setEditingEntry(entry);
    setFoodForm({
      name: entry.name,
      mealType: entry.mealType,
      dietType: entry.dietType || 'Vegetarian',
      serving: entry.serving || '1 serving',
      calories: entry.calories,
      proteinG: entry.proteinG,
      carbsG: entry.carbsG,
      fatsG: entry.fatsG,
    });
    setModalOpen(true);
  };

  const handleSaveFood = async (e) => {
    e.preventDefault();
    try {
      if (editingEntry) {
        await api.put(`/nutrition/food/${editingEntry._id}`, { ...foodForm, date });
        showToast('Food entry updated!');
      } else {
        await api.post('/nutrition/food', { ...foodForm, date });
        showToast('Food added to log!');
      }
      setModalOpen(false);
      loadNutrition(date);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not save food entry', 'error');
    }
  };

  const handleQuickAdd = async (preset) => {
    try {
      await api.post('/nutrition/food', { ...preset, date });
      showToast(`Logged ${preset.name}`);
      loadNutrition(date);
    } catch {
      showToast('Could not add food', 'error');
    }
  };

  const handleDeleteFood = async (entryId) => {
    try {
      await api.delete(`/nutrition/food/${entryId}`, { params: { date } });
      showToast('Food entry removed');
      loadNutrition(date);
    } catch {
      showToast('Failed to remove food item', 'error');
    }
  };

  if (loading || !data) {
    return (
      <Layout title="Nutrition Tracker" subtitle="Daily calories, macros, hydration & food logs">
        <LoadingBlock text="Loading daily nutrition..." />
      </Layout>
    );
  }

  const { log, totals, targets } = data;
  const entries = log.entries || [];
  const waterMl = log.waterMl || 0;

  const macroChartData = [
    { name: 'Protein (g)', Consumed: totals.proteinG, Target: targets.proteinG },
    { name: 'Carbs (g)', Consumed: totals.carbsG, Target: targets.carbsG },
    { name: 'Fats (g)', Consumed: totals.fatsG, Target: targets.fatsG },
  ];

  const renderProgress = (val, max) => Math.min(100, Math.round((val / (max || 1)) * 100));

  return (
    <Layout title="Nutrition Tracker" subtitle="Calories, macronutrients, hydration & daily food diary">
      <div className="page-header">
        <div>
          <h1 className="page-title">Nutrition Tracker</h1>
          <p className="page-subtitle">Track daily Indian meals, macros, and hydration balance.</p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <input
            type="date"
            className="input"
            style={{ width: 'auto' }}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <Plus size={16} />
            <span>Log Food</span>
          </button>
        </div>
      </div>

      {/* Macro Summary Cards */}
      <div className="grid grid-4" style={{ marginBottom: 22 }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: '#78847F', fontWeight: 500 }}>Calories</span>
            <Flame size={16} color="#087F5B" />
          </div>
          <div className="tabular" style={{ fontSize: 26, fontWeight: 700, marginTop: 4 }}>
            {totals.calories} <span style={{ fontSize: 13, fontWeight: 500, color: '#78847F' }}>/ {targets.calories} kcal</span>
          </div>
          <div className="progress-track" style={{ marginTop: 10 }}>
            <div className="progress-fill" style={{ width: `${renderProgress(totals.calories, targets.calories)}%` }} />
          </div>
        </div>

        <div className="card">
          <span style={{ fontSize: 13, color: '#78847F', fontWeight: 500 }}>Protein</span>
          <div className="tabular" style={{ fontSize: 26, fontWeight: 700, marginTop: 4, color: '#087F5B' }}>
            {totals.proteinG}g <span style={{ fontSize: 13, fontWeight: 500, color: '#78847F' }}>/ {targets.proteinG}g</span>
          </div>
          <div className="progress-track" style={{ marginTop: 10 }}>
            <div className="progress-fill" style={{ width: `${renderProgress(totals.proteinG, targets.proteinG)}%` }} />
          </div>
        </div>

        <div className="card">
          <span style={{ fontSize: 13, color: '#78847F', fontWeight: 500 }}>Carbohydrates</span>
          <div className="tabular" style={{ fontSize: 26, fontWeight: 700, marginTop: 4 }}>
            {totals.carbsG}g <span style={{ fontSize: 13, fontWeight: 500, color: '#78847F' }}>/ {targets.carbsG}g</span>
          </div>
          <div className="progress-track" style={{ marginTop: 10 }}>
            <div className="progress-fill" style={{ width: `${renderProgress(totals.carbsG, targets.carbsG)}%` }} />
          </div>
        </div>

        <div className="card">
          <span style={{ fontSize: 13, color: '#78847F', fontWeight: 500 }}>Healthy Fats</span>
          <div className="tabular" style={{ fontSize: 26, fontWeight: 700, marginTop: 4 }}>
            {totals.fatsG}g <span style={{ fontSize: 13, fontWeight: 500, color: '#78847F' }}>/ {targets.fatsG}g</span>
          </div>
          <div className="progress-track" style={{ marginTop: 10 }}>
            <div className="progress-fill" style={{ width: `${renderProgress(totals.fatsG, targets.fatsG)}%` }} />
          </div>
        </div>
      </div>

      {/* Hydration + Macro Chart */}
      <div className="grid grid-2" style={{ marginBottom: 22 }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Droplets size={18} color="#087F5B" />
                <span>Water Intake</span>
              </h3>
              <p className="card-subtitle">Stay hydrated for nutrient transport and recovery</p>
            </div>
            <span className="badge badge-emerald tabular">
              {renderProgress(waterMl, targets.waterMl)}% of goal
            </span>
          </div>

          <div>
            <div className="tabular" style={{ fontSize: 32, fontWeight: 700, color: '#18211E' }}>
              {waterMl} ml{' '}
              <span style={{ fontSize: 14, color: '#78847F', fontWeight: 500 }}>/ {targets.waterMl} ml</span>
            </div>
            <div className="progress-track" style={{ height: 11, marginTop: 10 }}>
              <div className="progress-fill" style={{ width: `${renderProgress(waterMl, targets.waterMl)}%` }} />
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className="btn btn-soft btn-sm" onClick={() => handleWaterDelta(250)}>
              + 250 ml (1 Glass)
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => handleWaterDelta(500)}>
              + 500 ml (Bottle)
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleWaterDelta(-250)}>
              - 250 ml
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Macros vs Daily Target</h3>
              <p className="card-subtitle">Grams logged against your customized nutrition profile</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 190 }}>
            <ResponsiveContainer>
              <BarChart data={macroChartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E7ECE9" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#78847F', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={85} tick={{ fill: '#18211E', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E7ECE9' }} />
                <Bar dataKey="Consumed" fill="#087F5B" radius={[0, 6, 6, 0]} barSize={14} />
                <Bar dataKey="Target" fill="#DDF5EA" radius={[0, 6, 6, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Quick Indian Add Bar */}
      <div className="card" style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>Quick-Log Indian Staples</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {QUICK_INDIAN_FOODS.map((item) => (
            <button
              key={item.name}
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleQuickAdd(item)}
            >
              <Plus size={14} color="#087F5B" />
              <span>
                {item.name} ({item.calories} kcal · {item.proteinG}g P)
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Food Management Grouped by Meal Type */}
      <div className="grid grid-2">
        {MEAL_TYPES.map((mealType) => {
          const items = entries.filter((e) => e.mealType === mealType);
          const mealCals = items.reduce((s, i) => s + (i.calories || 0), 0);
          return (
            <div key={mealType} className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">{mealType}</h3>
                  <p className="card-subtitle tabular">{mealCals} kcal logged</p>
                </div>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => {
                    setEditingEntry(null);
                    setFoodForm({
                      name: '',
                      mealType,
                      dietType: 'Vegetarian',
                      serving: '1 serving',
                      calories: '',
                      proteinG: '',
                      carbsG: '',
                      fatsG: '',
                    });
                    setModalOpen(true);
                  }}
                >
                  <Plus size={14} /> Add
                </button>
              </div>

              {items.length === 0 ? (
                <p style={{ fontSize: 13.5, color: '#78847F' }}>No items logged for {mealType} yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {items.map((item) => (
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
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</span>
                          {item.dietType && item.dietType !== 'Neutral' && <DietBadge type={item.dietType} />}
                        </div>
                        <div className="tabular" style={{ fontSize: 12, color: '#78847F', marginTop: 2 }}>
                          {item.serving} · {item.calories} kcal · P {item.proteinG}g · C {item.carbsG}g · F {item.fatsG}g
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => openEditModal(item)}
                          aria-label="Edit food"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleDeleteFood(item._id)}
                          aria-label="Delete food"
                        >
                          <Trash2 size={14} color="#C92A2A" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEntry ? 'Edit Food Entry' : 'Log Food Item'}
      >
        <form onSubmit={handleSaveFood} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          <div className="field">
            <label className="label">Food Name</label>
            <input
              className="input"
              required
              placeholder="e.g. Dal Tadka & 2 Phulkas"
              value={foodForm.name}
              onChange={(e) => setFoodForm({ ...foodForm, name: e.target.value })}
            />
          </div>
          <div className="grid grid-2" style={{ gap: 10 }}>
            <div className="field">
              <label className="label">Meal Slot</label>
              <select
                className="select"
                value={foodForm.mealType}
                onChange={(e) => setFoodForm({ ...foodForm, mealType: e.target.value })}
              >
                {MEAL_TYPES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="label">Diet Type</label>
              <select
                className="select"
                value={foodForm.dietType}
                onChange={(e) => setFoodForm({ ...foodForm, dietType: e.target.value })}
              >
                <option value="Vegetarian">Vegetarian</option>
                <option value="Non-Vegetarian">Non-Vegetarian</option>
                <option value="Neutral">Neutral</option>
              </select>
            </div>
            <div className="field">
              <label className="label">Serving Size</label>
              <input
                className="input"
                value={foodForm.serving}
                onChange={(e) => setFoodForm({ ...foodForm, serving: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Calories (kcal)</label>
              <input
                type="number"
                className="input"
                required
                value={foodForm.calories}
                onChange={(e) => setFoodForm({ ...foodForm, calories: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Protein (g)</label>
              <input
                type="number"
                className="input"
                value={foodForm.proteinG}
                onChange={(e) => setFoodForm({ ...foodForm, proteinG: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Carbs (g)</label>
              <input
                type="number"
                className="input"
                value={foodForm.carbsG}
                onChange={(e) => setFoodForm({ ...foodForm, carbsG: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Fats (g)</label>
              <input
                type="number"
                className="input"
                value={foodForm.fatsG}
                onChange={(e) => setFoodForm({ ...foodForm, fatsG: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {editingEntry ? 'Save Changes' : 'Add Food'}
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
