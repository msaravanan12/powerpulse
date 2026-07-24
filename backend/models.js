const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// User Schema (handles Consumer, Employee, and Admin)
const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['consumer', 'employee', 'admin'],
    default: 'consumer'
  },
  phone: {
    type: String,
    trim: true
  },
  address: {
    type: String,
    trim: true
  },
  meter_id: {
    type: String,
    unique: true,
    sparse: true, // Allows null/missing for employees
    trim: true
  },
  created_date: {
    type: Date,
    default: Date.now
  }
}, {
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Hash password before saving
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Compare password method
UserSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// MeterReading Schema
const MeterReadingSchema = new mongoose.Schema({
  consumer_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reading_value: {
    type: Number,
    required: true
  },
  submission_date: {
    type: Date,
    default: Date.now
  },
  employee_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  ocr_confidence_score: {
    type: Number,
    default: 100
  }
}, {
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Bill Schema
const BillSchema = new mongoose.Schema({
  consumer_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  meter_reading_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MeterReading',
    required: true
  },
  usage_units: {
    type: Number,
    required: true
  },
  tariff_rate: {
    type: Number,
    required: true
  },
  total_amount: {
    type: Number,
    required: true
  },
  generated_date: {
    type: Date,
    default: Date.now
  },
  due_date: {
    type: Date,
    required: true
  },
  payment_status: {
    type: String,
    enum: ['Unpaid', 'Paid'],
    default: 'Unpaid'
  }
}, {
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Complaint Schema
const ComplaintSchema = new mongoose.Schema({
  consumer_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  description: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['Open', 'Resolved'],
    default: 'Open'
  },
  created_date: {
    type: Date,
    default: Date.now
  },
  resolution_date: {
    type: Date
  }
}, {
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Register Virtuals for UUID-like format mapping
const schemas = [UserSchema, MeterReadingSchema, BillSchema, ComplaintSchema];
schemas.forEach(schema => {
  schema.virtual('id').get(function() {
    return this._id.toHexString();
  });
});

const User = mongoose.model('User', UserSchema);
const MeterReading = mongoose.model('MeterReading', MeterReadingSchema);
const Bill = mongoose.model('Bill', BillSchema);
const Complaint = mongoose.model('Complaint', ComplaintSchema);

module.exports = {
  User,
  MeterReading,
  Bill,
  Complaint
};
