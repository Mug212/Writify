import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { releaseStaleCredits } from '../services/credits.js';

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
};

const serializeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  credits: user.credits,
});

// Rejects non-strings so query operators like { "$ne": null } never reach MongoDB
const isFilledString = (value) => typeof value === 'string' && value.trim() !== '';

const normalizeEmail = (email) => email.trim().toLowerCase();

export const registerUser = async (req, res) => {
  try {
    const { name, password } = req.body;

    if (![name, req.body.email, password].every(isFilledString)) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const email = normalizeEmail(req.body.email);
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({ name, email, password });

    res.status(201).json({
      message: 'User registered successfully',
      user: serializeUser(user),
      token: generateToken(user._id),
    });
  } catch (error) {
    // Unique index violation: two sign-ups with the same email at once
    if (error.code === 11000) {
      return res.status(400).json({ message: 'User already exists' });
    }
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { password } = req.body;

    if (![req.body.email, password].every(isFilledString)) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: normalizeEmail(req.body.email) });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    res.json({
      message: 'Login successful',
      user: serializeUser(user),
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
};

export const getCurrentUser = async (req, res) => {
  try {
    await releaseStaleCredits(req.user._id);
    const user = await User.findById(req.user._id);
    res.json({ user: serializeUser(user) });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load your account', error: error.message });
  }
};
