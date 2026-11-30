# 🎓 LMS — Learning Management System

A full-stack Learning Management System built with **React + TypeScript + Node.js + MongoDB + Stripe**.

![CI](https://github.com/YOUR_USERNAME/learning-management-system/actions/workflows/ci.yml/badge.svg)

---

## ✨ Features

### Student
- 🔐 JWT authentication (register/login/forgot-password)
- 📚 Browse & enroll in courses (free + paid via Stripe)
- 📹 Video lessons (YouTube, Vimeo, direct URL)
- 📊 Progress tracking with auto-completion
- 🏆 Final quiz with certificate issuance
- 📄 Download PDF certificates
- 🌙 Dark/light theme toggle
- 👤 Editable profile with password change

### Instructor
- 🎨 Create/edit courses with thumbnails
- 📝 Add/edit/delete lessons
- 👥 View enrolled students with progress
- 📈 Course analytics (revenue, completion rate)
- 🎯 Create quizzes (MCQ with 4 options)

### Admin
- 👥 Manage users (change role, delete)
- 📚 Manage courses (view, delete)
- 📊 Platform analytics dashboard

### System
- 🔒 Role-based access control (RBAC)
- 🛡️ Rate limiting (auth, password reset, payments)
- 💳 Stripe checkout with webhook verification
- 📧 Transactional emails (enrollment, certificate)
- 🎨 Responsive design (Bootstrap + Tailwind)
- 🌗 CSS variable-based theming

---

## 🛠️ Tech Stack

**Frontend:**
- React 18 + TypeScript
- Vite 6
- React Router v6
- Bootstrap 5 + Tailwind CSS 4
- Axios + React Hot Toast
- Vitest + Testing Library

**Backend:**
- Node.js + Express
- MongoDB + Mongoose
- JWT (jsonwebtoken)
- Zod (validation)
- Nodemailer (email)
- Puppeteer (PDF generation)
- Stripe API
- Multer + Cloudinary (uploads)
- Jest + Supertest

**DevOps:**
- GitHub Actions (CI/CD)
- Vercel (deployment)
- MongoDB Atlas (database)

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- MongoDB (local or Atlas)
- Stripe account (test mode)
- Gmail account (App Password)

### 1. Clone & install
```bash
git clone https://github.com/YOUR_USERNAME/learning-management-system.git
cd learning-management-system

# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install