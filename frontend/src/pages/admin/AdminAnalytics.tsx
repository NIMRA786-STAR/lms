import React from 'react';
import { Container, Row, Col, Card, Spinner, Alert, Table } from 'react-bootstrap';
import { useAdminStats } from '../../hooks/useAdminStats';
import { FaChartBar, FaUsers, FaBook, FaUserPlus } from 'react-icons/fa';

const AdminAnalytics = () => {
  const { stats, loading, error } = useAdminStats();

  if (loading) {
    return (
      <Container className="text-center py-5">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Loading analytics…</p>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="py-4">
        <Alert variant="danger">{error}</Alert>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <h2 className="section-heading mb-4 d-flex align-items-center gap-2">
        <FaChartBar color="#667eea" /> Analytics Overview
      </h2>

      <Row className="mb-4 g-3">
        <Col md={4}>
          <Card className="stat-card-modern gradient-primary">
            <h1><FaUsers /> {stats?.users.total ?? 0}</h1>
            <p>Total Users</p>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="stat-card-modern gradient-success">
            <h1><FaBook /> {stats?.courses.total ?? 0}</h1>
            <p>Total Courses</p>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="stat-card-modern gradient-info">
            <h1><FaUserPlus /> {stats?.enrollments.total ?? 0}</h1>
            <p>Enrollments</p>
          </Card>
        </Col>
      </Row>

      <Row className="mb-4 g-3">
        <Col md={4}>
          <Card className="card-modern text-center">
            <Card.Body>
              <h6 className="text-muted">Students</h6>
              <h2 className="mb-0">{stats?.users.students ?? 0}</h2>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="card-modern text-center">
            <Card.Body>
              <h6 className="text-muted">Instructors</h6>
              <h2 className="mb-0">{stats?.users.instructors ?? 0}</h2>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="card-modern text-center">
            <Card.Body>
              <h6 className="text-muted">Admins</h6>
              <h2 className="mb-0">{stats?.users.admins ?? 0}</h2>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Card className="card-modern">
        <Card.Body>
          <h5 className="mb-3">Popular Courses</h5>
          {stats?.popularCourses && stats.popularCourses.length > 0 ? (
            <Table responsive hover>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Course</th>
                  <th className="text-end">Enrolled Students</th>
                </tr>
              </thead>
              <tbody>
                {stats.popularCourses.map((c, i) => (
                  <tr key={c._id}>
                    <td>{i + 1}</td>
                    <td>{c.title}</td>
                    <td className="text-end">{c.enrolledStudents?.length ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <p className="mb-0 text-muted">No courses yet.</p>
          )}
        </Card.Body>
      </Card>
    </Container>
  );
};

export default AdminAnalytics;