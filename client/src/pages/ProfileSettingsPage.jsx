import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, KeyRound, Bell, LogOut, RefreshCw } from 'lucide-react';
import Layout from '../components/Layout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';

export default function ProfileSettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [profile, setProfile] = useState({
    age: 28,
    gender: 'Prefer not to say',
    heightCm: 172,
    currentWeightKg: 72,
    location: '',
    bio: '',
  });
  const [goals, setGoals] = useState({
    primaryGoal: 'Maintain & Tone',
    activityLevel: 'Moderately Active',
    targetWeightKg: 68,
    dailyCalorieBurnGoal: 550,
    dailyCalorieIntakeGoal: 2100,
    dailyStepsGoal: 9000,
    dailyActiveMinutesGoal: 45,
    dailySleepGoalHours: 7.5,
    dailyWaterGoalMl: 2500,
    weeklyWorkoutsGoal: 5,
    macroTargets: { proteinG: 130, carbsG: 220, fatsG: 65 },
  });
  const [notifications, setNotifications] = useState({
    workoutReminders: true,
    hydrationNudges: true,
    coachMessages: true,
    weeklyDigest: true,
    recoveryAlerts: true,
  });

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmNew: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      if (user.profile) setProfile({ ...profile, ...user.profile });
      if (user.goals) {
        setGoals({
          ...goals,
          ...user.goals,
          macroTargets: { ...goals.macroTargets, ...(user.goals.macroTargets || {}) },
        });
      }
      if (user.notifications) setNotifications({ ...notifications, ...user.notifications });
    }
  }, [user]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/profile', {
        name,
        profile,
        goals,
        notifications,
      });
      setUser(data.user);
      showToast('Profile, goals & notification preferences saved!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 6) {
      return showToast('New password must be at least 6 characters', 'error');
    }
    if (pwForm.newPassword !== pwForm.confirmNew) {
      return showToast('New passwords do not match', 'error');
    }
    setSavingPw(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      showToast('Password updated successfully!');
      setPwForm({ currentPassword: '', newPassword: '', confirmNew: '' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Password change failed', 'error');
    } finally {
      setSavingPw(false);
    }
  };

  const handleRefreshDemo = async () => {
    try {
      await api.post('/profile/reseed-demo');
      showToast('Simulated wearable baseline refreshed.');
    } catch {
      showToast('Could not refresh demo baseline', 'error');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <Layout title="Profile & Settings" subtitle="Personal metrics, fitness targets, security & notifications">
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile &amp; Settings</h1>
          <p className="page-subtitle">
            Manage personal details, macro/activity targets, security credentials, and alerts.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={handleRefreshDemo}>
            <RefreshCw size={15} />
            <span>Reset Simulated Baseline</span>
          </button>
          <button type="button" className="btn btn-danger" onClick={handleLogout}>
            <LogOut size={15} />
            <span>Log Out</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSaveSettings}>
        <div className="grid grid-2" style={{ marginBottom: 22 }}>
          {/* Personal Information */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 className="card-title">Personal Information</h3>

            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label className="label">Full Name</label>
                <input
                  className="input"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="label">Email Address</label>
                <input className="input" disabled value={user?.email || ''} style={{ background: '#F7F9F8' }} />
              </div>
              <div className="field">
                <label className="label">Age</label>
                <input
                  type="number"
                  className="input"
                  value={profile.age}
                  onChange={(e) => setProfile({ ...profile, age: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="label">Gender</label>
                <select
                  className="select"
                  value={profile.gender}
                  onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Non-binary">Non-binary</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
              <div className="field">
                <label className="label">Height (cm)</label>
                <input
                  type="number"
                  className="input"
                  value={profile.heightCm}
                  onChange={(e) => setProfile({ ...profile, heightCm: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="label">Current Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  className="input"
                  value={profile.currentWeightKg}
                  onChange={(e) => setProfile({ ...profile, currentWeightKg: e.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label className="label">Location</label>
              <input
                className="input"
                value={profile.location}
                onChange={(e) => setProfile({ ...profile, location: e.target.value })}
              />
            </div>

            <div className="field">
              <label className="label">Athlete Bio</label>
              <textarea
                className="textarea"
                rows={2}
                value={profile.bio}
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              />
            </div>
          </div>

          {/* Fitness Goals */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 className="card-title">Fitness &amp; Nutrition Goals</h3>

            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label className="label">Primary Goal</label>
                <select
                  className="select"
                  value={goals.primaryGoal}
                  onChange={(e) => setGoals({ ...goals, primaryGoal: e.target.value })}
                >
                  <option value="Lose Weight">Lose Weight</option>
                  <option value="Build Muscle">Build Muscle</option>
                  <option value="Maintain & Tone">Maintain &amp; Tone</option>
                  <option value="Improve Endurance">Improve Endurance</option>
                </select>
              </div>
              <div className="field">
                <label className="label">Activity Level</label>
                <select
                  className="select"
                  value={goals.activityLevel}
                  onChange={(e) => setGoals({ ...goals, activityLevel: e.target.value })}
                >
                  <option value="Sedentary">Sedentary</option>
                  <option value="Lightly Active">Lightly Active</option>
                  <option value="Moderately Active">Moderately Active</option>
                  <option value="Very Active">Very Active</option>
                </select>
              </div>
              <div className="field">
                <label className="label">Target Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  className="input"
                  value={goals.targetWeightKg}
                  onChange={(e) => setGoals({ ...goals, targetWeightKg: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="label">Daily Steps Goal</label>
                <input
                  type="number"
                  className="input"
                  value={goals.dailyStepsGoal}
                  onChange={(e) => setGoals({ ...goals, dailyStepsGoal: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="label">Daily Burn Goal (kcal)</label>
                <input
                  type="number"
                  className="input"
                  value={goals.dailyCalorieBurnGoal}
                  onChange={(e) => setGoals({ ...goals, dailyCalorieBurnGoal: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="label">Daily Calorie Intake (kcal)</label>
                <input
                  type="number"
                  className="input"
                  value={goals.dailyCalorieIntakeGoal}
                  onChange={(e) => setGoals({ ...goals, dailyCalorieIntakeGoal: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="label">Daily Water Goal (ml)</label>
                <input
                  type="number"
                  className="input"
                  value={goals.dailyWaterGoalMl}
                  onChange={(e) => setGoals({ ...goals, dailyWaterGoalMl: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="label">Sleep Target (hrs)</label>
                <input
                  type="number"
                  step="0.5"
                  className="input"
                  value={goals.dailySleepGoalHours}
                  onChange={(e) => setGoals({ ...goals, dailySleepGoalHours: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-3" style={{ gap: 10 }}>
              <div className="field">
                <label className="label">Protein Target (g)</label>
                <input
                  type="number"
                  className="input"
                  value={goals.macroTargets.proteinG}
                  onChange={(e) =>
                    setGoals({
                      ...goals,
                      macroTargets: { ...goals.macroTargets, proteinG: Number(e.target.value) },
                    })
                  }
                />
              </div>
              <div className="field">
                <label className="label">Carbs Target (g)</label>
                <input
                  type="number"
                  className="input"
                  value={goals.macroTargets.carbsG}
                  onChange={(e) =>
                    setGoals({
                      ...goals,
                      macroTargets: { ...goals.macroTargets, carbsG: Number(e.target.value) },
                    })
                  }
                />
              </div>
              <div className="field">
                <label className="label">Fats Target (g)</label>
                <input
                  type="number"
                  className="input"
                  value={goals.macroTargets.fatsG}
                  onChange={(e) =>
                    setGoals({
                      ...goals,
                      macroTargets: { ...goals.macroTargets, fatsG: Number(e.target.value) },
                    })
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* Notification Preferences + Save Bar */}
        <div className="card" style={{ marginBottom: 22 }}>
          <div className="card-header">
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bell size={17} color="#087F5B" />
              <span>Notification Preferences</span>
            </h3>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              <Save size={16} />
              <span>{savingProfile ? 'Saving...' : 'Save Profile & Settings'}</span>
            </button>
          </div>

          <div className="grid grid-3" style={{ gap: 14 }}>
            {[
              { key: 'workoutReminders', title: 'Workout Reminders', desc: 'Daily training window prompts' },
              { key: 'hydrationNudges', title: 'Hydration Nudges', desc: 'Periodic water intake reminders' },
              { key: 'coachMessages', title: 'Coach Messages', desc: 'Session and trainer chat updates' },
              { key: 'weeklyDigest', title: 'Weekly Digest', desc: 'Sunday progress & streak summary' },
              { key: 'recoveryAlerts', title: 'Recovery Alerts', desc: 'High RPE & low sleep advisories' },
            ].map((item) => (
              <div
                key={item.key}
                style={{
                  padding: 14,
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
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{item.title}</div>
                  <div style={{ fontSize: 12, color: '#78847F' }}>{item.desc}</div>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={Boolean(notifications[item.key])}
                    onChange={(e) =>
                      setNotifications({ ...notifications, [item.key]: e.target.checked })
                    }
                  />
                  <span className="slider" />
                </label>
              </div>
            ))}
          </div>
        </div>
      </form>

      {/* Change Password */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <KeyRound size={17} color="#087F5B" />
            <span>Change Password</span>
          </h3>
        </div>
        <form
          onSubmit={handleChangePassword}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, alignItems: 'end' }}
        >
          <div className="field">
            <label className="label">Current Password</label>
            <input
              type="password"
              className="input"
              required
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
            />
          </div>
          <div className="field">
            <label className="label">New Password</label>
            <input
              type="password"
              className="input"
              required
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
            />
          </div>
          <div className="field">
            <label className="label">Confirm New Password</label>
            <input
              type="password"
              className="input"
              required
              value={pwForm.confirmNew}
              onChange={(e) => setPwForm({ ...pwForm, confirmNew: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={savingPw}>
            {savingPw ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </Layout>
  );
}
