const Certificate = require('../models/Certificate');
const Course = require('../models/Course');
const User = require('../models/User');
const { generateCertificatePdf } = require('../utils/certificatePdf');

// GET /api/certificates/my
const getMyCertificates = async (req, res) => {
  try {
    const certs = await Certificate.find({ student: req.user._id })
      .populate({ path: 'course', select: 'title instructor category' })
      .sort({ issuedAt: -1 });

    res.json({ success: true, count: certs.length, data: certs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/certificates/verify/:certificateId  (PUBLIC)
const verifyCertificate = async (req, res) => {
  try {
    const cert = await Certificate.findOne({
      certificateId: req.params.certificateId
    })
      .populate({ path: 'course', select: 'title instructor' })
      .populate({ path: 'student', select: 'name' });

    if (!cert) {
      return res.status(404).json({ success: false, message: 'Certificate not found' });
    }

    res.json({ success: true, data: cert });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const downloadCertificatePdf = async (req, res) => {
  try {
    const cert = await Certificate.findOne({
      certificateId: req.params.certificateId
    })
      .populate({ path: 'course', select: 'title' })
      .populate({ path: 'student', select: 'name email' });

    if (!cert) {
      return res.status(404).json({ success: false, message: 'Certificate not found' });
    }

    const isOwner = cert.student._id.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const issuedDate = new Date(cert.issuedAt).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });

    const pdfBuffer = await generateCertificatePdf({
      studentName: cert.student.name,
      courseTitle: cert.course.title,
      score: cert.score,
      certificateId: cert.certificateId,
      issuedDate,
    });

    // ✅ CRITICAL FIX: Proper binary response headers
    const filename = `Certificate-${cert.course.title.replace(/[^\w]/g, '-')}.pdf`;
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Content-Transfer-Encoding', 'binary');  

    
    res.end(pdfBuffer, 'binary');
    
  } catch (err) {
    console.error('PDF download failed:', err.message);
    res.status(500).json({ success: false, message: 'Failed to generate certificate PDF' });
  }
};

module.exports = {
  getMyCertificates,
  verifyCertificate,
  downloadCertificatePdf,
};