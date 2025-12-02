# Campus One - Smart University Management System

## Overview

Campus One is a comprehensive university management platform built as a full-stack web application. It provides smart attendance tracking, role-based access control, emergency broadcast systems, announcements, surveys, and organizational hierarchy management. The system is designed to serve multiple user roles including super admins, department administrators, faculty, staff, and students, each with tailored functionality and permissions.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System**
- React with TypeScript for type-safe component development
- Vite as the build tool and development server for fast hot module replacement
- Wouter for client-side routing (lightweight alternative to React Router)
- TanStack React Query for server state management and data fetching with built-in caching

**UI Framework & Styling**
- Radix UI primitives for accessible, unstyled component foundations
- shadcn/ui component library (New York style variant) built on top of Radix
- Tailwind CSS v4 with custom design tokens for consistent theming
- Class Variance Authority (CVA) for component variant management
- Custom CSS variables for theming (background, foreground, primary, secondary, muted, accent, destructive, sidebar colors)

**State Management**
- Zustand for client-side application state (user authentication, current role)
- React Query for server state with automatic background refetching disabled (staleTime: Infinity)
- Form state managed by React Hook Form with Zod validation

**Key Design Patterns**
- Component composition pattern with shadcn/ui components
- Path aliases for clean imports (@/, @shared/, @assets/)
- Responsive design with mobile-first approach using Tailwind breakpoints
- Animation support via Framer Motion and custom Tailwind animation utilities

### Backend Architecture

**Server Framework**
- Express.js with TypeScript for the REST API
- HTTP server created with Node's built-in `http.createServer`
- Custom request logging middleware capturing duration and status codes
- Static file serving for production builds

**Development vs Production**
- Development: Vite dev server integrated as Express middleware with HMR over WebSocket
- Production: Static files served from dist/public directory
- Build process uses esbuild for server bundling with selective dependency bundling (allowlist approach to reduce syscalls)

**API Design**
- RESTful endpoints under /api prefix
- JSON request/response format
- Role-based access control enforced at the route level
- Query parameter-based filtering for list endpoints

### Data Storage Solutions

**Database**
- PostgreSQL as the primary database (via Neon serverless with WebSocket connection)
- Drizzle ORM for type-safe database operations
- Schema-first approach with TypeScript types generated from Drizzle schemas

**Schema Design**
- Multi-role user system with array-based roles (super_admin, dept_admin, faculty, staff, student)
- Hierarchical organization structure (users.reportsTo for organizational charts)
- Departments with assigned heads
- Courses with faculty assignments and enrollments
- Attendance records with geolocation support
- Announcements with flexible targeting system (all, role, department, course, user)
- Surveys with questions, responses, and answers
- Emergency alerts system
- Notifications system

**Key Database Patterns**
- UUID primary keys generated via PostgreSQL's gen_random_uuid()
- Soft deletes via isActive boolean flags
- Timestamp tracking (createdAt, updatedAt)
- Foreign key relationships with ON DELETE constraints
- Array columns for multi-value fields (roles)

### Authentication and Authorization

**Authentication Strategy**
- Email and password-based authentication
- Multi-role support per user (single user can have multiple roles like faculty + dept_admin)
- Active role switching capability for users with multiple roles
- **Prototype Pattern**: Currently uses x-user-id header for user identification across all API endpoints
- **Future Improvement**: Production deployment requires implementing proper session/JWT authentication middleware

**Security Notes for Production**
- All API endpoints currently trust client-supplied x-user-id headers (prototype pattern)
- Before production: implement centralized session/JWT authentication
- QR attendance scanning and other sensitive operations require server-verified identity

**Authorization Model**
- Role hierarchy: super_admin → dept_admin → faculty → staff/student
- Feature access controlled via role arrays on route definitions
- Department-scoped permissions for dept_admin users
- Filtered data access based on user's department and reporting structure

### External Dependencies

**Core Production Dependencies**
- `@neondatabase/serverless`: PostgreSQL database connection via Neon's serverless driver with WebSocket support
- `drizzle-orm` & `drizzle-zod`: Type-safe ORM and schema validation
- `express`: Web server framework
- `ws`: WebSocket library for Neon database connections
- `zod`: Runtime type validation and schema definition
- `date-fns`: Date manipulation and formatting
- `nanoid`: Unique ID generation

**UI Component Libraries**
- `@radix-ui/*`: Collection of accessible, unstyled UI primitives (accordion, dialog, dropdown, select, tabs, toast, etc.)
- `class-variance-authority`: Variant-based component styling
- `clsx` & `tailwind-merge`: Utility for merging CSS classes
- `cmdk`: Command palette component
- `embla-carousel-react`: Carousel/slider functionality
- `recharts`: Chart and data visualization library

**Development & Build Tools**
- `@replit/vite-plugin-*`: Replit-specific Vite plugins (runtime error modal, cartographer, dev banner)
- `vite` & `@vitejs/plugin-react`: Build tooling and React integration
- `@tailwindcss/vite`: Tailwind CSS v4 integration
- `esbuild`: Fast JavaScript bundler for production server builds
- `tsx`: TypeScript execution for development and build scripts

**Authentication & Session Management**
- `connect-pg-simple`: PostgreSQL-backed session store for Express
- `express-session`: Session middleware

**Additional Utilities**
- `framer-motion`: Animation library (used in Attendance page)
- `qrcode`: QR code generation library for faculty attendance sessions
- `html5-qrcode`: Camera-based QR code scanning for student attendance marking
- Custom meta image plugin for OpenGraph/Twitter card dynamic URL generation based on Replit deployment domain

**QR Attendance System**
- Faculty can start attendance sessions that generate rotating QR codes (~30 second refresh)
- Students scan the QR code with their camera to mark attendance
- System validates enrollment, prevents duplicates, and checks token expiry
- attendance_sessions table tracks active sessions with tokens and status

**Notable Architectural Decisions**
- Monorepo structure with shared schema definitions between client and server
- Build optimization via selective dependency bundling (allowlist approach)
- WebSocket configuration required for Neon serverless in Node.js environment
- Vite middleware mode for seamless development experience with Express
- Custom build script that builds both client (Vite) and server (esbuild) for production deployment