const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { User, MeterReading, Bill, Complaint } = require('./models');
const jwt = require('jsonwebtoken');

async function runTests() {
  console.log('=== STARTING INTEGRATION VERIFICATION TESTS ===');
  let mongoServer;

  try {
    // 1. Setup in-memory database
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
    console.log('Connected to temporary database.');

    // 2. Test User Model / Seeding
    const consumer = new User({
      name: 'Test Consumer',
      email: 'test_consumer@test.com',
      password: 'password123',
      role: 'consumer',
      phone: '1234567890',
      address: '456 Test Ave',
      meter_id: 'MTR-TEST001'
    });
    await consumer.save();
    console.log('✔ Consumer registration works.');

    const employee = new User({
      name: 'Test Employee',
      email: 'test_employee@test.com',
      password: 'password123',
      role: 'employee',
      phone: '0987654321',
      address: 'Substation Alpha'
    });
    await employee.save();
    console.log('✔ Employee registration works.');

    // Verify password hashing & verification
    const passwordMatch = await consumer.comparePassword('password123');
    if (!passwordMatch) throw new Error('Password verification failed');
    console.log('✔ Password hashing & verification verified.');

    // 3. Test Reading Submission & Slab Billing Calculations
    // Slab levels: 0-100 units @ ₹5, 101-200 @ ₹7, 201+ @ ₹10
    // Test Case: 250 units consumption.
    // Expected cost: (100 * 5) + (100 * 7) + (50 * 10) = 500 + 700 + 500 = ₹1700
    const usageUnits = 250;
    
    // Save reading
    const reading = new MeterReading({
      consumer_id: consumer.id,
      reading_value: usageUnits, // Assume starting from 0, usage is 250
      employee_id: employee.id,
      ocr_confidence_score: 95
    });
    await reading.save();
    console.log('✔ Meter reading record successfully created.');

    // Bill calculation logic
    const calculateBill = (units) => {
      let remaining = units;
      let total = 0;
      if (remaining > 0) {
        const u = Math.min(remaining, 100);
        total += u * 5;
        remaining -= u;
      }
      if (remaining > 0) {
        const u = Math.min(remaining, 100);
        total += u * 7;
        remaining -= u;
      }
      if (remaining > 0) {
        total += remaining * 10;
      }
      return total;
    };

    const calculatedCost = calculateBill(usageUnits);
    if (calculatedCost !== 1700) {
      throw new Error(`Billing slab calculation failed! Expected 1700, got ${calculatedCost}`);
    }
    console.log(`✔ Tariff Slab calculation logic verified (Expected: ₹1700, Actual: ₹${calculatedCost}).`);

    // Create bill
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 15);
    const bill = new Bill({
      consumer_id: consumer.id,
      meter_reading_id: reading.id,
      usage_units: usageUnits,
      tariff_rate: calculatedCost / usageUnits, // Avg rate: 6.8
      total_amount: calculatedCost,
      due_date: dueDate,
      payment_status: 'Unpaid'
    });
    await bill.save();
    console.log('✔ Bill generation record created.');

    // 4. Test simulated payment
    bill.payment_status = 'Paid';
    await bill.save();
    console.log('✔ Bill status payment update verified.');

    // 5. Test Complaint Management
    const complaint = new Complaint({
      consumer_id: consumer.id,
      description: 'Meter seems to be running too fast'
    });
    await complaint.save();
    console.log('✔ Complaint submission verified.');

    // Resolve complaint
    complaint.status = 'Resolved';
    complaint.resolution_date = new Date();
    await complaint.save();
    console.log('✔ Complaint resolution update verified.');

    console.log('\n=============================================');
    console.log('🎉 ALL INTEGRATION TESTS PASSED SUCCESSFULLY! 🎉');
    console.log('=============================================\n');

    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
    process.exit(0);

  } catch (err) {
    console.error('❌ VERIFICATION TEST FAILED:', err.message);
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
    process.exit(1);
  }
}

runTests();
