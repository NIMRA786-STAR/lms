// ═══════════════════════════════════════════════════════════
// CENTRAL TYPES — single source of truth
// ═══════════════════════════════════════════════════════════

// ─── Auth ───
export type UserRole = 'student' | 'instructor' | 'admin';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  bio?: string;
  phone?: string;
  location?: string;
  occupation?: string;
  profilePicture?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  token: string;
}

// ─── Course ───
export const CATEGORIES = [
  'Programming',
  'Python',
  'Design',
  'Business',
  'Marketing',
  'SEO',
  'Data Science',
  'DevOps',
  'Cybersecurity',
  'Other',
] as const;

export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;

export type Category = (typeof CATEGORIES)[number];
export type Level = (typeof LEVELS)[number];

export interface Lesson {
  _id: string;
  title: string;
  content: string;
  videoUrl?: string;
  duration?: string;
  order?: number;
  locked?: boolean;
}

export interface Course {
  _id: string;
  title: string;
  description: string;
  // ✅ FIX: User | string (not Pick<User, ...>) — matches useCourseImage + backend populate shape
  instructor: User | string;
  category: Category;
  price: number;
  duration: string;
  level: Level;
  thumbnail: string;
  lessons: Lesson[];
  enrolledStudents: string[];
  createdAt: string;
}

// ─── Enrollment ───
export type EnrollmentStatus = 'active' | 'completed' | 'dropped';

export interface Enrollment {
  _id: string;
  student: string;
  course: Course | string;   // ✅ can be populated or just an ID
  progress: number;
  completedLessons: Array<string | { _id: string }>;
  enrolledAt: string;
  status: EnrollmentStatus;
}

// ─── Quiz ───
export interface QuizQuestion {
  _id: string;
  question: string;
  options: string[];
  points: number;
}

export interface Quiz {
  _id: string;
  title: string;
  description?: string;
  passingScore: number;
  duration: number;
  questions: QuizQuestion[];
}

export interface QuizResult {
  score: number;
  totalPoints: number;
  percentage: number;
  passed: boolean;
  passingScore: number;
  certificateIssued: boolean;
}

// ─── Certificate ───
export interface Certificate {
  _id: string;
  certificateId: string;
  score: number;
  issuedAt: string;
  course: {
    _id: string;
    title: string;
    category: Category;
  };
  student?: Pick<User, '_id' | 'name' | 'email'>;
}

// ─── API response wrappers ───
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  count?: number;
  message?: string;
}

export interface ApiError {
  success: false;
  message: string;
  errors?: Array<{ field: string; message: string }>;
}