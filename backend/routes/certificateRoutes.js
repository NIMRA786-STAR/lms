const express = require('express');
const router = express.Router();
const {
  getMyCertificates,
  verifyCertificate,
  downloadCertificatePdf,
} = require('../controllers/certificateController');
const { protect } = require('../middleware/authMiddleware');
const { publicVerifyLimiter } = require('../middleware/security');

// Protected: user's own certificates
router.get('/my', protect, getMyCertificates);

router.get('/:certificateId/pdf', protect, downloadCertificatePdf);

// Public: verify by certificateId
router.get('/verify/:certificateId', publicVerifyLimiter, verifyCertificate);

module.exports = router;