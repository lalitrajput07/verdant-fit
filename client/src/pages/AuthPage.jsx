import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Leaf, ArrowRight, KeyRound, ShieldCheck, CheckCircle2, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';

export default function AuthPage() {
  const { user, login, signup } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const initialMode =
    location.pathname === '/signup'
      ? 'signup'
      : location.pathname === '/forgot-password'
      ? 'forgot'
      : 'login';

  const [mode, setMode] = useState(initialMode); // 'login' | 'signup' | 'forgot'
  const [recoveryStep, setRecoveryStep] = useState(1); // 1: request code, 2: enter code + new password
  const [simulatedCodeNotice, setSimulatedCodeNotice] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    rememberMe: true,
    heightCm: 172,
    currentWeightKg: 72,
    targetWeightKg: 68,
    primaryGoal: 'Maintain & Tone',
    recoveryCode: '',
    newPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    if (location.pathname === '/signup') setMode('signup');
    else if (location.pathname === '/forgot-password') setMode('forgot');
    else setMode('login');
    setErrors({});
    setServerError('');
  }, [location.pathname]);

  const switchMode = (nextMode) => {
    setErrors({});
    setServerError('');
    setSimulatedCodeNotice('');
    setRecoveryStep(1);
    if (nextMode === 'signup') navigate('/signup');
    else if (nextMode === 'forgot') navigate('/forgot-password');
    else navigate('/login');
  };

  const validate = () => {
    const e = {};
    const emailRegex = /^\S+@\S+\.\S+$/;

    if (!form.email.trim() || !emailRegex.test(form.email.trim())) {
      e.email = 'Please enter a valid email address.';
    }

    if (mode === 'login') {
      if (!form.password || form.password.length < 6) {
        e.password = 'Password must be at least 6 characters.';
      }
    }

    if (mode === 'signup') {
      if (!form.name.trim() || form.name.trim().length < 2) {
        e.name = 'Full name must be at least 2 characters.';
      }
      if (!form.password || form.password.length < 6) {
        e.password = 'Password must be at least 6 characters.';
      }
      if (form.password !== form.confirmPassword) {
        e.confirmPassword = 'Passwords do not match.';
      }
    }

    if (mode === 'forgot' && recoveryStep === 2) {
      if (!form.recoveryCode.trim()) {
        e.recoveryCode = 'Enter the 6-digit recovery code.';
      }
      if (!form.newPassword || form.newPassword.length < 6) {
        e.newPassword = 'New password must be at least 6 characters.';
      }
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({
          email: form.email.trim(),
          password: form.password,
          rememberMe: form.rememberMe,
        });
        showToast('Welcome back to VerdantFit!');
        navigate('/dashboard');
      } else if (mode === 'signup') {
        await signup({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          rememberMe: form.rememberMe,
          heightCm: form.heightCm,
          currentWeightKg: form.currentWeightKg,
          targetWeightKg: form.targetWeightKg,
          primaryGoal: form.primaryGoal,
        });
        showToast('Account created! Your personalized dashboard is ready.');
        navigate('/dashboard');
      } else if (mode === 'forgot' && recoveryStep === 1) {
        const { data } = await api.post('/auth/forgot-password', { email: form.email.trim() });
        setSimulatedCodeNotice(data.simulatedRecoveryCode || '');
        setRecoveryStep(2);
        showToast('Recovery code generated.');
      } else if (mode === 'forgot' && recoveryStep === 2) {
        await api.post('/auth/reset-password', {
          email: form.email.trim(),
          code: form.recoveryCode.trim(),
          newPassword: form.newPassword,
        });
        showToast('Password updated! Sign in with your new password.');
        setForm((prev) => ({ ...prev, password: '', recoveryCode: '', newPassword: '' }));
        switchMode('login');
      }
    } catch (err) {
      setServerError(err.response?.data?.message || 'Unable to process request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoUser = async () => {
    setServerError('');
    setSubmitting(true);
    try {
      await login({
        email: 'arjun@verdantfit.in',
        password: 'Password123',
        rememberMe: true,
      });
      showToast('Signed in to demo athlete profile (Arjun Mehta)');
      navigate('/dashboard');
    } catch (err) {
      setServerError(err.response?.data?.message || 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="brand-mark">
            <Leaf size={20} />
          </div>
          <div>
            <div style={{ fontSize: 19, fontWeight: 700, color: '#18211E' }}>VerdantFit</div>
            <div style={{ fontSize: 12, color: '#78847F' }}>Calm, Data-Driven Fitness Coaching</div>
          </div>
        </div>

        <div style={{ maxWidth: 460 }}>
          <span className="badge badge-emerald" style={{ marginBottom: 16 }}>
            Minimalist Health Operating System
          </span>
          <h1
            style={{
              fontSize: 38,
              lineHeight: 1.15,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              color: '#18211E',
              marginBottom: 18,
            }}
          >
            Train with clarity. Nourish with intention.
          </h1>
          <p style={{ color: '#78847F', fontSize: 15.5, marginBottom: 28 }}>
            Track workouts, Indian vegetarian & non-vegetarian macros, recovery biometrics, and 1-on-1 coaching feedback in one serene workspace.
          </p>

          <div style={{ display: 'grid', gap: 14 }}>
            {[
              'Interactive guided workouts with live rest & session timers',
              'Authentic Indian Veg & Non-Veg macro meal library',
              'Persistent MongoDB coaching threads, bookings & feedback rules',
            ].map((item) => (
              <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: '#18211E' }}>
                <CheckCircle2 size={18} color="#087F5B" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ fontSize: 12, color: '#78847F', display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={16} color="#087F5B" />
          <span>Encrypted JWT sessions with optional 30-day Remember Me persistence</span>
        </div>
      </div>

      <div className="auth-form-wrap">
        <div className="auth-card fade-in">
          <div style={{ marginBottom: 24 }}>
            <div className="segmented" style={{ width: '100%', marginBottom: 20 }}>
              <button
                type="button"
                className={mode === 'login' ? 'active' : ''}
                style={{ flex: 1 }}
                onClick={() => switchMode('login')}
              >
                Sign In
              </button>
              <button
                type="button"
                className={mode === 'signup' ? 'active' : ''}
                style={{ flex: 1 }}
                onClick={() => switchMode('signup')}
              >
                Create Account
              </button>
              <button
                type="button"
                className={mode === 'forgot' ? 'active' : ''}
                style={{ flex: 1 }}
                onClick={() => switchMode('forgot')}
              >
                Recover
              </button>
            </div>

            <h2 style={{ fontSize: 22, fontWeight: 700, color: '#18211E' }}>
              {mode === 'login' && 'Welcome back'}
              {mode === 'signup' && 'Start your journey'}
              {mode === 'forgot' && 'Password recovery'}
            </h2>
            <p style={{ fontSize: 13.5, color: '#78847F', marginTop: 4 }}>
              {mode === 'login' && 'Access your personal training, nutrition, and coach workspace.'}
              {mode === 'signup' && 'Personalize your goals, BMI baseline, and daily targets.'}
              {mode === 'forgot' && 'Generate a 6-digit recovery code to reset your password safely.'}
            </p>
          </div>

          {serverError && (
            <div
              style={{
                background: '#FFF5F5',
                border: '1px solid #FAD2D2',
                color: '#C92A2A',
                padding: '10px 13px',
                borderRadius: 10,
                fontSize: 13,
                marginBottom: 16,
              }}
            >
              {serverError}
            </div>
          )}

          {simulatedCodeNotice && mode === 'forgot' && (
            <div
              style={{
                background: '#DDF5EA',
                border: '1px solid #b9e8d3',
                color: '#06684A',
                padding: '12px 14px',
                borderRadius: 10,
                fontSize: 13,
                marginBottom: 16,
              }}
            >
              <strong>Simulated Email Delivery:</strong> Your 6-digit recovery code is{' '}
              <code className="tabular" style={{ fontWeight: 700, fontSize: 15 }}>
                {simulatedCodeNotice}
              </code>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }} noValidate>
            {mode === 'signup' && (
              <div className="field">
                <label className="label" htmlFor="auth-name">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  className={`input ${errors.name ? 'input-error' : ''}`}
                  placeholder="Riya Sharma"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                {errors.name && <span className="error-text">{errors.name}</span>}
              </div>
            )}

            <div className="field">
              <label className="label" htmlFor="auth-email">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                className={`input ${errors.email ? 'input-error' : ''}`}
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              {errors.email && <span className="error-text">{errors.email}</span>}
            </div>

            {mode !== 'forgot' && (
              <div className="field">
                <label className="label" htmlFor="auth-password">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  className={`input ${errors.password ? 'input-error' : ''}`}
                  placeholder="At least 6 characters"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                {errors.password && <span className="error-text">{errors.password}</span>}
              </div>
            )}

            {mode === 'signup' && (
              <>
                <div className="field">
                  <label className="label" htmlFor="auth-confirm">
                    Confirm Password
                  </label>
                  <input
                    id="auth-confirm"
                    type="password"
                    className={`input ${errors.confirmPassword ? 'input-error' : ''}`}
                    placeholder="Re-enter password"
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  />
                  {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
                </div>

                <div className="grid grid-2" style={{ gap: 10 }}>
                  <div className="field">
                    <label className="label" htmlFor="auth-height">
                      Height (cm)
                    </label>
                    <input
                      id="auth-height"
                      type="number"
                      className="input"
                      value={form.heightCm}
                      onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="auth-weight">
                      Current Weight (kg)
                    </label>
                    <input
                      id="auth-weight"
                      type="number"
                      step="0.1"
                      className="input"
                      value={form.currentWeightKg}
                      onChange={(e) => setForm({ ...form, currentWeightKg: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-2" style={{ gap: 10 }}>
                  <div className="field">
                    <label className="label" htmlFor="auth-target-w">
                      Target Weight (kg)
                    </label>
                    <input
                      id="auth-target-w"
                      type="number"
                      step="0.1"
                      className="input"
                      value={form.targetWeightKg}
                      onChange={(e) => setForm({ ...form, targetWeightKg: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="auth-goal">
                      Primary Goal
                    </label>
                    <select
                      id="auth-goal"
                      className="select"
                      value={form.primaryGoal}
                      onChange={(e) => setForm({ ...form, primaryGoal: e.target.value })}
                    >
                      <option value="Maintain & Tone">Maintain & Tone</option>
                      <option value="Lose Weight">Lose Weight</option>
                      <option value="Build Muscle">Build Muscle</option>
                      <option value="Improve Endurance">Improve Endurance</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            {mode === 'forgot' && recoveryStep === 2 && (
              <>
                <div className="field">
                  <label className="label" htmlFor="auth-code">
                    6-Digit Recovery Code
                  </label>
                  <input
                    id="auth-code"
                    className={`input tabular ${errors.recoveryCode ? 'input-error' : ''}`}
                    placeholder="123456"
                    value={form.recoveryCode}
                    onChange={(e) => setForm({ ...form, recoveryCode: e.target.value })}
                  />
                  {errors.recoveryCode && <span className="error-text">{errors.recoveryCode}</span>}
                </div>
                <div className="field">
                  <label className="label" htmlFor="auth-new-pw">
                    New Password
                  </label>
                  <input
                    id="auth-new-pw"
                    type="password"
                    className={`input ${errors.newPassword ? 'input-error' : ''}`}
                    placeholder="Minimum 6 characters"
                    value={form.newPassword}
                    onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                  />
                  {errors.newPassword && <span className="error-text">{errors.newPassword}</span>}
                </div>
              </>
            )}

            {mode !== 'forgot' && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', color: '#18211E' }}>
                  <input
                    type="checkbox"
                    checked={form.rememberMe}
                    onChange={(e) => setForm({ ...form, rememberMe: e.target.checked })}
                    style={{ accentColor: '#087F5B', width: 15, height: 15 }}
                  />
                  <span>Remember me (30 days)</span>
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#087F5B',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Forgot password?
                  </button>
                )}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: 4 }}>
              {submitting ? (
                'Please wait...'
              ) : mode === 'login' ? (
                <>
                  <span>Sign In</span>
                  <ArrowRight size={16} />
                </>
              ) : mode === 'signup' ? (
                <>
                  <span>Create Account</span>
                  <ArrowRight size={16} />
                </>
              ) : recoveryStep === 1 ? (
                <>
                  <KeyRound size={16} />
                  <span>Send Recovery Code</span>
                </>
              ) : (
                <>
                  <KeyRound size={16} />
                  <span>Reset Password</span>
                </>
              )}
            </button>
          </form>

          {mode === 'login' && (
            <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid #E7ECE9' }}>
              <button
                type="button"
                className="btn btn-soft"
                style={{ width: '100%' }}
                onClick={fillDemoUser}
                disabled={submitting}
              >
                <Sparkles size={16} />
                <span>Sign In with Demo Account (Arjun Mehta)</span>
              </button>
              <p style={{ fontSize: 11.5, color: '#78847F', textAlign: 'center', marginTop: 8 }}>
                Demo: arjun@verdantfit.in / Password123
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
