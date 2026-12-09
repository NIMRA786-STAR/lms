const express = require('express');
const router = express.Router();
const {
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  getInstructorCourses,
  addLesson,
  getEnrolledStudents,
  getCourseAnalytics,
} = require('../controllers/courseController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');
const { upload, uploadToCloudinary } = require('../middleware/upload');
const {
  createCourseSchema,
  updateCourseSchema,
  validate,
} = require('../validators/authValidator');

// ─── PUBLIC ───
router.get('/', getAllCourses);

// ─── PROTECTED (specific before /:id) ───
router.get('/instructor/my-courses', protect, authorize('instructor', 'admin'), getInstructorCourses);
router.get('/analytics', protect, authorize('instructor', 'admin'), getCourseAnalytics);

// ✅ Upload route — buffer se Cloudinary par upload karein
router.post(
  '/upload-thumbnail',
  protect,
  authorize('instructor', 'admin'),
  upload.single('image'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
      }
      const result = await uploadToCloudinary(req.file.buffer);
      res.json({
        success: true,
        data: { url: result.secure_url, publicId: result.public_id },
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
);

// ─── Mutations ───
router.post('/', protect, authorize('instructor', 'admin'), validate(createCourseSchema), createCourse);
router.post('/:id/lessons', protect, authorize('instructor', 'admin'), addLesson);
router.get('/:id/students', protect, authorize('instructor', 'admin'), getEnrolledStudents);
router.put('/:id', protect, authorize('instructor', 'admin'), validate(updateCourseSchema), updateCourse);
router.delete('/:id', protect, authorize('instructor', 'admin'), deleteCourse);

// ─── PUBLIC :id (LAST) ───
router.get('/:id', optionalAuth, getCourseById);

module.exports = router;