const express = require('express');
const router = express.Router();
const { Complaint } = require('../models');
const authenticate = require('../middleware/auth');

// POST: File a complaint (Consumer only)
router.post('/', authenticate(['consumer']), async (req, res) => {
  try {
    const { description } = req.body;
    if (!description || !description.trim()) {
      return res.status(400).json({ message: 'Complaint description is required' });
    }

    const complaint = new Complaint({
      consumer_id: req.user.id,
      description: description.trim(),
      status: 'Open'
    });

    await complaint.save();
    res.status(201).json({
      message: 'Complaint submitted successfully',
      complaint
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to file complaint', error: err.message });
  }
});

// GET: View complaints (Consumers see their own, Employees/Admins see all)
router.get('/', authenticate(['consumer', 'employee', 'admin']), async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'consumer') {
      query.consumer_id = req.user.id;
    }

    const complaints = await Complaint.find(query)
      .populate('consumer_id', 'name email meter_id phone address')
      .sort({ created_date: -1 });

    res.json(complaints);
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve complaints', error: err.message });
  }
});

// PUT: Resolve complaint (Employees and Admins only)
router.put('/:id/resolve', authenticate(['employee', 'admin']), async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    if (complaint.status === 'Resolved') {
      return res.status(400).json({ message: 'Complaint is already resolved' });
    }

    complaint.status = 'Resolved';
    complaint.resolution_date = new Date();
    await complaint.save();

    res.json({
      message: 'Complaint marked as resolved',
      complaint
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to resolve complaint', error: err.message });
  }
});

module.exports = router;
