const express = require('express');
const jwt     = require('jsonwebtoken');
const router  = express.Router();
const User    = require('../models/User');
const { protect } = require('../middleware/auth');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '30d' });

// ===========================
// POST /api/auth/register
// ===========================
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, confirmPassword } = req.body;

    // Check required fields
    if (!username || !email || !password || !confirmPassword)
      return res.status(400).json({ message: 'All fields are required.' });

    // Check password match
    if (password !== confirmPassword)
      return res.status(400).json({ message: 'Passwords do not match.' });

    // Check if username/email already exists
    const exists = await User.findOne({ $or: [{ email }, { username }] });
    if (exists) {
      const field = exists.email === email ? 'email' : 'username';
      return res.status(409).json({ message: `${field} already exists.` });
    }

    // Create user
    const user = await User.create({ username, email, password });

    // Sign JWT
    const token = signToken(user._id);

    res.status(201).json({ token, user });
  } catch (err) {
    console.error('Register error:', err);
    let msg = 'Server error';
    if (err.code === 11000) {
      const field = Object.keys(err.keyValue)[0];
      msg = `${field} already exists`;
    } else if (err.message) {
      msg = err.message;
    }
    res.status(400).json({ message: msg });
  }
});

// ===========================
// POST /api/auth/login
// ===========================
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: 'Email and password are required.' });

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ message: 'Incorrect email or password.' });

    const token = signToken(user._id);
    user.password = undefined;
    res.json({ token, user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ===========================
// GET /api/auth/me
// ===========================
router.get('/me', protect, (req, res) => {
  res.json({ user: req.user });
});

// ===========================
// PATCH /api/auth/me — update profile
// ===========================
router.patch('/me', protect, async (req, res) => {
  try {
    const allowed = ['username', 'bio', 'avatar'];
    const updates = {};
    allowed.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ user });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(400).json({ message: err.message });
  }
});

// ===========================
// POST /api/auth/change-password
// ===========================
router.post('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword)
      return res.status(400).json({ message: 'All fields are required.' });

    if (newPassword !== confirmPassword)
      return res.status(400).json({ message: 'New passwords do not match.' });

    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(currentPassword)))
      return res.status(401).json({ message: 'Current password is incorrect.' });

    user.password = newPassword;
    await user.save();

    const token = signToken(user._id);
    res.json({ message: 'Password updated.', token });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;