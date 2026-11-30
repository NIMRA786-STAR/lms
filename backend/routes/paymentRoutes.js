const express = require('express');
const router = express.Router();
const {
  createCheckoutSession,
  verifySession,
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/authMiddleware');

// ═══════════════════════════════════════════════════════════
// Mounted at /api/payment in server.js
// Effective routes:
//   POST /api/payment/checkout/:id      — student starts Stripe checkout
//   GET  /api/payment/verify/:sessionId — verify after payment
// ═══════════════════════════════════════════════════════════

// Create Stripe Checkout Session — student only
router.post(
  '/checkout/:id',
  protect,
  authorize('student'),
  createCheckoutSession
);

// Verify a completed session — logged-in owner only
router.get('/verify/:sessionId', protect, verifySession);

module.exports = router;