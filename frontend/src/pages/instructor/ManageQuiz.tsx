import React, { useState, useEffect, ChangeEvent } from 'react';
import {
  Container, Card, Form, Button, Spinner, Alert, Badge, Row, Col,
} from 'react-bootstrap';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import IconButton from '../../components/IconButton';
import {
  FaPlus, FaTrash, FaSave, FaArrowLeft, FaCheckCircle, FaEdit,
} from 'react-icons/fa';
import { notify } from '../../utils/notify';

// ─── Types ───
interface QuestionForm {
  question: string;
  options: string[];
  correctAnswer: number; // ⬅ NUMBER (index 0-3), not string
  points: number;
}

interface QuizQuestionAPI {
  _id?: string;
  question: string;
  options: string[];
  // Backend purana data string bhi ho sakta hai
  correctAnswer: number | string;
  points?: number;
}

interface QuizResponse {
  _id: string;
  title: string;
  description?: string;
  passingScore: number;
  duration: number;
  questions: QuizQuestionAPI[];
}

const EMPTY_QUESTION = (): QuestionForm => ({
  question: '',
  options: ['', '', '', ''],
  correctAnswer: -1, // -1 = not selected
  points: 1,
});

// ⬇⬇ Helper: purane string correctAnswer ko index mein convert karein
const normalizeCorrectAnswer = (
  raw: number | string | undefined,
  options: string[]
): number => {
  if (raw === undefined || raw === null) return -1;
  // Already number
  if (typeof raw === 'number') {
    return raw >= 0 && raw <= 3 ? raw : -1;
  }
  // Numeric string like "2"
  const asNum = Number(raw);
  if (!Number.isNaN(asNum) && asNum >= 0 && asNum <= 3) return asNum;
  // Option text match
  const idx = options.findIndex((o) => o === raw);
  return idx;
};

