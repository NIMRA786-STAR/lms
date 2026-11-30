const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;

// ═══════════════════════════════════════════════════════════
// Setup: Start in-memory MongoDB before all tests
// ═══════════════════════════════════════════════════════════
beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-jwt-secret-for-testing-only-min-32-chars';
  process.env.FRONTEND_URL = 'http://localhost:3000';
  process.env.EMAIL_USER = 'test@example.com';
  process.env.EMAIL_PASS = 'test-password';
  delete process.env.MONGODB_URI;   // ✅ Don't use real DB

  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
  process.env.MONGODB_URI = uri;   // ✅ Set for consistency
  console.log('🧪 Test DB connected:', uri);
});

// ═══════════════════════════════════════════════════════════
// Cleanup: Close connection after all tests
// ═══════════════════════════════════════════════════════════
afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
  console.log('🧪 Test DB disconnected');
});

// ═══════════════════════════════════════════════════════════
// Clean collections between tests (isolation)
// ═══════════════════════════════════════════════════════════
afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});