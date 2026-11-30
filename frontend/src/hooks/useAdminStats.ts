import { useEffect, useState } from 'react';
import axios from 'axios';
import api from '../utils/axios';

export interface PopularCourse {
  _id: string;
  title: string;
  enrolledStudents?: string[];
}

export interface AdminStats {
  users: {
    total: number;
    students: number;
    instructors: number;
    admins: number;
    newLast30Days: number;
  };
  courses: { total: number; newLast30Days: number };
  enrollments: { total: number };
  popularCourses: PopularCourse[];
}

export const useAdminStats = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get<{ success: boolean; stats: AdminStats }>(
          '/admin/stats'
        );
        if (!cancelled) setStats(res.data.stats);
      } catch (err: unknown) {
        if (!cancelled) {
          const msg = axios.isAxiosError(err)
            ? err.response?.data?.message || 'Failed to load stats'
            : 'Failed to load stats';
          setError(msg);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { stats, loading, error };
};