require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

(async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected');

    const demoUsers = [
      { name: 'Admin', email: 'admin@example.com', password: 'admin123', role: 'admin' },
      { name: 'Instructor Demo', email: 'instructor@example.com', password: 'instructor123', role: 'instructor' },
      { name: 'Student Demo', email: 'student@example.com', password: 'student123', role: 'student' },
    ];

    for (const u of demoUsers) {
      const exists = await User.findOne({ email: u.email });
      if (exists) {
        console.log(`⏭️  Skipping (exists): ${u.email}`);
        continue;
      }
      await User.create(u); // pre('save') hook hash karega
      console.log(`✅ Created ${u.role}: ${u.email} / ${u.password}`);
    }

    console.log('\n🎉 Demo users ready!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  }
})();