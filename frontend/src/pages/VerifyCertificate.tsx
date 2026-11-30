import React, { useEffect, useState } from 'react';
import { Container, Card, Spinner, Alert, Badge } from 'react-bootstrap';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import {
  FaCheckCircle,
  FaTimesCircle,
  FaTrophy,
  FaArrowLeft,
  FaCalendarAlt,
} from 'react-icons/fa';
import IconButton from '../components/IconButton';

interface CertificateData {
  certificateId: string;
  score: number;
  issuedAt: string;
  course: { _id: string; title: string };
  student: { name: string };
}

const VerifyCertificate: React.FC = () => {
  const { certificateId } = useParams<{ certificateId: string }>();
  const [cert, setCert] = useState<CertificateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!certificateId) {
      setError('No certificate ID provided');
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const res = await axios.get(`/api/certificates/verify/${certificateId}`);
        setCert(res.data.data);
      } catch (err: unknown) {
        const msg = axios.isAxiosError(err)
          ? err.response?.data?.message || 'Certificate not found'
          : 'Certificate not found';
        setError(msg);
      } finally {
        setLoading(false);
      }
    })();
  }, [certificateId]);

  if (loading) {
    return (
      <Container className="text-center py-5">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Verifying certificate…</p>
      </Container>
    );
  }

  return (
    <Container className="py-5" style={{ maxWidth: 600 }}>
      <Card className="text-center p-5 shadow-sm border-0" style={{ borderRadius: 20 }}>
        {error ? (
          <>
            <FaTimesCircle size={64} color="#ef4444" />
            <h2 className="mt-3 mb-2">Invalid Certificate</h2>
            <Alert variant="danger" className="mt-3">{error}</Alert>
            <Link to="/" className="text-decoration-none mt-3">
              <IconButton icon={FaArrowLeft} label="Back to Home" variant="primary" />
            </Link>
          </>
        ) : cert ? (
          <>
            <FaCheckCircle size={80} color="#48bb78" />
            <h2 className="mt-3 mb-2">Certificate Verified ✅</h2>
            <p className="text-muted mb-4">This certificate is authentic</p>

            <div
              className="p-4 mb-3"
              style={{
                background: 'linear-gradient(135deg, #667eea15, #764ba215)',
                borderRadius: 16,
              }}
            >
              <FaTrophy size={48} color="#f59e0b" />
              <h4 className="mt-2 mb-1">{cert.course.title}</h4>
              <p className="text-muted mb-2">Awarded to</p>
              <h3 className="mb-3">{cert.student.name}</h3>
              <Badge bg="success" style={{ fontSize: '1rem', padding: '8px 16px' }}>
                Score: {cert.score}%
              </Badge>
            </div>

            <div className="d-flex justify-content-between small text-muted">
              <span>
                <FaCalendarAlt /> Issued: {new Date(cert.issuedAt).toLocaleDateString()}
              </span>
              <span>ID: {cert.certificateId}</span>
            </div>
          </>
        ) : null}
      </Card>
    </Container>
  );
};

export default VerifyCertificate;