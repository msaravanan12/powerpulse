const express = require('express');
const router = express.Router();
const { User } = require('../models');
const authenticate = require('../middleware/auth');

// Get all consumers (Employees and Admins only)
router.get('/', authenticate(['employee', 'admin']), async (req, res) => {
  try {
    const consumers = await User.find({ role: 'consumer' })
      .select('-password')
      .sort({ name: 1 });
    res.json(consumers);
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve consumers', error: err.message });
  }
});

// Search consumers by query (Meter ID, Email, Name)
router.get('/search', authenticate(['employee', 'admin']), async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    const searchRegex = new RegExp(query, 'i');
    const consumers = await User.find({
      role: 'consumer',
      $or: [
        { name: searchRegex },
        { email: searchRegex },
        { meter_id: searchRegex }
      ]
    }).select('-password');

    res.json(consumers);
  } catch (err) {
    res.status(500).json({ message: 'Search failed', error: err.message });
  }
});

// Get a consumer by ID
router.get('/:id', authenticate(['employee', 'admin', 'consumer']), async (req, res) => {
  try {
    // If consumer, make sure they only access their own profile
    if (req.user.role === 'consumer' && req.user.id !== req.params.id) {
      return res.status(403).json({ message: 'Forbidden: You cannot access other users profiles' });
    }

    const consumer = await User.findById(req.params.id).select('-password');
    if (!consumer) {
      return res.status(404).json({ message: 'Consumer not found' });
    }
    res.json(consumer);
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve consumer details', error: err.message });
  }
});

module.exports = router;
