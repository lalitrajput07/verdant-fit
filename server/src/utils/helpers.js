import jwt from 'jsonwebtoken';

export const generateToken = (userId, rememberMe = false) => {
  const secret = process.env.JWT_SECRET || 'verdant_fit_dev_secret_change_in_production_2026';
  const expiresIn = rememberMe ? '30d' : '1d';
  return jwt.sign({ id: userId }, secret, { expiresIn });
};

export const formatDateYMD = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const shiftDateYMD = (daysOffset) => {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return formatDateYMD(d);
};

export const computeBMI = (weightKg, heightCm) => {
  if (!weightKg || !heightCm || heightCm <= 0) return 0;
  const hM = heightCm / 100;
  return Number((weightKg / (hM * hM)).toFixed(1));
};
