const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');

describe('Auth API', () => {
  // ─── Register ───
  describe('POST /api/auth/register', () => {
    it('should register a new student', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test Student',
          email: 'student@test.com',
          password: 'password123',
          role: 'student',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('token');
      expect(res.body.data.role).toBe('student');
      expect(res.body.data.email).toBe('student@test.com');

      // Verify DB
      const user = await User.findOne({ email: 'student@test.com' });
      expect(user).toBeTruthy();
      expect(user.password).not.toBe('password123'); // hashed
    });

    it('should reject duplicate email', async () => {
      await User.create({
        name: 'Existing',
        email: 'dupe@test.com',
        password: 'password123',
        role: 'student',
      });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Another',
          email: 'dupe@test.com',
          password: 'password123',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject invalid role (admin via register)', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Hacker',
          email: 'hacker@test.com',
          password: 'password123',
          role: 'admin',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);

      const user = await User.findOne({ email: 'hacker@test.com' });
      expect(user).toBeNull();
    });

    it('should reject short password', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Short',
          email: 'short@test.com',
          password: '123', // < 6 chars
        });

      expect(res.status).toBe(400);
    });
  });

  // ─── Login ───
  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await User.create({
        name: 'Login Test',
        email: 'login@test.com',
        password: 'password123',
        role: 'student',
      });
    });

    it('should login with valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'login@test.com', password: 'password123' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('token');
    });

    it('should reject invalid password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'login@test.com', password: 'wrong' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject non-existent user', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'ghost@test.com', password: 'password123' });

      expect(res.status).toBe(401);
    });
  });

  // ─── Get Me ───
  describe('GET /api/auth/me', () => {
    // ✅ FIX: Use generateToken directly — bypass rate-limited login endpoint
    it('should return user with valid token', async () => {
      const user = await User.create({
        name: 'Me Test',
        email: 'me@test.com',
        password: 'password123',
        role: 'student',
      });

      const token = generateToken(user._id);

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe('me@test.com');
      expect(res.body.data).not.toHaveProperty('password');
    });

    it('should reject without token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('should reject invalid token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token-here');
      expect(res.status).toBe(401);
    });
  });
});