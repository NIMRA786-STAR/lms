const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  question: { type: String, required: true, trim: true },
  options: {
    type: [String],
    required: true,
    validate: [
      (arr) => Array.isArray(arr) && arr.length === 4,
      'Exactly 4 options required',
    ],
  },
  // ✅ correctAnswer = index (0, 1, 2, 3) — not option text
  correctAnswer: {
    type: Number,
    required: true,
    min: [0, 'Correct answer index must be 0-3'],
    max: [3, 'Correct answer index must be 0-3'],
  },
  points: { type: Number, default: 1, min: 1 },
});

const quizSchema = new mongoose.Schema({
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
    unique: true,
  },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  questions: {
    type: [questionSchema],
    validate: [
      (arr) => Array.isArray(arr) && arr.length > 0,
      'At least one question is required',
    ],
  },
  passingScore: {
    type: Number,
    default: 70,
    min: [0, 'Passing score must be >= 0'],
    max: [100, 'Passing score must be <= 100'],
  },
  duration: { type: Number, default: 15, min: 0 },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.models.Quiz || mongoose.model('Quiz', quizSchema);