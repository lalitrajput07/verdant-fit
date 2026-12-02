import { useEffect, useState } from 'react';
import {
  Star,
  CalendarCheck,
  Send,
  ShieldAlert,
  CheckCircle2,
  Plus,
  Trash2,
  SlidersHorizontal,
} from 'lucide-react';
import Layout from '../components/Layout.jsx';
import Modal from '../components/Modal.jsx';
import LoadingBlock from '../components/LoadingBlock.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';

const CONDITION_LABEL = { gt: '>', lt: '<', gte: '≥', lte: '≤' };
const METRIC_LABEL = {
  rpe: 'Workout RPE',
  heartRate: 'Peak Heart Rate (bpm)',
  sleepHours: 'Sleep (hrs)',
  proteinRatio: 'Protein Goal %',
  steps: 'Daily Steps',
  streak: 'Streak (days)',
};

export default function CoachPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedCoachId, setSelectedCoachId] = useState('');

  // Booking form
  const [bookingForm, setBookingForm] = useState({
    date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    timeSlot: '',
    focusArea: 'Form Review & Strength Progression',
    notes: '',
  });

  // Chat message
  const [messageText, setMessageText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  // New rule modal
  const [ruleModal, setRuleModal] = useState(false);
  const [ruleForm, setRuleForm] = useState({
    name: '',
    metric: 'rpe',
    condition: 'gte',
    threshold: 8,
    severity: 'advisory',
    guidance: '',
  });

  // Interactive check-in simulator
  const [checkin, setCheckin] = useState({
    rpe: 8,
    heartRate: 162,
    sleepHours: 6.8,
    proteinRatio: 92,
  });
  const [checkinResults, setCheckinResults] = useState(null);

  const loadCoachHub = async () => {
    try {
      const res = await api.get('/coach');
      setData(res.data);
      if (!selectedCoachId && res.data.coaches?.length) {
        const first = res.data.coaches[0];
        setSelectedCoachId(first._id);
        setBookingForm((prev) => ({
          ...prev,
          timeSlot: first.availabilitySlots?.[0] || '08:00 AM',
        }));
      }
    } catch {
      showToast('Failed to load coach hub', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoachHub();
  }, []);

  if (loading || !data) {
    return (
      <Layout title="Coach & Feedback" subtitle="Trainer profiles, bookings, messaging & exercise rules">
        <LoadingBlock text="Connecting with your coaching team..." />
      </Layout>
    );
  }

  const { coaches, bookings, messages, snapshot, evaluatedRules } = data;
  const activeCoach = coaches.find((c) => c._id === selectedCoachId) || coaches[0];
  const coachThread = messages.filter((m) => m.coach === activeCoach?._id);

  const handleSelectCoach = (coach) => {
    setSelectedCoachId(coach._id);
    setBookingForm((prev) => ({
      ...prev,
      timeSlot: coach.availabilitySlots?.[0] || '08:00 AM',
    }));
  };

  const handleBookSession = async (e) => {
    e.preventDefault();
    if (!activeCoach) return;
    try {
      await api.post('/coach/bookings', {
        coachId: activeCoach._id,
        ...bookingForm,
      });
      showToast(`Booked session with ${activeCoach.name}!`);
      setBookingForm((prev) => ({ ...prev, notes: '' }));
      loadCoachHub();
    } catch (err) {
      showToast(err.response?.data?.message || 'Booking failed', 'error');
    }
  };

  const handleBookingStatus = async (bookingId, status) => {
    try {
      await api.patch(`/coach/bookings/${bookingId}`, { status });
      showToast(`Booking marked ${status}`);
      loadCoachHub();
    } catch {
      showToast('Could not update booking', 'error');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !activeCoach) return;
    setSendingMsg(true);
    try {
      await api.post('/coach/messages', {
        coachId: activeCoach._id,
        text: messageText.trim(),
      });
      setMessageText('');
      loadCoachHub();
    } catch {
      showToast('Could not send message', 'error');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleCreateRule = async (e) => {
    e.preventDefault();
    try {
      await api.post('/coach/rules', ruleForm);
      showToast('Exercise feedback rule added!');
      setRuleModal(false);
      setRuleForm({
        name: '',
        metric: 'rpe',
        condition: 'gte',
        threshold: 8,
        severity: 'advisory',
        guidance: '',
      });
      loadCoachHub();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not create rule', 'error');
    }
  };

  const handleToggleRule = async (id) => {
    try {
      await api.patch(`/coach/rules/${id}/toggle`);
      loadCoachHub();
    } catch {
      showToast('Could not toggle rule', 'error');
    }
  };

  const handleDeleteRule = async (id) => {
    try {
      await api.delete(`/coach/rules/${id}`);
      showToast('Rule removed');
      loadCoachHub();
    } catch {
      showToast('Could not remove rule', 'error');
    }
  };

  const handleTestCheckin = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/coach/evaluate', {
        ...checkin,
        steps: snapshot.steps,
        streak: snapshot.streak,
      });
      setCheckinResults(res.data.results);
      showToast('Exercise feedback rules evaluated!');
    } catch {
      showToast('Evaluation failed', 'error');
    }
  };

  return (
    <Layout title="Coach & Feedback" subtitle="1-on-1 trainers, session scheduling, messaging & automated feedback rules">
      <div className="page-header">
        <div>
          <h1 className="page-title">Coach &amp; Exercise Feedback</h1>
          <p className="page-subtitle">
            Select a specialist coach, book sessions, message directly, and manage automated exercise feedback rules.
          </p>
        </div>
      </div>

      {/* Trainer Profiles Grid */}
      <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12 }}>Certified Trainers</h2>
      <div className="grid grid-2" style={{ marginBottom: 24 }}>
        {coaches.map((coach) => {
          const isSelected = activeCoach?._id === coach._id;
          return (
            <div
              key={coach._id}
              className="card card-interactive"
              onClick={() => handleSelectCoach(coach)}
              style={{
                cursor: 'pointer',
                borderColor: isSelected ? '#087F5B' : '#E7ECE9',
                boxShadow: isSelected ? '0 0 0 2px #DDF5EA' : undefined,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                  <div
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 14,
                      background: coach.accentColor || '#087F5B',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: 17,
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {coach.avatarInitials}
                  </div>
                  <div>
                    <h3 style={{ fontSize: 16.5, fontWeight: 700, color: '#18211E' }}>{coach.name}</h3>
                    <div style={{ fontSize: 13, color: '#087F5B', fontWeight: 600 }}>{coach.title}</div>
                    <div style={{ fontSize: 12, color: '#78847F', marginTop: 2 }}>
                      {coach.experienceYears} yrs exp · {(coach.languages || []).join(', ')}
                    </div>
                  </div>
                </div>

                <span className="badge badge-emerald tabular">
                  <Star size={12} fill="#087F5B" /> {coach.rating} ({coach.reviewCount})
                </span>
              </div>

              <p style={{ fontSize: 13.5, color: '#78847F', marginTop: 12 }}>{coach.bio}</p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                {(coach.certifications || []).map((cert) => (
                  <span key={cert} className="badge badge-muted">
                    {cert}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Booking + Direct Messaging */}
      <div className="grid grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CalendarCheck size={17} color="#087F5B" />
                <span>Book Session with {activeCoach?.name?.split(' ').slice(0, 2).join(' ')}</span>
              </h3>
              <p className="card-subtitle">{activeCoach?.specialty}</p>
            </div>
          </div>

          <form onSubmit={handleBookSession} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
            <div className="grid grid-2" style={{ gap: 10 }}>
              <div className="field">
                <label className="label">Preferred Date</label>
                <input
                  type="date"
                  className="input"
                  required
                  value={bookingForm.date}
                  onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="label">Available Slot</label>
                <select
                  className="select"
                  value={bookingForm.timeSlot}
                  onChange={(e) => setBookingForm({ ...bookingForm, timeSlot: e.target.value })}
                >
                  {(activeCoach?.availabilitySlots || []).map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="field">
              <label className="label">Focus Area</label>
              <select
                className="select"
                value={bookingForm.focusArea}
                onChange={(e) => setBookingForm({ ...bookingForm, focusArea: e.target.value })}
              >
                <option value="Form Review & Strength Progression">Form Review &amp; Strength Progression</option>
                <option value="Indian Diet & Macro Adjustment">Indian Diet &amp; Macro Adjustment</option>
                <option value="Mobility & Recovery Protocol">Mobility &amp; Recovery Protocol</option>
                <option value="Cardio / Zone 2 Endurance Plan">Cardio / Zone 2 Endurance Plan</option>
              </select>
            </div>
            <div className="field">
              <label className="label">Notes for Trainer</label>
              <input
                className="input"
                placeholder="Share specific exercises or goals..."
                value={bookingForm.notes}
                onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Confirm Session Booking
            </button>
          </form>

          <div style={{ borderTop: '1px solid #E7ECE9', paddingTop: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>Your Booked Sessions</div>
            {bookings.length === 0 ? (
              <p style={{ fontSize: 13.5, color: '#78847F' }}>No sessions booked yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {bookings.map((b) => (
                  <div
                    key={b._id}
                    style={{
                      padding: '10px 12px',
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
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{b.coach?.name || 'Coach'}</div>
                      <div style={{ fontSize: 12, color: '#78847F' }}>
                        {b.date} at {b.timeSlot} · {b.focusArea}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span
                        className={`badge ${
                          b.status === 'Scheduled'
                            ? 'badge-emerald'
                            : b.status === 'Cancelled'
                            ? 'badge-danger'
                            : 'badge-muted'
                        }`}
                      >
                        {b.status}
                      </span>
                      {b.status === 'Scheduled' && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleBookingStatus(b._id, 'Cancelled')}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Messaging */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 460 }}>
          <div className="card-header">
            <div>
              <h3 className="card-title">Direct Messaging — {activeCoach?.name}</h3>
              <p className="card-subtitle">Persistent chat history + automated contextual coach check-ins</p>
            </div>
          </div>

          <div
            style={{
              flex: 1,
              background: '#F7F9F8',
              border: '1px solid #E7ECE9',
              borderRadius: 14,
              padding: 14,
              overflowY: 'auto',
              maxHeight: 330,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              marginBottom: 14,
            }}
          >
            {coachThread.length === 0 ? (
              <p style={{ fontSize: 13.5, color: '#78847F', margin: 'auto' }}>
                Start a conversation with {activeCoach?.name} about form, soreness, or Indian meal tweaks.
              </p>
            ) : (
              coachThread.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <div
                    key={msg._id}
                    style={{
                      alignSelf: isUser ? 'flex-end' : 'flex-start',
                      maxWidth: '84%',
                      padding: '10px 14px',
                      borderRadius: 14,
                      background: isUser ? '#087F5B' : '#FFFFFF',
                      color: isUser ? '#FFFFFF' : '#18211E',
                      border: isUser ? 'none' : '1px solid #E7ECE9',
                      fontSize: 13.5,
                    }}
                  >
                    <div>{msg.text}</div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: 10 }}>
            <input
              className="input"
              placeholder="Ask about squat depth, protein targets, soreness..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={sendingMsg}>
              <Send size={15} />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>

      {/* Exercise Feedback Rules Engine */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <SlidersHorizontal size={17} color="#087F5B" />
              <span>Exercise Feedback Rules &amp; Live Readiness Evaluator</span>
            </h3>
            <p className="card-subtitle">
              Automated coaching rules evaluated against your real workout RPE ({snapshot.rpe}/10), Peak HR ({snapshot.heartRate} bpm), Sleep ({snapshot.sleepHours}h), and Protein ({snapshot.proteinRatio}%).
            </p>
          </div>
          <button type="button" className="btn btn-soft btn-sm" onClick={() => setRuleModal(true)}>
            <Plus size={14} /> Add Rule
          </button>
        </div>

        <div className="grid grid-2" style={{ gap: 18 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {(checkinResults || evaluatedRules).map(({ rule, actualValue, triggered }) => (
              <div
                key={rule._id}
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: triggered
                    ? rule.severity === 'positive'
                      ? '#DDF5EA'
                      : rule.severity === 'warning'
                      ? '#FFF5F5'
                      : '#FEF3C7'
                    : '#F7F9F8',
                  border: '1px solid #E7ECE9',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {triggered ? (
                      rule.severity === 'positive' ? (
                        <CheckCircle2 size={16} color="#087F5B" />
                      ) : (
                        <ShieldAlert size={16} color={rule.severity === 'warning' ? '#C92A2A' : '#B45309'} />
                      )
                    ) : null}
                    <span style={{ fontWeight: 700, fontSize: 14 }}>{rule.name}</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className={`badge ${triggered ? 'badge-emerald' : 'badge-muted'}`}>
                      {triggered ? 'Triggered' : rule.enabled ? 'Standing By' : 'Paused'}
                    </span>
                    <label className="switch" title="Enable/Disable Rule">
                      <input
                        type="checkbox"
                        checked={rule.enabled}
                        onChange={() => handleToggleRule(rule._id)}
                      />
                      <span className="slider" />
                    </label>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDeleteRule(rule._id)}
                      aria-label="Delete rule"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ fontSize: 12, color: '#78847F', marginBottom: 6 }}>
                  Condition: {METRIC_LABEL[rule.metric]} {CONDITION_LABEL[rule.condition]} {rule.threshold} · Current:{' '}
                  <strong className="tabular">{actualValue}</strong>
                </div>
                <div style={{ fontSize: 13, color: '#18211E' }}>{rule.guidance}</div>
              </div>
            ))}
          </div>

          <div
            style={{
              padding: 18,
              borderRadius: 14,
              background: '#F7F9F8',
              border: '1px solid #E7ECE9',
              alignSelf: 'start',
            }}
          >
            <h4 style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Test Exercise Check-In Rules</h4>
            <p style={{ fontSize: 12.5, color: '#78847F', marginBottom: 14 }}>
              Simulate post-session exertion, heart rate, and sleep metrics to verify which coach rules fire.
            </p>
            <form onSubmit={handleTestCheckin} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="field">
                  <label className="label">Session RPE (1-10)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    max="10"
                    className="input"
                    value={checkin.rpe}
                    onChange={(e) => setCheckin({ ...checkin, rpe: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label className="label">Peak HR (bpm)</label>
                  <input
                    type="number"
                    className="input"
                    value={checkin.heartRate}
                    onChange={(e) => setCheckin({ ...checkin, heartRate: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label className="label">Last Night Sleep (hrs)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="input"
                    value={checkin.sleepHours}
                    onChange={(e) => setCheckin({ ...checkin, sleepHours: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label className="label">Protein Compliance (%)</label>
                  <input
                    type="number"
                    className="input"
                    value={checkin.proteinRatio}
                    onChange={(e) => setCheckin({ ...checkin, proteinRatio: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn btn-primary btn-sm">
                  Evaluate Rules
                </button>
                {checkinResults && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setCheckinResults(null)}
                  >
                    Reset to Live Snapshot
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>

      <Modal open={ruleModal} onClose={() => setRuleModal(false)} title="Create Exercise Feedback Rule">
        <form onSubmit={handleCreateRule} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="field">
            <label className="label">Rule Name</label>
            <input
              className="input"
              required
              placeholder="e.g. Low Step Recovery Nudge"
              value={ruleForm.name}
              onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
            />
          </div>
          <div className="grid grid-3" style={{ gap: 10 }}>
            <div className="field">
              <label className="label">Metric</label>
              <select
                className="select"
                value={ruleForm.metric}
                onChange={(e) => setRuleForm({ ...ruleForm, metric: e.target.value })}
              >
                <option value="rpe">Workout RPE</option>
                <option value="heartRate">Peak HR</option>
                <option value="sleepHours">Sleep Hours</option>
                <option value="proteinRatio">Protein %</option>
                <option value="steps">Daily Steps</option>
                <option value="streak">Streak</option>
              </select>
            </div>
            <div className="field">
              <label className="label">Condition</label>
              <select
                className="select"
                value={ruleForm.condition}
                onChange={(e) => setRuleForm({ ...ruleForm, condition: e.target.value })}
              >
                <option value="gte">≥</option>
                <option value="gt">&gt;</option>
                <option value="lte">≤</option>
                <option value="lt">&lt;</option>
              </select>
            </div>
            <div className="field">
              <label className="label">Threshold</label>
              <input
                type="number"
                step="0.1"
                className="input"
                required
                value={ruleForm.threshold}
                onChange={(e) => setRuleForm({ ...ruleForm, threshold: e.target.value })}
              />
            </div>
          </div>
          <div className="field">
            <label className="label">Severity</label>
            <select
              className="select"
              value={ruleForm.severity}
              onChange={(e) => setRuleForm({ ...ruleForm, severity: e.target.value })}
            >
              <option value="positive">Positive Reinforcement</option>
              <option value="advisory">Advisory Adjustment</option>
              <option value="warning">Recovery Warning</option>
            </select>
          </div>
          <div className="field">
            <label className="label">Automated Coaching Guidance</label>
            <textarea
              className="textarea"
              rows={2}
              required
              placeholder="Actionable guidance displayed when triggered..."
              value={ruleForm.guidance}
              onChange={(e) => setRuleForm({ ...ruleForm, guidance: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setRuleModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Rule
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
