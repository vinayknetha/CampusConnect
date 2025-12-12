dpoint | Description | Auth |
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
