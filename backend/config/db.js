// backend/config/db.js
const mongoose = require('mongoose');

// ═══════════════════════════════════════════════════════════
// Connection cache (Vercel cold-start / serverless safe)
// ═══════════════════════════════════════════════════════════
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

const connectDB = async () => {
  // ✅ TEST GUARD: tests use MongoMemoryServer — skip real connection
  // (tests/setup.js already calls mongoose.connect() with in-memory URI)
  if (process.env.NODE_ENV === 'test') {
    return mongoose.connection;
  }

  // ✅ If already connected, reuse
  if (mongoose.connection.readyState === 1) {
    cached.conn = mongoose.connection;
    return cached.conn;
  }

  // ✅ If a connection is already in progress, wait for it
  if (!cached.promise) {
    cached.promise = mongoose
      .connect(process.env.MONGODB_URI, {
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 5000,
      })
      .then((m) => {
        console.log('✅ MongoDB Connected');
        return m;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    // ✅ On failure, clear state so next request can retry
    cached.promise = null;
    cached.conn = null;
    throw e;
  }

  return cached.conn;
};

module.exports = connectDB;