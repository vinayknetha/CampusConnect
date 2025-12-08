# Campus One - Technical Documentation

## Table of Contents
1. [System Overview](#system-overview)
2. [User Roles & Permissions](#user-roles--permissions)
3. [Features by Role](#features-by-role)
4. [Database Schema](#database-schema)
5. [API Endpoints](#api-endpoints)
6. [Authentication & Authorization](#authentication--authorization)
7. [Technical Architecture](#technical-architecture)
8. [Key Components](#key-components)

---

## System Overview

Campus One is a comprehensive Smart University Management System designed to handle 6,000-10,000 users. It provides:

- **Smart Attendance Management** with QR code scanning and geolocation verification
- **Role-based Access Control** with multi-role support per user
- **Emergency Alert Broadcasting** system
- **Announcements** with flexible targeting (all users, roles, departments, courses, individuals)
- **Survey Management** with analytics
- **Course & Enrollment Management**
- **Hierarchical Organization Management**
- **In-app Notifications**
- **System Settings & Configuration**

---

## User Roles & Permissions

### Available Roles
| Role | Description | Access Level |
|------|-------------|--------------|
| `super_admin` | System administrator | Full access to all features |
| `dept_admin` | Department administrator | Department-scoped management |
| `faculty` | Teaching staff | Course & attendance management |
| `staff` | Non-teaching staff | Limited access |
| `student` | Enrolled students | View own data, mark attendance |

### Multi-Role Support
Users can have multiple roles simultaneously (e.g., a faculty member who is also a dept_admin). The active role can be switched at runtime.

---

## Features by Role

### Super Admin Features
- **Dashboard**: System-wide statistics, active alerts, overall attendance metrics
- **User Management**: Create, update, deactivate users; assign roles
- **Department Management**: Create/edit departments, assign department heads
- **Course Management**: Full CRUD operations on all courses
- **Emergency Alerts**: Create, broadcast, and resolve emergency alerts
- **Announcements**: Create announcements with flexible targeting
- **Surveys**: Create and manage surveys, view all responses
- **System Settings**: Configure institution name, contact info, attendance settings
- **Holiday Management**: Define academic calendar holidays
- **Building Management**: Manage campus buildings and rooms

### Department Admin Features
- **Dashboard**: Department-specific statistics and metrics
- **User Management**: Manage users within their department
- **Course Management**: Manage courses within their department
- **Announcements**: Create department-wide announcements
- **Surveys**: Create surveys for department members
- **Reports**: View department attendance and performance reports

### Faculty Features
- **Dashboard**: Personal teaching schedule, class statistics
- **Smart Attendance**:
  - **QR Code Mode**: Generate rotating QR codes for students to scan
  - **Live List**: Real-time view of present/absent students
  - **Manual Marking**: Mark individual student attendance
  - **Geofence**: Location-verified attendance (optional)
- **Course View**: View assigned courses with enrollment details
- **Announcements**: Create course-specific announcements
- **Calendar**: View teaching schedule and class meetings
- **Profile**: View/edit personal and professional information

### Staff Features
- **Dashboard**: Work-related information and notifications
- **Announcements**: View relevant announcements
- **Profile**: View/edit personal information

### Student Features
- **Dashboard**: Enrolled courses, attendance percentage, upcoming classes
- **Smart Attendance**: 
  - **QR Scanner**: Scan faculty-generated QR codes to mark attendance
  - View attendance history with present/absent/late status
- **Courses**: View enrolled courses and schedules
- **Announcements**: View targeted announcements
- **Surveys**: Respond to assigned surveys
- **Calendar**: View class schedule
- **Notifications**: View all notifications
- **Profile**: View/edit personal information

---

## Database Schema

### Core Tables

#### users
Primary user table with multi-role support.
```
id: varchar (UUID, PK)
name: text
email: text (unique)
phone: text
password: text
roles: text[] (array of roles)
avatar: text
title: text
dept: text
reportsTo: varchar (FK -> users.id)
isActive: boolean
createdBy, createdAt, modifiedBy, updatedAt
```

#### departments
Academic departments.
```
id: varchar (UUID, PK)
name: text (unique)
code: text (unique)
headId: varchar (FK -> users.id)
description: text
createdBy, createdAt, modifiedBy, updatedAt
```

#### courses
Course catalog.
```
id: varchar (UUID, PK)
code: text (unique)
name: text
departmentId: varchar (FK -> departments.id)
schedule: text
room: text
building: text
semester: text
maxStudents: integer
createdBy, createdAt, modifiedBy, updatedAt
```

### Assignment & Enrollment Tables

#### course_faculty
Many-to-many relationship for faculty course assignments.
```
id: varchar (UUID, PK)
courseId: varchar (FK -> courses.id)
facultyId: varchar (FK -> users.id)
isPrimary: boolean
assignedAt: timestamp
```

#### course_enrollments
Student course enrollments.
```
id: varchar (UUID, PK)
courseId: varchar (FK -> courses.id)
studentId: varchar (FK -> users.id)
enrolledAt: timestamp
```

#### course_meetings
Structured class schedule.
```
id: varchar (UUID, PK)
courseId: varchar (FK -> courses.id)
dayOfWeek: integer (0=Sunday to 6=Saturday)
startTime: text (e.g., "09:00")
endTime: text (e.g., "10:30")
room: text
building: text
meetingType: text ('lecture', 'lab', 'tutorial', 'seminar')
isActive: boolean
```

### Attendance Tables

#### attendance_sessions
QR-based attendance sessions initiated by faculty.
```
id: varchar (UUID, PK)
courseId: varchar (FK -> courses.id)
facultyId: varchar (FK -> users.id)
token: text (unique, rotating)
status: text ('active', 'expired', 'closed')
startsAt: timestamp
expiresAt: timestamp
refreshInterval: integer (seconds, default 30)
```

#### attendance_records
Individual attendance records.
```
id: varchar (UUID, PK)
courseId: varchar (FK -> courses.id)
studentId: varchar (FK -> users.id)
sessionId: varchar (FK -> attendance_sessions.id)
status: text ('present', 'absent', 'late', 'pending')
markedAt: timestamp
markedBy: varchar (FK -> users.id)
method: text ('qr', 'geofence', 'manual', 'facial', 'swipe')
location: text
geoVerified: boolean
notes: text
sessionStartTime: text
sessionEndTime: text
```

### Communication Tables

#### emergency_alerts
Emergency broadcast system.
```
id: varchar (UUID, PK)
type: text ('fire', 'weather', 'security', 'medical', 'drill')
subject: text
message: text
targetAudience: text ('all', 'students', 'faculty', 'building_a', etc.)
broadcastBy: varchar (FK -> users.id)
status: text ('active', 'resolved', 'cancelled')
resolvedAt: timestamp
```

#### announcements
General announcements with targeting.
```
id: varchar (UUID, PK)
title: text
content: text
severity: text ('info', 'urgent', 'emergency', 'action_required')
isActive: boolean
expiresAt: timestamp
createdBy: varchar (FK -> users.id)
```

#### announcement_targets
Flexible targeting for announcements.
```
id: varchar (UUID, PK)
announcementId: varchar (FK -> announcements.id)
targetType: text ('all', 'role', 'department', 'course', 'user')
targetRole: text
targetDepartmentId: varchar (FK -> departments.id)
targetCourseId: varchar (FK -> courses.id)
targetUserId: varchar (FK -> users.id)
```

#### notifications
In-app notifications.
```
id: varchar (UUID, PK)
userId: varchar (FK -> users.id)
title: text
message: text
type: text ('info', 'alert', 'success', 'warning')
isRead: boolean
```

### Survey Tables

#### surveys
Survey definitions.
```
id: varchar (UUID, PK)
title: text
description: text
isAnonymous: boolean
status: text ('draft', 'active', 'closed')
startsAt: timestamp
endsAt: timestamp
createdBy: varchar (FK -> users.id)
```

#### survey_questions
Questions within surveys.
```
id: varchar (UUID, PK)
surveyId: varchar (FK -> surveys.id)
questionText: text
questionType: text ('text', 'multiple_choice', 'rating', 'yes_no')
options: text[] (for multiple choice)
isRequired: boolean
orderIndex: integer
```

#### survey_responses
Individual survey submissions.
```
id: varchar (UUID, PK)
surveyId: varchar (FK -> surveys.id)
respondentId: varchar (FK -> users.id)
isAnonymous: boolean
submittedAt: timestamp
```

#### survey_answers
Individual question answers.
```
id: varchar (UUID, PK)
responseId: varchar (FK -> survey_responses.id)
questionId: varchar (FK -> survey_questions.id)
answerText: text
selectedOptions: text[]
ratingValue: integer
```

### Configuration Tables

#### system_settings
Key-value store for system configuration.
```
id: varchar (UUID, PK)
key: text (unique)
value: text
createdBy, createdAt, updatedBy, updatedAt
```

#### holidays
Academic calendar holidays.
```
id: varchar (UUID, PK)
name: text
date: timestamp
isRecurring: boolean
```

#### buildings
Campus building management.
```
id: varchar (UUID, PK)
name: text
code: text (unique)
address: text
floors: integer
classrooms: integer
isActive: boolean
```

### Profile Tables

#### student_profiles
Extended student information.
```
id: varchar (UUID, PK)
userId: varchar (FK -> users.id, unique)
rollNumber: text (unique)
admissionYear: integer
expectedGraduation: integer
program: text ('Bachelor', 'Master', 'PhD')
major, minor: text
semester: integer
section: text
cgpa: text
guardianName, guardianPhone, guardianEmail: text
address, bloodGroup, gender, nationality: text
dateOfBirth: timestamp
```

#### faculty_profiles
Extended faculty information.
```
id: varchar (UUID, PK)
userId: varchar (FK -> users.id, unique)
employeeId: text (unique)
designation: text ('Professor', 'Associate Professor', etc.)
qualification, specialization: text
experience: integer (years)
joiningDate: timestamp
officeRoom, officeHours: text
researchInterests: text
publications: integer
address, bloodGroup, gender: text
dateOfBirth: timestamp
emergencyContact: text
```

#### staff_profiles
Extended staff information.
```
id: varchar (UUID, PK)
userId: varchar (FK -> users.id, unique)
employeeId: text (unique)
designation, department: text
joiningDate: timestamp
workShift: text ('morning', 'evening', 'night')
officeLocation, supervisor: text
address, bloodGroup, gender: text
dateOfBirth: timestamp
emergencyContact: text
```

---

## API Endpoints

### Users API
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/users` | Get all users (optional: `?role=faculty`) | Any |
| GET | `/api/users/:id` | Get user by ID | Any |
| POST | `/api/users` | Create new user | Admin |
| PATCH | `/api/users/:id` | Update user | Admin |

### Departments API
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/departments` | Get all departments | Any |
| POST | `/api/departments` | Create department | Super Admin |
| PATCH | `/api/departments/:id` | Update department | Super Admin |
| GET | `/api/departments/:id/faculty` | Get faculty in department | Any |
| GET | `/api/departments/:id/students` | Get students in department | Any |

### Courses API
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/courses` | Get all courses (optional: `?departmentId=x` or `?facultyId=x`) | Any |
| GET | `/api/courses/:id` | Get course by ID | Any |
| POST | `/api/courses` | Create course (body: `{ ...courseData, facultyIds: [] }`) | Admin |
| PATCH | `/api/courses/:id` | Update course | Admin |
| DELETE | `/api/courses/:id` | Delete course | Admin |

### Course Enrollments API
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/courses/:id/enrollments` | Get enrolled students with details | Any |
| POST | `/api/courses/:id/enrollments` | Enroll student (body: `{ studentId }`) | Admin |
| DELETE | `/api/courses/:courseId/enrollments/:studentId` | Unenroll student | Admin |
| GET | `/api/students/:studentId/enrollments` | Get student's enrollments | Any |

### Attendance API
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/attendance` | Get attendance (`?courseId=x` or `?studentId=x`, optional `?date=`) | Any |
| GET | `/api/attendance/:id` | Get attendance record by ID | Any |
| POST | `/api/attendance` | Mark attendance manually | Faculty |
| PATCH | `/api/attendance/:id` | Update attendance status | Faculty |

### QR Attendance Sessions API
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/attendance/sessions` | Start QR session (body: `{ courseId, facultyId, durationMinutes }`) | Faculty |
| GET | `/api/attendance/sessions/active/:courseId` | Get active session for course | Any |
| GET | `/api/attendance/sessions/active` | Get all active sessions | Any |
| POST | `/api/attendance/sessions/:sessionId/refresh` | Refresh QR token (rotating codes) | Faculty |
| POST | `/api/attendance/sessions/:sessionId/close` | End attendance session | Faculty |
| POST | `/api/attendance/scan` | Student scans QR code (body: `{ token, location?, geoVerified? }`) | Student |

### Emergency Alerts API
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/alerts` | Get all alerts (optional: `?active=true`) | Any |
| POST | `/api/alerts` | Create emergency alert | Super Admin |
| PATCH | `/api/alerts/:id/resolve` | Resolve/deactivate alert | Super Admin |

### Notifications API
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/notifications?userId=x` | Get notifications for user | Any |
| POST | `/api/notifications` | Create notification | System |
| PATCH | `/api/notifications/:id/read` | Mark notification as read | Any |

### Announcements API
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/announcements` | Get announcements (optional: `?severity=x`, `?all=true`, `?userId=x&userRoles=x&userDept=x`) | Any |
| POST | `/api/announcements` | Create announcement with targets | Admin/Faculty |
| PATCH | `/api/announcements/:id` | Update announcement | Admin |
| DELETE | `/api/announcements/:id` | Soft delete announcement | Admin |

### Surveys API
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/surveys` | Get all surveys (optional: `?active=true`) | Any |
| GET | `/api/surveys/:id` | Get survey by ID with questions | Any |
| POST | `/api/surveys` | Create survey | Admin |
| PATCH | `/api/surveys/:id` | Update survey | Admin |
| POST | `/api/surveys/:surveyId/questions` | Add question to survey | Admin |
| PATCH | `/api/surveys/questions/:id` | Update question | Admin |
| DELETE | `/api/surveys/questions/:id` | Delete question | Admin |
| GET | `/api/surveys/:surveyId/responses` | Get all responses | Admin |
| GET | `/api/surveys/:surveyId/my-response?userId=x` | Get user's response | Any |
| POST | `/api/surveys/:surveyId/responses` | Submit response | Any |

### System Settings API (Super Admin Only)
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/settings` | Get all settings as key-value map | Super Admin |
| GET | `/api/settings/:key` | Get specific setting | Super Admin |
| PUT | `/api/settings/:key` | Set/update setting | Super Admin |
| POST | `/api/settings/batch` | Update multiple settings | Super Admin |
| DELETE | `/api/settings/:key` | Delete setting | Super Admin |

### Holidays API
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/holidays` | Get all holidays (optional: `?year=2025`) | Super Admin |
| GET | `/api/holidays/check/:date` | Check if date is holiday | Any |
| POST | `/api/holidays` | Create holiday | Super Admin |
| PATCH | `/api/holidays/:id` | Update holiday | Super Admin |
| DELETE | `/api/holidays/:id` | Delete holiday | Super Admin |

### Buildings API
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/buildings` | Get all buildings (optional: `?active=true`) | Super Admin |
| GET | `/api/buildings/:id` | Get building by ID | Any |
| POST | `/api/buildings` | Create building | Super Admin |
| PATCH | `/api/buildings/:id` | Update building | Super Admin |
| DELETE | `/api/buildings/:id` | Delete building | Super Admin |

### Calendar API
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/calendar/faculty?start=&end=` | Get faculty calendar events | Faculty |
| GET | `/api/calendar/student?start=&end=` | Get student calendar events | Student |
| GET | `/api/calendar/holidays?start=&end=` | Get holidays in date range | Any |

### Profile API
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/profiles/student/:userId` | Get student profile | Any |
| POST | `/api/profiles/student` | Create student profile | Admin |
| PATCH | `/api/profiles/student/:userId` | Update student profile | Any |
| GET | `/api/profiles/faculty/:userId` | Get faculty profile | Any |
| POST | `/api/profiles/faculty` | Create faculty profile | Admin |
| PATCH | `/api/profiles/faculty/:userId` | Update faculty profile | Any |
| GET | `/api/profiles/staff/:userId` | Get staff profile | Any |
| POST | `/api/profiles/staff` | Create staff profile | Admin |
| PATCH | `/api/profiles/staff/:userId` | Update staff profile | Any |

---

## Authentication & Authorization

### Current Implementation (Prototype Pattern)
The system currently uses a header-based identification pattern for prototyping:

```
x-user-id: <user-id>
x-user-role: <active-role>
```

**Important Security Note**: This pattern is for development/prototyping only. Before production deployment, implement proper server-side authentication using:
- Session-based authentication with secure cookies
- JWT tokens verified on the backend
- OAuth2/OpenID Connect integration

### Client-Side State
- **Zustand Store**: Manages current user and active role
- User can switch between assigned roles at runtime
- Role determines visible UI components and accessible features

### Route-Level Authorization
- Super Admin routes check `x-user-role === 'super_admin'`
- Faculty routes check role membership
- Student-specific routes verify role and enrollment status

---

## Technical Architecture

### Frontend Stack
| Technology | Purpose |
|------------|---------|
| React 18 | UI framework |
| TypeScript | Type safety |
| Vite | Build tool & dev server |
| Wouter | Client-side routing |
| TanStack React Query | Server state management |
| Zustand | Client state management |
| Radix UI | Accessible UI primitives |
| shadcn/ui | Component library |
| Tailwind CSS v4 | Styling |
| Framer Motion | Animations |

### Backend Stack
| Technology | Purpose |
|------------|---------|
| Node.js | Runtime |
| Express.js | Web framework |
| TypeScript | Type safety |
| Drizzle ORM | Database access |
| PostgreSQL (Neon) | Database |
| Zod | Request validation |

### Project Structure
```
├── client/
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Page components (Dashboard, Attendance, etc.)
│   │   ├── lib/            # Utilities (queryClient, store, api)
│   │   └── App.tsx         # Router configuration
│   └── index.html
├── server/
│   ├── index.ts            # Server entry point
│   ├── routes.ts           # API route definitions
│   ├── storage.ts          # Database operations (IStorage interface)
│   └── db.ts               # Database connection
├── shared/
│   └── schema.ts           # Drizzle schema & TypeScript types
└── package.json
```

### Key Design Patterns

1. **Shared Schema**: Types defined once in `shared/schema.ts`, used by both frontend and backend
2. **Storage Interface**: All database operations abstracted through `IStorage` interface
3. **Path Aliases**: `@/` for client, `@shared/` for shared code
4. **React Query**: Caches server data with configurable stale times
5. **Component Composition**: shadcn/ui components built on Radix primitives

---

## Key Components

### Pages
| Page | Path | Description |
|------|------|-------------|
| Dashboard | `/dashboard` | Role-specific home view |
| Attendance | `/attendance` | Faculty: manage attendance; Student: scan QR |
| Emergency | `/emergency` | Emergency alert management |
| Announcements | `/announcements` | View/create announcements |
| Surveys | `/surveys` | Survey management and responses |
| Users | `/users` | User management (admin only) |
| Courses | `/courses` | Course catalog and management |
| Departments | `/departments` | Department management |
| Settings | `/settings` | System configuration |
| Profile | `/profile` | User profile management |
| Notifications | `/notifications` | User notifications |
| Calendar | `/calendar` | Schedule view |

### QR Attendance Flow

1. **Faculty starts session**: POST `/api/attendance/sessions`
2. **System generates token**: Cryptographically secure, rotating every 30 seconds
3. **Faculty displays QR code**: Contains session token, refreshed automatically
4. **Student scans QR**: Uses device camera, extracts token
5. **System validates**:
   - Token is valid and not expired
   - Session is active
   - Student is enrolled in the course
   - Student hasn't already marked attendance for this session
6. **Attendance recorded**: Creates attendance_record with method='qr_scan'
7. **Notification sent**: Student receives success notification

### Data Flow

```
User Action → React Component → React Query Mutation/Query 
    → Express Route → Storage Interface → Drizzle ORM → PostgreSQL
```

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `PGHOST` | Database host |
| `PGPORT` | Database port |
| `PGUSER` | Database user |
| `PGPASSWORD` | Database password |
| `PGDATABASE` | Database name |

---

## Development Commands

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Push database schema changes
npm run db:push

# Generate database migrations
npm run db:generate
```

---

## Security Considerations

1. **Password Storage**: Passwords should be hashed (currently plaintext for prototype)
2. **Authentication**: Implement proper session/JWT auth before production
3. **HTTPS**: Required for production to protect headers and cookies
4. **Input Validation**: All inputs validated with Zod schemas
5. **SQL Injection**: Protected by Drizzle ORM parameterized queries
6. **CORS**: Configure appropriately for production
7. **Rate Limiting**: Implement for production to prevent abuse

---

## Future Enhancements

- [ ] Proper session-based authentication with passport.js
- [ ] Email notifications for important events
- [ ] Geofencing with GPS verification
- [ ] Mobile app (React Native)
- [ ] Facial recognition attendance
- [ ] Integration with LMS platforms
- [ ] Advanced analytics and reporting
- [ ] Push notifications
- [ ] Audit logging

---

*Documentation last updated: December 2024*
