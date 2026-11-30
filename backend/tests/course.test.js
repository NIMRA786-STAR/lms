const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const Course = require('../models/Course');

// Helper: create user + get token
const createUserAndLogin = async (role = 'instructor', email = null) => {
  const userEmail = email || `${role}@test.com`;
  const createdUser = await User.create({   // ← store real Mongoose doc
    name: `Test ${role}`,
    email: userEmail,
    password: 'password123',
    role,
  });

  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: userEmail, password: 'password123' });

  if (!res.body?.data?.token) {
    console.error('Login failed:', res.status, res.body);
    throw new Error(`Login failed for ${userEmail}`);
  }

  return {
    token: res.body.data.token,
    user: createdUser,   // ← Mongoose doc with real ObjectId
  };
};

describe('Course API', () => {
  // ─── Create ───
  describe('POST /api/courses', () => {
    it('should create course as instructor', async () => {
      const { token } = await createUserAndLogin('instructor');

      const res = await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Test Course',
          description: 'This is a test course description',
          category: 'Programming',
          price: 0,
          duration: '4 weeks',
          level: 'Beginner',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.title).toBe('Test Course');
    });

    it('should reject course creation as student', async () => {
      const { token } = await createUserAndLogin('student');

      const res = await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Student Course',
          description: 'This should fail',
          category: 'Programming',
        });

      expect(res.status).toBe(403);
    });

    it('should reject invalid category', async () => {
      const { token } = await createUserAndLogin('instructor');

      const res = await request(app)
        .post('/api/courses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Bad Category',
          description: 'This should fail because category is invalid',
          category: 'Hacking', // ← not in enum
        });

      expect(res.status).toBe(400);
    });

    it('should accept all 10 valid categories', async () => {
      const { token } = await createUserAndLogin('instructor');
      const categories = [
        'Programming',
        'Python',
        'Design',
        'Business',
        'Marketing',
        'SEO',
        'Data Science',
        'DevOps',
        'Cybersecurity',
        'Other',
      ];

      for (const category of categories) {
        const res = await request(app)
          .post('/api/courses')
          .set('Authorization', `Bearer ${token}`)
          .send({
            title: `Course ${category}`,
            description: 'Testing category enum fix',
            category,
            price: 0,
          });

        expect(res.status).toBe(201);
      }
    });
  });

  // ─── Lesson protection ───
  describe('GET /api/courses/:id (lesson protection)', () => {
    it('should hide lesson content for non-enrolled users', async () => {
      const { token: instructorToken, user: instructor } =
        await createUserAndLogin('instructor');

      const course = await Course.create({
        title: 'Protected Course',
        description: 'Content protection test',
        instructor: instructor._id,
        category: 'Programming',
        lessons: [
          {
            title: 'Lesson 1',
            content: 'SECRET CONTENT',
            videoUrl: 'https://example.com/video.mp4',
          },
        ],
      });

      // Non-enrolled request (no token)
      const res = await request(app).get(`/api/courses/${course._id}`);

      expect(res.status).toBe(200);
      expect(res.body.data.lessons[0].title).toBe('Lesson 1');
      expect(res.body.data.lessons[0].content).toBeUndefined();
      expect(res.body.data.lessons[0].videoUrl).toBeUndefined();
      expect(res.body.data.lessons[0].locked).toBe(true);
    });

    it('should show full content to course instructor', async () => {
      const { token: instructorToken, user: instructor } =
        await createUserAndLogin('instructor', 'own-course-instructor@test.com');

      const course = await Course.create({
        title: 'Own Course',
        description: 'Instructor can see own content',
        instructor: instructor._id,
        category: 'Programming',
        lessons: [{ title: 'Lesson 1', content: 'Full content visible' }],
      });

      const res = await request(app)
        .get(`/api/courses/${course._id}`)
        .set('Authorization', `Bearer ${instructorToken}`);

      // Debug — only logs if test fails
      if (res.body.data.lessons[0].content !== 'Full content visible') {
        console.error('Debug info:', {
          instructorId: instructor._id,
          courseInstructor: course.instructor,
          status: res.status,
          lesson: res.body.data.lessons[0],
        });
      }

      expect(res.status).toBe(200);
      expect(res.body.data.lessons[0].content).toBe('Full content visible');
    });
  });

  // ─── Enrollment ───
  describe('POST /api/enroll', () => {
    it('should enroll student in free course', async () => {
      const { token: instructorToken, user: instructor } =
        await createUserAndLogin('instructor');
      const { token: studentToken } = await createUserAndLogin(
        'student',
        'enroll-student@test.com'
      );

      const course = await Course.create({
        title: 'Free Course',
        description: 'Free enrollment test',
        instructor: instructor._id,
        category: 'Programming',
        price: 0,
      });

      const res = await request(app)
        .post('/api/enroll')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ courseId: course._id });

      expect(res.status).toBe(201);
      expect(res.body.data.progress).toBe(0);
      expect(res.body.data.status).toBe('active');
    });

    it('should block direct enrollment in paid course', async () => {
      const { token: instructorToken, user: instructor } =
        await createUserAndLogin('instructor');
      const { token: studentToken } = await createUserAndLogin(
        'student',
        'paid-student@test.com'
      );

      const course = await Course.create({
        title: 'Paid Course',
        description: 'Paid enrollment test',
        instructor: instructor._id,
        category: 'Programming',
        price: 49.99, // ← paid
      });

      const res = await request(app)
        .post('/api/enroll')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ courseId: course._id });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/paid course/i);
    });
  });
});