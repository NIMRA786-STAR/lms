const express = require('express');
const router = express.Router();
const {
  upsertQuiz,
  getQuizByCourse,
  startQuiz,
  submitQuiz,
  getMyAttempts,
} = require('../controllers/quizController');
const { protect, authorize } = require('../middleware/authMiddleware');

// ═══════════════════════════════════════════════════════════
// INSTRUCTOR / ADMIN — create & fetch quiz (full quiz)
// ═══════════════════════════════════════════════════════════
router.post(
  '/course/:courseId',
  protect,
  authorize('instructor', 'admin'),
  upsertQuiz
);

// ═══════════════════════════════════════════════════════════
// ANY AUTHENTICATED USER — get quiz
// - Student → sanitized (correctAnswer hidden)
// - Instructor/Admin → full quiz
// Controller mein role check hai, route par sirf protect
// ═══════════════════════════════════════════════════════════
router.get(
  '/course/:courseId',
  protect,
  getQuizByCourse
);

// ═══════════════════════════════════════════════════════════
// STUDENT — attempt flow
// ═══════════════════════════════════════════════════════════
router.get(
  '/course/:courseId/start',
  protect,
  authorize('student'),
  startQuiz
);
router.post(
  '/course/:courseId/submit',
  protect,
  authorize('student'),
  submitQuiz
);
router.get(
  '/course/:courseId/attempts',
  protect,
  authorize('student'),
  getMyAttempts
);

module.exports = router;