const ManageQuiz: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();

  const [title, setTitle] = useState('Final Quiz');
  const [description, setDescription] = useState('');
  const [passingScore, setPassingScore] = useState(70);
  const [duration, setDuration] = useState(10);
  const [questions, setQuestions] = useState<QuestionForm[]>([EMPTY_QUESTION()]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchQuiz();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const fetchQuiz = async () => {
    try {
      const res = await axios.get<{ data: QuizResponse }>(
        `/api/quizzes/course/${courseId}`
      );
      const q = res.data.data;
      setTitle(q.title || 'Final Quiz');
      setDescription(q.description || '');
      setPassingScore(q.passingScore ?? 70);
      setDuration(q.duration ?? 10);
      setQuestions(
        q.questions?.length
          ? q.questions.map((item) => {
              const options =
                item.options && item.options.length === 4
                  ? item.options
                  : ['', '', '', ''];
              return {
                question: item.question,
                options,
                correctAnswer: normalizeCorrectAnswer(item.correctAnswer, options),
                points: item.points ?? 1,
              };
            })
          : [EMPTY_QUESTION()]
      );
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.status !== 404) {
        setError('Failed to load quiz');
      }
    } finally {
      setLoading(false);
    }
  };

  const updateQuestion = (
    index: number,
    field: keyof QuestionForm,
    value: string | number
  ) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === index ? { ...q, [field]: value } : q))
    );
  };

  const updateOption = (qIndex: number, oIndex: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q;
        const newOptions = q.options.map((o, j) => (j === oIndex ? value : o));
        // Agar jo option edit hua tha wahi correct tha, to index preserve rahega.
        return { ...q, options: newOptions };
      })
    );
  };

  const addQuestion = () =>
    setQuestions((prev) => [...prev, EMPTY_QUESTION()]);

  const removeQuestion = (index: number) => {
    if (questions.length === 1) {
      notify.warning('At least one question is required');
      return;
    }
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const validate = (): string | null => {
    if (!title.trim()) return 'Quiz title is required';
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question.trim())
        return `Question ${i + 1}: question text is required`;
      if (q.options.some((o) => !o.trim()))
        return `Question ${i + 1}: all 4 options are required`;
      if (q.correctAnswer < 0 || q.correctAnswer > 3)
        return `Question ${i + 1}: pick a correct answer (A/B/C/D)`;
    }
    return null;
  };

  const handleSave = async () => {
    setError('');
    setSuccess('');
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      notify.warning(validationError);
      return;
    }

    setSaving(true);
    try {
      // ✅ FIX: correctAnswer ko NUMBER (index) ke form mein bhejein
      const payload = {
        title,
        description,
        passingScore,
        duration,
        questions: questions.map((q) => ({
          question: q.question.trim(),
          options: q.options.map((o) => o.trim()),
          correctAnswer: q.correctAnswer, // ⬅ NUMBER 0-3
          points: q.points || 1,
        })),
      };

      await axios.post(`/api/quizzes/course/${courseId}`, payload);
      setSuccess('Quiz saved successfully!');
      notify.success('Quiz saved');
      setTimeout(() => navigate('/instructor/dashboard'), 1500);
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err)
        ? err.response?.data?.message
        : 'Failed to save quiz';
      setError(msg || 'Failed to save quiz');
      notify.error(msg || 'Failed to save quiz');
    } finally {
      setSaving(false);
    }
  };

  const handleScoreChange = (e: ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value);
    setPassingScore(Math.max(0, Math.min(100, v)));
  };

  const handleDurationChange = (e: ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value);
    setDuration(Math.max(0, v));
  };

  if (loading) {
    return (
      <Container className="text-center py-5">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3">Loading quiz…</p>
      </Container>
    );
  }

  return (
    <Container className="py-4" style={{ maxWidth: 900 }}>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h2 className="d-flex align-items-center gap-2 mb-0">
          <FaEdit color="#667eea" /> Manage Quiz
        </h2>
        <IconButton
          icon={FaArrowLeft}
          label="Back"
          outline
          onClick={() => navigate('/instructor/dashboard')}
        />
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      {/* ── Quiz settings ── */}
      <Card className="card-modern mb-4">
        <Card.Body className="p-4">
          <h5 className="mb-3">Quiz Settings</h5>
          <Row className="g-3">
            <Col md={6}>
              <Form.Group>
                <Form.Label>Quiz Title *</Form.Label>
                <Form.Control
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Final Course Quiz"
                />
              </Form.Group>
            </Col>
            <Col md={3}>
              <Form.Group>
                <Form.Label>Passing Score (%)</Form.Label>
                <Form.Control
                  type="number"
                  min={0}
                  max={100}
                  value={passingScore}
                  onChange={handleScoreChange}
                />
              </Form.Group>
            </Col>
            <Col md={3}>
              <Form.Group>
                <Form.Label>Duration (min)</Form.Label>
                <Form.Control
                  type="number"
                  min={0}
                  value={duration}
                  onChange={handleDurationChange}
                  placeholder="0 = no limit"
                />
              </Form.Group>
            </Col>
            <Col md={12}>
              <Form.Group>
                <Form.Label>Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description shown to students"
                />
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* ── Questions header ── */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="mb-0">Questions ({questions.length})</h5>
        <IconButton
          icon={FaPlus}
          label="Add Question"
          variant="success"
          size="sm"
          onClick={addQuestion}
        />
      </div>

      {/* ── Question list ── */}
      {questions.map((q, qIndex) => (
        <Card key={qIndex} className="card-modern mb-3">
          <Card.Body className="p-4">
            <div className="d-flex justify-content-between align-items-start mb-3">
              <Badge
                bg="primary"
                style={{ fontSize: '1rem', padding: '8px 14px', borderRadius: 10 }}
              >
                Question {qIndex + 1}
              </Badge>
              <IconButton
                icon={FaTrash}
                variant="danger"
                size="sm"
                onClick={() => removeQuestion(qIndex)}
                disabled={questions.length === 1}
              />
            </div>

            <Form.Group className="mb-3">
              <Form.Label>Question Text *</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={q.question}
                onChange={(e) => updateQuestion(qIndex, 'question', e.target.value)}
                placeholder="Enter your question"
              />
            </Form.Group>

            <Form.Label className="fw-semibold">
              Options (select the correct one)
            </Form.Label>
            {q.options.map((opt, oIndex) => {
              const isCorrect = q.correctAnswer === oIndex;
              return (
                <div key={oIndex} className="d-flex align-items-center gap-2 mb-2">
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      background: isCorrect ? '#48bb78' : '#edf2f7',
                      color: isCorrect ? 'white' : '#4a5568',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      flexShrink: 0,
                    }}
                  >
                    {String.fromCharCode(65 + oIndex)}
                  </span>
                  <Form.Control
                    value={opt}
                    onChange={(e) => updateOption(qIndex, oIndex, e.target.value)}
                    placeholder={`Option ${String.fromCharCode(65 + oIndex)}`}
                  />
                  <Button
                    variant={isCorrect ? 'success' : 'outline-secondary'}
                    size="sm"
                    onClick={() => updateQuestion(qIndex, 'correctAnswer', oIndex)}
                    disabled={!opt.trim()}
                    title="Mark as correct answer"
                  >
                    <FaCheckCircle />
                  </Button>
                </div>
              );
            })}

            <div className="d-flex align-items-center gap-2 mt-2 flex-wrap">
              <Form.Label className="mb-0 small text-muted">
                Correct answer:
              </Form.Label>
              <Badge bg={q.correctAnswer >= 0 ? 'success' : 'secondary'}>
                {q.correctAnswer >= 0
                  ? `${String.fromCharCode(65 + q.correctAnswer)} — ${q.options[q.correctAnswer] || '(empty)'}`
                  : 'Not set'}
              </Badge>
              <Form.Group className="ms-auto" style={{ width: 120 }}>
                <Form.Control
                  type="number"
                  min={1}
                  value={q.points}
                  onChange={(e) =>
                    updateQuestion(qIndex, 'points', Number(e.target.value))
                  }
                  size="sm"
                />
              </Form.Group>
              <small className="text-muted">points</small>
            </div>
          </Card.Body>
        </Card>
      ))}

      {/* ── Footer buttons ── */}
      <div className="d-flex gap-2 justify-content-end mt-4">
        <IconButton
          icon={FaArrowLeft}
          label="Cancel"
          outline
          onClick={() => navigate('/instructor/dashboard')}
        />
        <IconButton
          icon={FaSave}
          label={saving ? 'Saving…' : 'Save Quiz'}
          variant="primary"
          onClick={handleSave}
          disabled={saving}
        />
      </div>
    </Container>
  );
};

export default ManageQuiz;