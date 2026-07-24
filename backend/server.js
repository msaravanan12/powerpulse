const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { User } = require('./models');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
const authRoutes = require('./routes/auth');
const billingRoutes = require('./routes/billing');
const complaintsRoutes = require('./routes/complaints');
const consumerRoutes = require('./routes/consumers');

app.use('/api/auth', authRoutes);
app.use('/api', billingRoutes);
app.use('/api/complaints', complaintsRoutes);
app.use('/api/consumers', consumerRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    db_connected: mongoose.connection.readyState === 1,
    db_name: mongoose.connection.name
  });
});

let mongoServer;

// Connect to Database
async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/powerpulse';
  try {
    console.log(`Connecting to MongoDB at: ${uri}`);
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2000
    });
    console.log('MongoDB connection established.');
  } catch (err) {
    console.log(`Standard MongoDB connection failed: ${err.message}`);
    if (process.env.USE_MEMORY_DB_FALLBACK === 'true') {
      console.log('Starting MongoDB Memory Server as fallback...');
      mongoServer = await MongoMemoryServer.create();
      const memoryUri = mongoServer.getUri();
      console.log(`Connecting to MongoDB Memory Server at: ${memoryUri}`);
      await mongoose.connect(memoryUri);
      console.log('MongoDB Memory Server connection established.');
    } else {
      console.error('Database connection failed. Exiting...');
      process.exit(1);
    }
  }
}

// Seed Demo Data if empty
async function seedDemoData() {
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('No users found in database. Seeding demo accounts...');
      
      // 1. EB Admin
      const admin = new User({
        name: 'Super Admin',
        email: 'admin@powerpulse.com',
        password: 'admin123', // Will be hashed automatically by pre-save hook
        role: 'admin',
        phone: '9999999999',
        address: 'EB HQ, Central Grid Room'
      });
      await admin.save();
      console.log('Demo Admin seeded: admin@powerpulse.com / admin123');

      // 2. EB Employee
      const employee = new User({
        name: 'Officer John Doe',
        email: 'employee@powerpulse.com',
        password: 'employee123',
        role: 'employee',
        phone: '8888888888',
        address: 'EB Substation 4B'
      });
      await employee.save();
      console.log('Demo Employee seeded: employee@powerpulse.com / employee123');

      // 3. Consumers
      const consumer1 = new User({
        name: 'Sarah Connor',
        email: 'consumer@powerpulse.com',
        password: 'consumer123',
        role: 'consumer',
        phone: '7777777777',
        address: '742 Evergreen Terrace, Sector 7G',
        meter_id: 'MTR-789012'
      });
      await consumer1.save();
      console.log('Demo Consumer seeded: consumer@powerpulse.com / consumer123 (Meter: MTR-789012)');

      const consumer2 = new User({
        name: 'Bruce Wayne',
        email: 'bruce@waynecorp.com',
        password: 'bruce123',
        role: 'consumer',
        phone: '5551234567',
        address: '1007 Mountain Drive, Gotham',
        meter_id: 'MTR-112233'
      });
      await consumer2.save();
      console.log('Demo Consumer 2 seeded: bruce@waynecorp.com / bruce123 (Meter: MTR-112233)');
    }
  } catch (err) {
    console.error('Error seeding demo data:', err.message);
  }
}

// Start Server
async function startServer() {
  await connectDB();
  await seedDemoData();
  app.listen(PORT, () => {
    console.log(`PowerPulse server running on port ${PORT}`);
  });
}

startServer();

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('Shutting down server...');
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
  process.exit(0);
});
