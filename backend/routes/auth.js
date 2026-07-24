const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { User } = require('../models');

// User Registration
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, phone, address, meter_id } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // Check if meter_id is unique if user is a consumer
    if (role === 'consumer' && meter_id) {
      const existingMeter = await User.findOne({ meter_id });
      if (existingMeter) {
        return res.status(400).json({ message: 'This Meter ID is already registered to another user' });
      }
    }

    // Create user object
    const user = new User({
      name,
      email,
      password,
      role: role || 'consumer',
      phone,
      address,
      meter_id: role === 'consumer' ? meter_id : undefined
    });

    await user.save();

    // Create token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      process.env.JWT_SECRET || 'powerpulse_secret_key_jwt_2026',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Registration successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        meter_id: user.meter_id
      }
    });

  } catch (err) {
    res.status(500).json({ message: 'Registration failed', error: err.message });
  }
});

// User Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    // Create token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      process.env.JWT_SECRET || 'powerpulse_secret_key_jwt_2026',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        meter_id: user.meter_id
      }
    });

  } catch (err) {
    res.status(500).json({ message: 'Login failed', error: err.message });
  }
});

module.exports = router;
