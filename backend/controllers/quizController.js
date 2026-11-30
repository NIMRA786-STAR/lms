const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const Enrollment = require('../models/Enrollment');
const Certificate = require('../models/Certificate');
const Course = require('../models/Course'); // ⬅ certificate email pipeline ke liye
const crypto = require('crypto');
const { sendCertificateEmail } = require('../utils/emailService');
const { generateCertificatePdf } = require('../utils/certificatePdf');

// ═══════════════════════════════════════════════════════════
// Helper: quiz ka public view (correctAnswer hidden)
// ═══════════════════════════════════════════════════════════
const sanitizeQuizForStudent = (quiz) => ({
  _id: quiz._id,
  title: quiz.title,
  description: quiz.description,
  passingScore: quiz.passingScore,
  duration: quiz.duration,
  questions: quiz.questions.map((q) => ({
    _id: q._id,
    question: q.question,
    options: q.options,
    points: q.points,
  })),
});

// ─── INSTRUCTOR: Create or update quiz ───
const upsertQuiz = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, questions, passingScore, duration } = req.body;

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one question is required' });
    }

    // 🔒 FIX #5: Course ownership verify (instructor sirf apne course ka quiz bana sake)
    const course = await Course.findById(courseId).select('instructor');
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    if (
      req.user.role !== 'admin' &&
      course.instructor.toString() !== req.user._id.toString()
    ) {
      return res
        .status(403)
        .json({ success: false, message: 'Not authorized to manage this course quiz' });
    }

    // 🔒 Validate each question shape
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question || !q.question.trim()) {
        return res
          .status(400)
          .json({ success: false, message: `Question ${i + 1}: text required` });
      }
      if (!Array.isArray(q.options) || q.options.length !== 4) {
        return res
          .status(400)
          .json({ success: false, message: `Question ${i + 1}: exactly 4 options required` });
      }
      if (
        typeof q.correctAnswer !== 'number' ||
        q.correctAnswer < 0 ||
        q.correctAnswer > 3
      ) {
        return res.status(400).json({
          success: false,
          message: `Question ${i + 1}: correctAnswer must be a number 0-3`,
        });
      }
    }

    const quiz = await Quiz.findOneAndUpdate(
      { course: courseId },
      { course: courseId, title, description, questions, passingScore, duration },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    res.json({ success: true, message: 'Quiz saved', data: quiz });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── INSTRUCTOR: Get quiz for a course ───
const getQuizByCourse = async (req, res) => {
  try {
    const quiz = await Quiz.findOne({ course: req.params.courseId });
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'No quiz for this course' });
    }

    // Students & anonymous → sanitized (no correctAnswer)
    if (!req.user || req.user.role === 'student') {
      return res.json({ success: true, data: sanitizeQuizForStudent(quiz) });
    }

    // Instructors & admins → full quiz
    res.json({ success: true, data: quiz });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── STUDENT: Start attempt (returns quiz WITHOUT correct answers) ───
const startQuiz = async (req, res) => {
  try {
    const { courseId } = req.params;

    // Must be enrolled + 100% progress
    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: courseId,
    });
    if (!enrollment) {
      return res.status(403).json({ success: false, message: 'You must be enrolled' });
    }
    if (enrollment.progress < 100) {
      return res.status(400).json({
        success: false,
        message: 'Complete all lessons before taking the quiz',
      });
    }

    const quiz = await Quiz.findOne({ course: courseId });
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not available' });
    }

    res.json({ success: true, data: sanitizeQuizForStudent(quiz) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── STUDENT: Submit answers ───
const submitQuiz = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { answers } = req.body; // [{ questionId, selectedAnswer: number|null }]

    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ success: false, message: 'Answers required' });
    }

    const quiz = await Quiz.findOne({ course: courseId });
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found' });

    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: courseId,
    });
    if (!enrollment) {
      return res.status(403).json({ success: false, message: 'You must be enrolled' });
    }

    // 🔒 FIX #6: 100% completion zaroori quiz submit se pehle
    if (enrollment.progress < 100) {
      return res.status(400).json({
        success: false,
        message: 'Complete all lessons before submitting the quiz',
      });
    }

    // ─── Grade with numeric index comparison ───
    let score = 0;
    let totalPoints = 0;
    const gradedAnswers = [];

    quiz.questions.forEach((q) => {
      const submitted = answers.find(
        (a) => String(a.questionId) === String(q._id)
      );

      const raw = submitted?.selectedAnswer;
      // Normalize: null | undefined | '' | invalid → null; valid 0-3 → number
      let selectedIndex = null;
      if (raw !== null && raw !== undefined && raw !== '') {
        const n = Number(raw);
        if (!Number.isNaN(n) && n >= 0 && n <= 3) selectedIndex = n;
      }

      const correctIndex = Number(q.correctAnswer);
      const isCorrect = selectedIndex !== null && selectedIndex === correctIndex;

      totalPoints += q.points || 1;
      if (isCorrect) score += q.points || 1;

      gradedAnswers.push({
        questionId: q._id,
        selectedAnswer: selectedIndex, // number | null
        isCorrect,
      });
    });

    const percentage =
      totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
    const passingScore = Number(quiz.passingScore ?? 70);
    const passed = percentage >= passingScore;

    const attempt = await QuizAttempt.create({
      student: req.user._id,
      quiz: quiz._id,
      course: courseId,
      answers: gradedAnswers,
      score,
      totalPoints,
      percentage,
      passed,
      completedAt: new Date(),
    });

    // ─── Issue certificate if passed (once per course) ───
    let certificateIssued = false;

    if (passed) {
      const existing = await Certificate.findOne({
        student: req.user._id,
        course: courseId,
      });
      if (!existing) {
        await Certificate.create({
          student: req.user._id,
          course: courseId,
          certificateId: crypto.randomBytes(8).toString('hex').toUpperCase(),
          score: percentage,
        });
        certificateIssued = true;
      }
    }

    // ─── Certificate email (fire-and-forget) ───
    if (certificateIssued) {
      (async () => {
        try {
          const certDoc = await Certificate.findOne({
            student: req.user._id,
            course: courseId,
          });
          const course = await Course.findById(courseId).select('title');
          const pdfBuffer = await generateCertificatePdf({
            studentName: req.user.name,
            courseTitle: course?.title || 'Course',
            score: percentage,
            certificateId: certDoc.certificateId,
            issuedDate: new Date(certDoc.issuedAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            }),
          });
          await sendCertificateEmail({
            to: req.user.email,
            studentName: req.user.name,
            courseTitle: course?.title || 'Course',
            score: percentage,
            certificateId: certDoc.certificateId,
            pdfBuffer,
          });
        } catch (err) {
          console.error('Certificate email pipeline failed:', err.message);
        }
      })();
    }

    res.json({
      success: true,
      message: passed ? '🎉 Passed!' : 'Try again',
      data: {
        attemptId: attempt._id,
        score,
        totalPoints,
        percentage,
        passed,
        passingScore,
        certificateIssued,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── STUDENT: Get my attempts for a course ───
const getMyAttempts = async (req, res) => {
  try {
    const attempts = await QuizAttempt.find({
      student: req.user._id,
      course: req.params.courseId,
    }).sort({ completedAt: -1 });

    const best = attempts.length
      ? Math.max(...attempts.map((a) => a.percentage))
      : null;

    res.json({
      success: true,
      data: {
        attempts: attempts.length,
        bestScore: best,
        history: attempts,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  upsertQuiz,
  getQuizByCourse,
  startQuiz,
  submitQuiz,
  getMyAttempts,
};