# SANNIDHI – Smart Attendance System (SANNIDHI )

An enterprise-grade, commercial college ERP frontend engineered for higher education institutions. Built with React, TypeScript, Vite, Tailwind CSS, Lucide React, and Recharts. Designed with a modular architecture fully prepared for a real **Node.js + Express.js + PostgreSQL** REST backend.

---

## 🏛️ System Overview

**SANNIDHI – Smart Attendance System (SANNIDHI )** streamlines roll-call attendance, departmental hierarchies, course syllabi, faculty class assignments, student directories, statutory attendance percentage calculations, and executive audit reports.

### Key Capabilities

1. **Role-Based Portals & Route Guards:**
   - **Administrator Portal:** Executive oversight, student roster management, faculty allocations, department & course management, account provisioning, password reset policies, and institutional audit reports.
   - **Faculty Portal:** Course-specific attendance recording, historical session logs, and class turnout tracking.
   - **Student Portal:** Real-time attendance percentage compliance gauge, subject-wise attendance breakdown, session audit history, and interactive attendance calendar.
   - **Authorized Class Representative (CR) Support:** Delegated roll-call recording for designated student representatives when explicitly approved by an administrator.

2. **Centralized Attendance Calculation Engine (Phase 11):**
   - Configurable institutional rules:
     - **Present Lecture:** `+0.8` percentage points
     - **Absent Lecture:** `-2.5` percentage points
     - **Bound:** Strictly clamped between `0.0%` and `100.0%`
   - Real-time compliance badges:
     - 🟢 **Good Standing:** &ge; 75% (Eligible for university examination hall tickets)
     - 🟡 **Shortage Warning:** 65% – 74.9% (Alert notification threshold)
     - 🔴 **Critical Shortage:** < 65% (Mandatory disciplinary/parental review)

3. **Enterprise UI/UX Design (Phase 2):**
   - Academic Navy Blue (`#0F172A`, `#1E3A8A`, `#2563EB`) & crisp white aesthetic
   - Slate neutral dashboard surfaces (`#F8FAFC`)
   - Collapsible desktop sidebar with mobile drawer navigation
   - Accessible tables, badges, modals, and Recharts visualizations
   - Built-in instant role-switcher pill for easy evaluation of all three portals

4. **Production-Ready API Architecture (Phase 15):**
   - Centralized Axios client (`src/services/api/client.ts`) with Bearer token authentication and global error handling
   - Modular API services for every entity (`authApi`, `studentApi`, `facultyApi`, `departmentApi`, `subjectApi`, `classApi`, `attendanceApi`, `reportApi`, `accountApi`, `settingsApi`)
   - High-fidelity in-browser mock fallback layer (`src/mock/mockService.ts`) with `localStorage` persistence, ensuring the entire system functions immediately out-of-the-box

---

## 📂 Project Architecture

```
SANNIDHI -frontend/
├── public/
├── src/
│   ├── components/
│   │   ├── common/             # Reusable UI primitives (Badge, Button, Card, Modal)
│   │   ├── layout/             # AppLayout, Header, Sidebar
│   ├── contexts/
│   │   └── AuthContext.tsx     # Authentication state, session persistence & demo switcher
│   ├── mock/
│   │   ├── data.ts             # Realistic sample data (Departments, Faculty, Students, Sessions)
│   │   └── mockService.ts      # In-memory & LocalStorage mock backend service
│   ├── pages/
│   │   ├── admin/              # Admin Dashboard, Students, Faculty, Departments, Subjects, Classes, Accounts
│   │   ├── attendance/         # Attendance Marking, Attendance Overview/History
│   │   ├── auth/               # Enterprise Login & Account Recovery Modal
│   │   ├── faculty/            # Faculty Dashboard, Profile & Timetable
│   │   ├── reports/            # Daily, Subject, Student, Cohort Reports & CSV/Print exports
│   │   ├── settings/           # College Info, Attendance Rules, Academic Years, Timetable
│   │   └── student/            # Student Dashboard, Calendar, Profile, Attendance Log
│   ├── routes/
│   │   ├── ProtectedRoute.tsx  # Session verification guard
│   │   └── RoleGuard.tsx      # Role-based route permission guard
│   ├── schemas/                # Zod schemas for forms (Login, Student, Faculty, Subject, etc.)
│   ├── services/
│   │   └── api/                # Axios client & modular API service abstractions
│   ├── types/                  # TypeScript interface definitions for all domains
│   ├── utils/
│   │   ├── attendanceCalculator.ts # Centralized +0.8 / -2.5 attendance logic
│   │   └── helpers.ts          # CSV export, date formatters, cn twMerge utility
│   ├── App.tsx                 # Full application routing matrix
│   ├── index.css               # Tailwind CSS & print styles
│   └── main.tsx                # React application entry point
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## 🚀 Installation & Running

### Prerequisites
- **Node.js** (v18.0.0 or higher recommended)
- **npm** (v9.0.0 or higher)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create or verify `.env`:
```env
VITE_APP_NAME="SANNIDHI – Smart Attendance System"
VITE_APP_SHORT_NAME="SANNIDHI "
VITE_API_BASE_URL="http://localhost:5000/api"
VITE_ENABLE_MOCK_FALLBACK="true"
VITE_APP_VERSION="1.0.0"
```

### 3. Run Development Server
```bash
npm run dev
```
The application will launch at: **`http://localhost:3000/`** (or `http://127.0.0.1:3000/`).

### 4. Build for Production
```bash
npm run build
```

---

## 🔑 Demo Access Credentials

The login screen features **one-click demo login buttons** for instant evaluation:

| Portal | Username / ID | Password | Role & Permissions |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin` | `password123` | Full ERP administrative & auditing access |
| **Faculty Member** | `CSD0001` | `password123` | Dr. Ramesh Sharma (CSE Department Professor & HOD) |
| **Student (CR)** | `21CS001` | `password123` | Aarav Sharma (3rd Year CSE • Authorized Class Rep) |

---

## 📋 Completed Modules Checklist

- [x] **Phase 1: Technology Stack:** React 18, TypeScript, Vite, Tailwind CSS, React Router DOM 6, Axios, Lucide React, Recharts, React Hook Form, Zod.
- [x] **Phase 2: UI/UX Design:** Navy blue `#0F172A` / `#1E3A8A` / `#2563EB` enterprise ERP theme, light grey dashboard backgrounds `#F8FAFC`, collapsible sidebar, responsive layout, subtle card elevation.
- [x] **Phase 3: Authentication:** Professional login screen with SANNIDHI  logo, Roll No / Faculty ID / Admin ID inputs, show/hide password, remember me, forgot password modal, Zod validation, error handling, quick demo account switcher.
- [x] **Phase 4: Admin Dashboard:** KPI cards (total students, faculty, departments, classes, today's roll call, overall attendance %), Weekly Attendance AreaChart, Department-wise BarChart, Class-wise turnout, Recent activities feed.
- [x] **Phase 5: Student Management:** Full CRUD, multi-criteria filtering (department, year, section, status), search, status activation toggle, downloadable CSV sample, bulk CSV file importer with live preview table, student profile modal.
- [x] **Phase 6: Faculty Management:** Full CRUD, assign Faculty ID, assign department, assign courses & class sections, profile modal, account status toggle.
- [x] **Phase 7: Department, Subject & Class Management:** Complete management for departments, curriculum subjects with codes, credit hours, semesters, and class sections with designated Class Representatives.
- [x] **Phase 8: Faculty Dashboard:** Teaching timetable summary, assigned subjects & classes, quick roll call launch buttons, period-wise attendance, historical session log.
- [x] **Phase 9: Student Dashboard:** Student profile, overall attendance gauge, present/absent class counts, subject-wise progress bars, session history log, and interactive attendance calendar.
- [x] **Phase 10: Attendance Marking:** Multi-field selector (Dept, Subject, Year, Section, Date, Period 1-7), Mark All Present / Absent, individual student toggle, duplicate session detection with edit overwrite warning, confirmation modal before saving.
- [x] **Phase 11: Attendance Calculation:** Centralized calculation utility with project rules (+0.8 present, -2.5 absent, 0%-100% bounds, status thresholds & badges).
- [x] **Phase 12: Reports & Analytics:** Student-wise, Daily session, Subject-wise, Class-wise, Period-wise, and Monthly reports; multi-criteria date/department/year filters, Recharts pie and bar visualizations, CSV export, and clean printable PDF view.
- [x] **Phase 13: Account Management:** Provision credentials with temporary passwords, reset passwords with forced next-login password change flag, view first-time setup status, activate/deactivate accounts.
- [x] **Phase 14: Settings:** College branding, AICTE/university affiliation, academic calendars, attendance calculation rule parameters, period bell timings, profile security.
- [x] **Phase 15: API Integration Architecture:** Centralized Axios instance with JWT interceptors, base URL environment variable, structured endpoints for all 9 core services, and mock fallback layer.
- [x] **Phase 16: Demo Data:** Realistic sample departments (CSE, ECE, MECH, CIVIL, IT), faculty members, students, subjects, classes, historical sessions across previous weeks.
- [x] **Phase 17: SMS Exclusion:** No external SMS gateways/Twilio implemented per instructions, retaining parent and student contact fields for records.
- [x] **Phase 18: Clean Modular Architecture:** Reusable components, types, schemas, services, and hooks.
- [x] **Phase 19: Autonomous Testing:** Clean TypeScript compilation with 0 errors, production build verified, server verified running.

---

## 🔌 Backend Integration Blueprint (Node.js + Express + PostgreSQL)

The frontend is ready for a Node.js + Express + PostgreSQL REST backend. When connecting the backend:

1. **Set Environment Flag:**
   ```env
   VITE_ENABLE_MOCK_FALLBACK=false
   VITE_API_BASE_URL=http://localhost:5000/api
   ```
2. **PostgreSQL Database Schema:**
   - `users` (id, username, password_hash, role, email, is_active, must_change_password, created_at)
   - `departments` (id, code, name, description, head_of_department, created_at)
   - `students` (id, user_id, full_name, roll_number, email, phone, parent_name, parent_phone, department_id, academic_year, year, section, admission_year, status, is_cr, cr_authorized)
   - `faculty` (id, user_id, faculty_id, full_name, email, phone, department_id, designation, qualification, status, joining_date)
   - `subjects` (id, code, name, department_id, academic_year, semester, year, credits, type, assigned_faculty_id)
   - `class_sections` (id, department_id, year, section, academic_year, cr_student_id, cr_authorized, room_number)
   - `attendance_sessions` (id, department_id, year, section, subject_id, date, period, marked_by_user_id, marked_by_role, created_at)
   - `attendance_entries` (id, session_id, student_id, status, remarks)
3. **Authentication Token:**
   - Endpoints should issue a JWT token signed by Express and validated in the `Authorization: Bearer <token>` header handled automatically by `src/services/api/client.ts`.

---

## ⚠️ Known Limitations
- The application currently operates with high-fidelity mock data and `localStorage` state persistence until connected to a live PostgreSQL database.
- SMS and email notification gateways were excluded by design (Phase 17).
