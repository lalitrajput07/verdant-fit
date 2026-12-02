import crypto from 'crypto';
import User from '../models/User.js';
import { generateToken } from '../utils/helpers.js';
import { seedCatalog } from '../seed/catalogSeed.js';
import { seedUserDemoData } from '../seed/userDemoSeed.js';

export const signup = async (req, res, next) => {
  try {
    const { name, email, password, heightCm, currentWeightKg, targetWeightKg, primaryGoal, rememberMe } =
      req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    await seedCatalog();

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      profile: {
        heightCm: Number(heightCm) || 172,
        currentWeightKg: Number(currentWeightKg) || 72,
      },
      goals: {
        primaryGoal: primaryGoal || 'Maintain & Tone',
        targetWeightKg: Number(targetWeightKg) || 68,
      },
      lastLoginAt: new Date(),
    });

    await seedUserDemoData(user);

    const token = generateToken(user._id, Boolean(rememberMe));
    res.status(201).json({
      token,
      rememberMe: Boolean(rememberMe),
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password, rememberMe } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    user.lastLoginAt = new Date();
    await user.save();

    await seedCatalog();
    await seedUserDemoData(user);

    const token = generateToken(user._id, Boolean(rememberMe));
    res.json({
      token,
      rememberMe: Boolean(rememberMe),
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email address is required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
      '+resetPasswordToken +resetPasswordExpires'
    );

    if (!user) {
      return res.status(404).json({ message: 'No account found with that email address.' });
    }

    const rawCode = String(Math.floor(100000 + Math.random() * 900000));
    const hashed = crypto.createHash('sha256').update(rawCode).digest('hex');

    user.resetPasswordToken = hashed;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    res.json({
      message: 'Recovery code generated. Enter this 6-digit code to reset your password.',
      // Exposed in dev/demo mode because there is no external SMTP server configured
      simulatedRecoveryCode: rawCode,
      expiresInMinutes: 15,
    });
  } catch (err) {
    next(err);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ message: 'Email, recovery code, and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const hashed = crypto.createHash('sha256').update(String(code).trim()).digest('hex');
    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+password +resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired recovery code.' });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password updated successfully. You can now sign in with your new password.' });
  } catch (err) {
    next(err);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password changed successfully.' });
  } catch (err) {
    next(err);
  }
};
