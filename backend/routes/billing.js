const express = require('express');
const router = express.Router();
const { MeterReading, Bill, User } = require('../models');
const authenticate = require('../middleware/auth');
const mongoose = require('mongoose');

// Helper function to calculate bill based on tariff slabs
function calculateBill(units) {
  if (units <= 0) return { total: 0, averageRate: 0, breakdown: [] };
  
  let remaining = units;
  let total = 0;
  const breakdown = [];

  // Slab 1: 0 - 100 units @ ₹5
  if (remaining > 0) {
    const slab1Units = Math.min(remaining, 100);
    const slab1Cost = slab1Units * 5;
    total += slab1Cost;
    remaining -= slab1Units;
    breakdown.push({ slab: '0-100 units', units: slab1Units, rate: 5, cost: slab1Cost });
  }

  // Slab 2: 101 - 200 units @ ₹7
  if (remaining > 0) {
    const slab2Units = Math.min(remaining, 100);
    const slab2Cost = slab2Units * 7;
    total += slab2Cost;
    remaining -= slab2Units;
    breakdown.push({ slab: '101-200 units', units: slab2Units, rate: 7, cost: slab2Cost });
  }

  // Slab 3: 201+ units @ ₹10
  if (remaining > 0) {
    const slab3Units = remaining;
    const slab3Cost = slab3Units * 10;
    total += slab3Cost;
    remaining -= slab3Units;
    breakdown.push({ slab: '201+ units', units: slab3Units, rate: 10, cost: slab3Cost });
  }

  const averageRate = total / units;

  return {
    total,
    averageRate: parseFloat(averageRate.toFixed(2)),
    breakdown
  };
}

// POST: Submit a meter reading (EB Employee only)
router.post('/readings', authenticate(['employee', 'admin']), async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { consumer_id, reading_value, ocr_confidence_score } = req.body;

    if (!consumer_id || reading_value === undefined) {
      return res.status(400).json({ message: 'Consumer ID and meter reading value are required' });
    }

    const readingVal = Number(reading_value);
    if (isNaN(readingVal) || readingVal < 0) {
      return res.status(400).json({ message: 'Reading value must be a valid non-negative number' });
    }

    // Verify consumer exists
    const consumer = await User.findById(consumer_id).session(session);
    if (!consumer || consumer.role !== 'consumer') {
      return res.status(404).json({ message: 'Consumer not found' });
    }

    // Find the latest previous reading to calculate usage difference
    const lastReading = await MeterReading.findOne({ consumer_id })
      .sort({ submission_date: -1 })
      .session(session);

    let usageUnits = readingVal;
    let prevReadingVal = 0;
    if (lastReading) {
      prevReadingVal = lastReading.reading_value;
      if (readingVal < prevReadingVal) {
        return res.status(400).json({
          message: `Invalid reading: New reading (${readingVal}) cannot be less than the previous reading (${prevReadingVal})`
        });
      }
      usageUnits = readingVal - prevReadingVal;
    }

    // Save Meter Reading
    const newReading = new MeterReading({
      consumer_id,
      reading_value: readingVal,
      employee_id: req.user.id,
      ocr_confidence_score: ocr_confidence_score || 100
    });
    await newReading.save({ session });

    // Calculate Bill Amount
    const billDetails = calculateBill(usageUnits);

    // Set Due Date: 15 days from now
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 15);

    // Generate Bill
    const newBill = new Bill({
      consumer_id,
      meter_reading_id: newReading.id,
      usage_units: usageUnits,
      tariff_rate: billDetails.averageRate,
      total_amount: billDetails.total,
      due_date: dueDate,
      payment_status: 'Unpaid'
    });
    await newBill.save({ session });

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      message: 'Reading submitted and bill generated successfully',
      reading: newReading,
      bill: {
        id: newBill.id,
        consumer_id: newBill.consumer_id,
        usage_units: newBill.usage_units,
        tariff_rate: newBill.tariff_rate,
        total_amount: newBill.total_amount,
        generated_date: newBill.generated_date,
        due_date: newBill.due_date,
        payment_status: newBill.payment_status,
        breakdown: billDetails.breakdown,
        previous_reading: prevReadingVal,
        current_reading: readingVal
      }
    });

  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    res.status(500).json({ message: 'Submission failed', error: err.message });
  }
});

// GET: Retrieve bills (Filter by consumer_id or role-based query)
router.get('/bills', authenticate(['consumer', 'employee', 'admin']), async (req, res) => {
  try {
    let query = {};
    
    // If a consumer requests, force filter by their own ID
    if (req.user.role === 'consumer') {
      query.consumer_id = req.user.id;
    } else if (req.query.consumer_id) {
      // Employees/Admins can filter by consumer_id in query params
      query.consumer_id = req.query.consumer_id;
    }

    const bills = await Bill.find(query)
      .populate('consumer_id', 'name email meter_id address phone')
      .populate('meter_reading_id')
      .sort({ generated_date: -1 });

    // Append slab calculations details to bills for UI richness
    const billsWithBreakdowns = bills.map(b => {
      const details = calculateBill(b.usage_units);
      return {
        ...b.toJSON(),
        breakdown: details.breakdown
      };
    });

    res.json(billsWithBreakdowns);
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve bills', error: err.message });
  }
});

// GET: Retrieve readings
router.get('/readings', authenticate(['consumer', 'employee', 'admin']), async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'consumer') {
      query.consumer_id = req.user.id;
    } else if (req.query.consumer_id) {
      query.consumer_id = req.query.consumer_id;
    }

    const readings = await MeterReading.find(query)
      .populate('consumer_id', 'name email meter_id')
      .populate('employee_id', 'name email')
      .sort({ submission_date: -1 });

    res.json(readings);
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve readings', error: err.message });
  }
});

// PUT: Pay a bill (Simulated transaction)
router.put('/bills/:id/pay', authenticate(['consumer', 'admin']), async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) {
      return res.status(404).json({ message: 'Bill not found' });
    }

    // Consumers can only pay their own bills
    if (req.user.role === 'consumer' && bill.consumer_id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: You cannot pay another consumer\'s bill' });
    }

    if (bill.payment_status === 'Paid') {
      return res.status(400).json({ message: 'Bill has already been paid' });
    }

    bill.payment_status = 'Paid';
    await bill.save();

    res.json({
      message: 'Payment completed successfully (Simulated)',
      bill
    });
  } catch (err) {
    res.status(500).json({ message: 'Payment failed', error: err.message });
  }
});

module.exports = router;
