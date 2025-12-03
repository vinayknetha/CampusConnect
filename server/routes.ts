import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertAnnouncementSchema } from "@shared/schema";
import { z } from "zod";
import crypto from "crypto";

// Token generation for QR sessions
function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

const ALLOWED_ANNOUNCEMENT_ROLES = ['super_admin', 'dept_admin', 'faculty'];

const createAnnouncementInputSchema = z.object({
  announcement: z.object({
    title: z.string().min(1),
    content: z.string().min(1),
    severity: z.enum(['info', 'urgent', 'emergency', 'action_required']),
    createdBy: z.string(),
    isActive: z.boolean().optional(),
    expiresAt: z.string().nullable().optional(),
  }),
  targets: z.array(z.object({
    targetType: z.enum(['all', 'role', 'department', 'course', 'user']),
    targetRole: z.string().nullable().optional(),
    targetDepartmentId: z.string().nullable().optional(),
    targetCourseId: z.string().nullable().optional(),
    targetUserId: z.string().nullable().optional(),
  })),
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Announcements API Routes
  
  // Get announcements (scoped to user or all for admins)
  app.get("/api/announcements", async (req, res) => {
    try {
      const { severity, all, userId, userRoles, userDept } = req.query;
      
      // If requesting for a specific user, filter by their permissions
      if (userId && userRoles) {
        const roles = typeof userRoles === 'string' ? userRoles.split(',') : [];
        const dept = typeof userDept === 'string' ? userDept : undefined;
        const announcements = await storage.getAnnouncementsForUser(
          userId as string, 
          roles,
          dept
        );
        return res.json(announcements);
      }
      
      if (severity && typeof severity === 'string') {
        const announcements = await storage.getAnnouncementsBySeverity(severity);
        return res.json(announcements);
      }
      
      if (all === 'true') {
        const announcements = await storage.getAllAnnouncements();
        return res.json(announcements);
      }
      
      const announcements = await storage.getActiveAnnouncements();
      res.json(announcements);
    } catch (error) {
      console.error("Error fetching announcements:", error);
      res.status(500).json({ error: "Failed to fetch announcements" });
    }
  });

  // Create a new announcement with targets
  app.post("/api/announcements", async (req, res) => {
    try {
      const validatedData = createAnnouncementInputSchema.parse(req.body);
      
      // If no targets specified, default to 'all'
      const targets = validatedData.targets.length > 0 
        ? validatedData.targets 
        : [{ targetType: 'all' as const }];
      
      const announcement = await storage.createAnnouncementWithTargets({
        announcement: {
          ...validatedData.announcement,
          expiresAt: validatedData.announcement.expiresAt 
            ? new Date(validatedData.announcement.expiresAt) 
            : null,
        },
        targets,
      });
      res.status(201).json(announcement);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid announcement data", details: error.errors });
      }
      console.error("Error creating announcement:", error);
      res.status(500).json({ error: "Failed to create announcement" });
    }
  });

  // Update an announcement
  app.patch("/api/announcements/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const announcement = await storage.updateAnnouncement(id, updates);
      
      if (!announcement) {
        return res.status(404).json({ error: "Announcement not found" });
      }
      
      res.json(announcement);
    } catch (error) {
      console.error("Error updating announcement:", error);
      res.status(500).json({ error: "Failed to update announcement" });
    }
  });

  // Delete (soft delete) an announcement
  app.delete("/api/announcements/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteAnnouncement(id);
      
      if (!success) {
        return res.status(404).json({ error: "Announcement not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting announcement:", error);
      res.status(500).json({ error: "Failed to delete announcement" });
    }
  });

  // Users API Routes
  app.get("/api/users", async (req, res) => {
    try {
      const { role } = req.query;
      if (role && typeof role === 'string') {
        const users = await storage.getUsersByRole(role);
        return res.json(users);
      }
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  // Departments API Routes
  app.get("/api/departments", async (req, res) => {
    try {
      const departments = await storage.getAllDepartments();
      res.json(departments);
    } catch (error) {
      console.error("Error fetching departments:", error);
      res.status(500).json({ error: "Failed to fetch departments" });
    }
  });

  app.post("/api/departments", async (req, res) => {
    try {
      const department = await storage.createDepartment(req.body);
      res.status(201).json(department);
    } catch (error) {
      console.error("Error creating department:", error);
      res.status(500).json({ error: "Failed to create department" });
    }
  });

  app.patch("/api/departments/:id", async (req, res) => {
    try {
      const department = await storage.updateDepartment(req.params.id, req.body);
      if (!department) {
        return res.status(404).json({ error: "Department not found" });
      }
      res.json(department);
    } catch (error) {
      console.error("Error updating department:", error);
      res.status(500).json({ error: "Failed to update department" });
    }
  });

  // Create user
  app.post("/api/users", async (req, res) => {
    try {
      const user = await storage.createUser(req.body);
      res.status(201).json(user);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  // Update user
  app.patch("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.updateUser(req.params.id, req.body);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  // Emergency Alerts API Routes
  app.get("/api/alerts", async (req, res) => {
    try {
      const { active } = req.query;
      if (active === 'true') {
        const alerts = await storage.getActiveAlerts();
        return res.json(alerts);
      }
      const alerts = await storage.getAllAlerts();
      res.json(alerts);
    } catch (error) {
      console.error("Error fetching alerts:", error);
      res.status(500).json({ error: "Failed to fetch alerts" });
    }
  });

  app.post("/api/alerts", async (req, res) => {
    try {
      const alert = await storage.createAlert(req.body);
      res.status(201).json(alert);
    } catch (error) {
      console.error("Error creating alert:", error);
      res.status(500).json({ error: "Failed to create alert" });
    }
  });

  app.patch("/api/alerts/:id/resolve", async (req, res) => {
    try {
      const alert = await storage.resolveAlert(req.params.id);
      if (!alert) {
        return res.status(404).json({ error: "Alert not found" });
      }
      res.json(alert);
    } catch (error) {
      console.error("Error resolving alert:", error);
      res.status(500).json({ error: "Failed to resolve alert" });
    }
  });

  // Notifications API Routes
  app.get("/api/notifications", async (req, res) => {
    try {
      const { userId } = req.query;
      if (!userId) {
        return res.status(400).json({ error: "User ID is required" });
      }
      const notifications = await storage.getNotificationsByUser(userId as string);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.post("/api/notifications", async (req, res) => {
    try {
      const notification = await storage.createNotification(req.body);
      res.status(201).json(notification);
    } catch (error) {
      console.error("Error creating notification:", error);
      res.status(500).json({ error: "Failed to create notification" });
    }
  });

  app.patch("/api/notifications/:id/read", async (req, res) => {
    try {
      const notification = await storage.markNotificationRead(req.params.id);
      if (!notification) {
        return res.status(404).json({ error: "Notification not found" });
      }
      res.json(notification);
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ error: "Failed to mark notification as read" });
    }
  });

  // Courses API Routes
  app.get("/api/courses", async (req, res) => {
    try {
      const { departmentId, facultyId } = req.query;
      
      if (departmentId && typeof departmentId === 'string') {
        const courses = await storage.getCoursesByDepartment(departmentId);
        return res.json(courses);
      }
      
      if (facultyId && typeof facultyId === 'string') {
        const courses = await storage.getCoursesByFaculty(facultyId);
        return res.json(courses);
      }
      
      const courses = await storage.getAllCourses();
      res.json(courses);
    } catch (error) {
      console.error("Error fetching courses:", error);
      res.status(500).json({ error: "Failed to fetch courses" });
    }
  });

  app.get("/api/courses/:id", async (req, res) => {
    try {
      const course = await storage.getCourse(req.params.id);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }
      res.json(course);
    } catch (error) {
      console.error("Error fetching course:", error);
      res.status(500).json({ error: "Failed to fetch course" });
    }
  });

  app.post("/api/courses", async (req, res) => {
    try {
      const { facultyIds, ...courseData } = req.body;
      const course = await storage.createCourse(courseData, facultyIds || []);
      res.status(201).json(course);
    } catch (error) {
      console.error("Error creating course:", error);
      res.status(500).json({ error: "Failed to create course" });
    }
  });

  app.patch("/api/courses/:id", async (req, res) => {
    try {
      const { facultyIds, ...courseData } = req.body;
      const course = await storage.updateCourse(req.params.id, courseData, facultyIds);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }
      res.json(course);
    } catch (error) {
      console.error("Error updating course:", error);
      res.status(500).json({ error: "Failed to update course" });
    }
  });

  app.delete("/api/courses/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteCourse(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Course not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting course:", error);
      res.status(500).json({ error: "Failed to delete course" });
    }
  });

  // Faculty by Department
  app.get("/api/departments/:id/faculty", async (req, res) => {
    try {
      const faculty = await storage.getFacultyByDepartment(req.params.id);
      res.json(faculty);
    } catch (error) {
      console.error("Error fetching faculty:", error);
      res.status(500).json({ error: "Failed to fetch faculty" });
    }
  });

  // Students by Department
  app.get("/api/departments/:id/students", async (req, res) => {
    try {
      const students = await storage.getStudentsByDepartment(req.params.id);
      res.json(students);
    } catch (error) {
      console.error("Error fetching students:", error);
      res.status(500).json({ error: "Failed to fetch students" });
    }
  });

  // Course Enrollments
  app.get("/api/courses/:id/enrollments", async (req, res) => {
    try {
      const students = await storage.getEnrolledStudentsWithDetails(req.params.id);
      res.json(students);
    } catch (error) {
      console.error("Error fetching enrollments:", error);
      res.status(500).json({ error: "Failed to fetch enrollments" });
    }
  });

  app.post("/api/courses/:id/enrollments", async (req, res) => {
    try {
      const { studentId } = req.body;
      if (!studentId) {
        return res.status(400).json({ error: "Student ID is required" });
      }
      const existingEnrollments = await storage.getEnrollmentsByCourse(req.params.id);
      const alreadyEnrolled = existingEnrollments.some(e => e.studentId === studentId);
      if (alreadyEnrolled) {
        return res.status(409).json({ error: "Student is already enrolled in this course" });
      }
      const enrollment = await storage.enrollStudent({
        courseId: req.params.id,
        studentId,
      });
      res.status(201).json(enrollment);
    } catch (error) {
      console.error("Error enrolling student:", error);
      res.status(500).json({ error: "Failed to enroll student" });
    }
  });

  app.delete("/api/courses/:courseId/enrollments/:studentId", async (req, res) => {
    try {
      const success = await storage.unenrollStudent(req.params.courseId, req.params.studentId);
      if (!success) {
        return res.status(404).json({ error: "Enrollment not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error unenrolling student:", error);
      res.status(500).json({ error: "Failed to unenroll student" });
    }
  });

  // Get student's enrollments
  app.get("/api/students/:studentId/enrollments", async (req, res) => {
    try {
      const enrollments = await storage.getEnrollmentsByStudent(req.params.studentId);
      res.json(enrollments);
    } catch (error) {
      console.error("Error fetching student enrollments:", error);
      res.status(500).json({ error: "Failed to fetch student enrollments" });
    }
  });

  // Attendance API Routes
  app.get("/api/attendance", async (req, res) => {
    try {
      const { courseId, date, studentId } = req.query;
      if (courseId) {
        const parsedDate = date ? new Date(date as string) : undefined;
        const records = await storage.getAttendanceByCourse(courseId as string, parsedDate);
        return res.json(records);
      }
      if (studentId) {
        let records = await storage.getAttendanceByStudent(studentId as string);
        // Filter by date if provided
        if (date) {
          const targetDate = new Date(date as string);
          const startOfDay = new Date(targetDate);
          startOfDay.setHours(0, 0, 0, 0);
          const endOfDay = new Date(targetDate);
          endOfDay.setHours(23, 59, 59, 999);
          
          records = records.filter(r => {
            const markedAt = new Date(r.markedAt);
            return markedAt >= startOfDay && markedAt <= endOfDay;
          });
        }
        return res.json(records);
      }
      res.status(400).json({ error: "Course ID or Student ID is required" });
    } catch (error) {
      console.error("Error fetching attendance:", error);
      res.status(500).json({ error: "Failed to fetch attendance" });
    }
  });

  app.post("/api/attendance", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'] as string;
      const { courseId, studentId, status, method, location, geoVerified, notes, sessionId, markingRound } = req.body;
      
      if (!courseId || !studentId || !status) {
        return res.status(400).json({ error: "Course ID, Student ID, and status are required" });
      }
      
      // If sessionId provided, check if session is finalized
      let currentRound = markingRound || 1;
      if (sessionId) {
        const session = await storage.getAttendanceSession(sessionId);
        if (session) {
          if (session.isFinalized) {
            return res.status(400).json({ error: "Cannot mark attendance - session has been finalized" });
          }
          currentRound = session.currentRound || 1;
        }
      }
      
      const record = await storage.markAttendance({
        courseId,
        studentId,
        sessionId,
        status,
        markingRound: currentRound,
        markedBy: userId || undefined,
        method: method || 'manual',
        location,
        geoVerified: geoVerified || false,
        notes,
      });
      
      // Create notification for the student
      try {
        const course = await storage.getCourse(courseId);
        const statusText = status === 'present' ? 'Present' : status === 'absent' ? 'Absent' : status;
        const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        
        await storage.createNotification({
          userId: studentId,
          type: status === 'present' ? 'success' : 'warning',
          title: `Attendance Marked: ${statusText}`,
          message: `Your attendance for ${course?.name || 'the course'} on ${today} has been marked as ${statusText.toLowerCase()}.`,
          isRead: false,
        });
      } catch (notifError) {
        console.error("Error creating attendance notification:", notifError);
        // Don't fail the attendance marking if notification fails
      }
      
      res.status(201).json(record);
    } catch (error) {
      console.error("Error marking attendance:", error);
      res.status(500).json({ error: "Failed to mark attendance" });
    }
  });

  app.get("/api/attendance/:id", async (req, res) => {
    try {
      const record = await storage.getAttendanceRecord(req.params.id);
      if (!record) {
        return res.status(404).json({ error: "Attendance record not found" });
      }
      res.json(record);
    } catch (error) {
      console.error("Error fetching attendance record:", error);
      res.status(500).json({ error: "Failed to fetch attendance record" });
    }
  });

  app.patch("/api/attendance/:id", async (req, res) => {
    try {
      const record = await storage.getAttendanceRecord(req.params.id);
      if (!record) {
        return res.status(404).json({ error: "Attendance record not found" });
      }
      const { status } = req.body;
      if (!status) {
        return res.status(400).json({ error: "Status is required" });
      }
      const updated = await storage.updateAttendance(req.params.id, { status });
      res.json(updated);
    } catch (error) {
      console.error("Error updating attendance record:", error);
      res.status(500).json({ error: "Failed to update attendance record" });
    }
  });

  // ====== QR-Based Attendance Session Routes ======
  
  // Start a new QR attendance session (faculty only)
  app.post("/api/attendance/sessions", async (req, res) => {
    try {
      const { courseId, facultyId, durationMinutes = 60 } = req.body;
      
      if (!courseId || !facultyId) {
        return res.status(400).json({ error: "courseId and facultyId are required" });
      }
      
      // Check if there's already an active session for this course
      const existingSession = await storage.getActiveSessionForCourse(courseId);
      if (existingSession) {
        return res.status(409).json({ 
          error: "An active session already exists for this course",
          session: existingSession
        });
      }
      
      const token = generateSessionToken();
      const now = new Date();
      const expiresAt = new Date(now.getTime() + durationMinutes * 60 * 1000);
      
      const session = await storage.createAttendanceSession({
        courseId,
        facultyId,
        token,
        status: 'active',
        startsAt: now,
        expiresAt,
        refreshInterval: 30,
        currentRound: 1,
        maxRounds: 3,
        isFinalized: false,
        createdBy: facultyId,
        modifiedBy: facultyId,
      });
      
      res.status(201).json(session);
    } catch (error) {
      console.error("Error creating attendance session:", error);
      res.status(500).json({ error: "Failed to create attendance session" });
    }
  });
  
  // Get active session for a course
  app.get("/api/attendance/sessions/active/:courseId", async (req, res) => {
    try {
      const session = await storage.getActiveSessionForCourse(req.params.courseId);
      if (!session) {
        return res.status(404).json({ error: "No active session found for this course" });
      }
      res.json(session);
    } catch (error) {
      console.error("Error fetching active session:", error);
      res.status(500).json({ error: "Failed to fetch active session" });
    }
  });

  // Get or create daily marking session for a course (auto-creates if none exists for today)
  app.post("/api/attendance/sessions/daily/:courseId", async (req, res) => {
    try {
      const { courseId } = req.params;
      const facultyId = req.headers['x-user-id'] as string;
      
      if (!facultyId) {
        return res.status(401).json({ error: "User ID required" });
      }
      
      const session = await storage.getOrCreateDailySession(courseId, facultyId);
      res.json(session);
    } catch (error) {
      console.error("Error getting/creating daily session:", error);
      res.status(500).json({ error: "Failed to get or create daily session" });
    }
  });

  // Get all active attendance sessions (for students to know which classes have scanning enabled)
  app.get("/api/attendance/sessions/active", async (req, res) => {
    try {
      const sessions = await storage.getAllActiveSessions();
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching active sessions:", error);
      res.status(500).json({ error: "Failed to fetch active sessions" });
    }
  });
  
  // Refresh session token (for rotating QR codes)
  app.post("/api/attendance/sessions/:sessionId/refresh", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const newToken = generateSessionToken();
      const newExpiry = new Date(Date.now() + 30 * 1000); // 30 seconds
      
      const session = await storage.updateSessionToken(sessionId, newToken, newExpiry);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      
      res.json(session);
    } catch (error) {
      console.error("Error refreshing session token:", error);
      res.status(500).json({ error: "Failed to refresh session token" });
    }
  });
  
  // Close a session (end attendance taking)
  app.post("/api/attendance/sessions/:sessionId/close", async (req, res) => {
    try {
      const session = await storage.closeSession(req.params.sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      res.json(session);
    } catch (error) {
      console.error("Error closing session:", error);
      res.status(500).json({ error: "Failed to close session" });
    }
  });
  
  // Advance to next marking round
  app.post("/api/attendance/sessions/:sessionId/next-round", async (req, res) => {
    try {
      const { sessionId } = req.params;
      
      const session = await storage.getAttendanceSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      
      if (session.isFinalized) {
        return res.status(400).json({ error: "Session has already been finalized" });
      }
      
      const currentRound = session.currentRound || 1;
      const maxRounds = session.maxRounds || 3;
      
      if (currentRound >= maxRounds) {
        return res.status(400).json({ 
          error: `Cannot advance beyond round ${maxRounds}. Please finalize the session.`,
          currentRound,
          maxRounds
        });
      }
      
      const updatedSession = await storage.advanceSessionRound(sessionId);
      res.json(updatedSession);
    } catch (error) {
      console.error("Error advancing session round:", error);
      res.status(500).json({ error: "Failed to advance to next round" });
    }
  });
  
  // Finalize marking for a session (no more changes allowed)
  app.post("/api/attendance/sessions/:sessionId/finalize", async (req, res) => {
    try {
      const { sessionId } = req.params;
      
      const session = await storage.getAttendanceSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      
      if (session.isFinalized) {
        return res.status(400).json({ error: "Session has already been finalized" });
      }
      
      const finalizedSession = await storage.finalizeSession(sessionId);
      res.json(finalizedSession);
    } catch (error) {
      console.error("Error finalizing session:", error);
      res.status(500).json({ error: "Failed to finalize session" });
    }
  });

  // Reset session (back to round 1, un-finalize)
  app.post("/api/attendance/sessions/:sessionId/reset", async (req, res) => {
    try {
      const { sessionId } = req.params;
      
      const session = await storage.getAttendanceSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      
      const resetSession = await storage.resetSession(sessionId);
      res.json(resetSession);
    } catch (error) {
      console.error("Error resetting session:", error);
      res.status(500).json({ error: "Failed to reset session" });
    }
  });

  // Submit current round (save with timestamp and advance to next round)
  app.post("/api/attendance/sessions/:sessionId/submit-round", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const { presentCount, absentCount } = req.body;
      const userId = req.headers['x-user-id'] as string;
      
      if (!userId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      
      const session = await storage.getAttendanceSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      
      if (session.isFinalized) {
        return res.status(400).json({ error: "Session has already been finalized" });
      }
      
      const result = await storage.submitRound(sessionId, userId, presentCount || 0, absentCount || 0);
      if (!result) {
        return res.status(500).json({ error: "Failed to submit round" });
      }
      
      res.json(result);
    } catch (error) {
      console.error("Error submitting round:", error);
      res.status(500).json({ error: "Failed to submit round" });
    }
  });

  // Get submitted rounds for a session
  app.get("/api/attendance/sessions/:sessionId/submitted-rounds", async (req, res) => {
    try {
      const { sessionId } = req.params;
      
      const session = await storage.getAttendanceSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      
      const rounds = await storage.getSessionRounds(sessionId);
      res.json(rounds);
    } catch (error) {
      console.error("Error fetching submitted rounds:", error);
      res.status(500).json({ error: "Failed to fetch submitted rounds" });
    }
  });
  
  // Get attendance records grouped by marking round for a session
  app.get("/api/attendance/sessions/:sessionId/rounds", async (req, res) => {
    try {
      const { sessionId } = req.params;
      
      const session = await storage.getAttendanceSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      
      const records = await storage.getAttendanceBySessionGroupedByRound(sessionId);
      res.json({
        session,
        currentRound: session.currentRound || 1,
        maxRounds: session.maxRounds || 3,
        isFinalized: session.isFinalized || false,
        rounds: records
      });
    } catch (error) {
      console.error("Error fetching session rounds:", error);
      res.status(500).json({ error: "Failed to fetch session rounds" });
    }
  });
  
  // Student scans QR code to mark attendance
  // SECURITY NOTE: This endpoint uses x-user-id header for user identification.
  // In a production system, this MUST be replaced with proper server-side 
  // authentication (session cookies, JWT tokens verified on backend).
  // The current implementation is for prototyping only - never deploy to
  // production without implementing proper authentication middleware.
  app.post("/api/attendance/scan", async (req, res) => {
    try {
      const { token, location, geoVerified } = req.body;
      
      // TODO: Production - Replace with session-based auth: req.session.userId or req.user.id
      // The x-user-id header pattern is a prototype pattern used app-wide
      const studentId = req.headers['x-user-id'] as string;
      
      if (!token) {
        return res.status(400).json({ error: "QR token is required" });
      }
      
      if (!studentId) {
        return res.status(401).json({ error: "Authentication required. Please log in." });
      }
      
      // Verify the user exists and is a student
      const student = await storage.getUser(studentId);
      if (!student) {
        return res.status(403).json({ error: "Invalid user" });
      }
      
      if (!student.roles.includes('student')) {
        return res.status(403).json({ error: "Only students can scan attendance QR codes" });
      }
      
      // Find session by token
      const session = await storage.getSessionByToken(token);
      if (!session) {
        return res.status(404).json({ error: "Invalid or expired QR code" });
      }
      
      // Check if session is still active
      if (session.status !== 'active') {
        return res.status(400).json({ error: "This attendance session has ended" });
      }
      
      // Check if token has expired
      const now = new Date();
      if (new Date(session.expiresAt) < now) {
        return res.status(400).json({ error: "QR code has expired. Please scan the new code." });
      }
      
      // Check if student is enrolled in this course
      const isEnrolled = await storage.isStudentEnrolled(session.courseId, studentId);
      if (!isEnrolled) {
        return res.status(403).json({ error: "You are not enrolled in this course" });
      }
      
      // Check if student already marked attendance for this specific session
      const alreadyMarkedForSession = await storage.hasStudentMarkedAttendanceForSession(session.courseId, studentId, session.id);
      if (alreadyMarkedForSession) {
        return res.status(409).json({ error: "Your attendance has already been marked for this session" });
      }
      
      // Format session times for storage
      const sessionStart = new Date(session.startsAt);
      const sessionStartTime = sessionStart.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
      // Default session end time to 1.5 hours after start (typical class duration)
      const sessionEndTime = new Date(sessionStart.getTime() + 90 * 60 * 1000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
      
      // Mark attendance with session information
      const record = await storage.markAttendance({
        courseId: session.courseId,
        studentId,
        sessionId: session.id,
        status: 'present',
        method: 'qr_scan',
        markedBy: studentId,
        location: location || null,
        geoVerified: geoVerified || false,
        notes: `QR attendance via session ${session.id}`,
        sessionStartTime,
        sessionEndTime,
        createdBy: studentId,
        modifiedBy: studentId,
      });
      
      // Create notification for the student
      try {
        const course = await storage.getCourse(session.courseId);
        const todayStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        
        await storage.createNotification({
          userId: studentId,
          type: 'success',
          title: 'Attendance Marked: Present',
          message: `Your attendance for ${course?.name || 'the course'} on ${todayStr} has been marked as present via QR scan.`,
          isRead: false,
        });
      } catch (notifError) {
        console.error("Error creating attendance notification:", notifError);
      }
      
      res.status(201).json({ 
        success: true, 
        message: "Attendance marked successfully",
        record 
      });
    } catch (error) {
      console.error("Error scanning QR for attendance:", error);
      res.status(500).json({ error: "Failed to mark attendance" });
    }
  });

  // Surveys API Routes
  app.get("/api/surveys", async (req, res) => {
    try {
      const { active } = req.query;
      if (active === 'true') {
        const surveys = await storage.getActiveSurveys();
        return res.json(surveys);
      }
      const surveys = await storage.getAllSurveys();
      res.json(surveys);
    } catch (error) {
      console.error("Error fetching surveys:", error);
      res.status(500).json({ error: "Failed to fetch surveys" });
    }
  });

  app.get("/api/surveys/:id", async (req, res) => {
    try {
      const survey = await storage.getSurvey(req.params.id);
      if (!survey) {
        return res.status(404).json({ error: "Survey not found" });
      }
      res.json(survey);
    } catch (error) {
      console.error("Error fetching survey:", error);
      res.status(500).json({ error: "Failed to fetch survey" });
    }
  });

  app.post("/api/surveys", async (req, res) => {
    try {
      const survey = await storage.createSurvey(req.body);
      res.status(201).json(survey);
    } catch (error) {
      console.error("Error creating survey:", error);
      res.status(500).json({ error: "Failed to create survey" });
    }
  });

  app.patch("/api/surveys/:id", async (req, res) => {
    try {
      const survey = await storage.updateSurvey(req.params.id, req.body);
      if (!survey) {
        return res.status(404).json({ error: "Survey not found" });
      }
      res.json(survey);
    } catch (error) {
      console.error("Error updating survey:", error);
      res.status(500).json({ error: "Failed to update survey" });
    }
  });

  // Survey Questions
  app.post("/api/surveys/:surveyId/questions", async (req, res) => {
    try {
      const question = await storage.createSurveyQuestion({
        ...req.body,
        surveyId: req.params.surveyId,
      });
      res.status(201).json(question);
    } catch (error) {
      console.error("Error creating question:", error);
      res.status(500).json({ error: "Failed to create question" });
    }
  });

  app.patch("/api/surveys/questions/:id", async (req, res) => {
    try {
      const question = await storage.updateSurveyQuestion(req.params.id, req.body);
      if (!question) {
        return res.status(404).json({ error: "Question not found" });
      }
      res.json(question);
    } catch (error) {
      console.error("Error updating question:", error);
      res.status(500).json({ error: "Failed to update question" });
    }
  });

  app.delete("/api/surveys/questions/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteSurveyQuestion(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Question not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting question:", error);
      res.status(500).json({ error: "Failed to delete question" });
    }
  });

  // Survey Responses
  app.get("/api/surveys/:surveyId/responses", async (req, res) => {
    try {
      const responses = await storage.getSurveyResponses(req.params.surveyId);
      res.json(responses);
    } catch (error) {
      console.error("Error fetching responses:", error);
      res.status(500).json({ error: "Failed to fetch responses" });
    }
  });

  app.get("/api/surveys/:surveyId/my-response", async (req, res) => {
    try {
      const { userId } = req.query;
      if (!userId || typeof userId !== 'string') {
        return res.status(400).json({ error: "userId query parameter required" });
      }
      const response = await storage.getUserSurveyResponse(req.params.surveyId, userId);
      res.json(response || null);
    } catch (error) {
      console.error("Error fetching user response:", error);
      res.status(500).json({ error: "Failed to fetch user response" });
    }
  });

  app.post("/api/surveys/:surveyId/responses", async (req, res) => {
    try {
      const { response, answers } = req.body;
      const newResponse = await storage.submitSurveyResponse(
        { ...response, surveyId: req.params.surveyId },
        answers
      );
      res.status(201).json(newResponse);
    } catch (error) {
      console.error("Error submitting response:", error);
      res.status(500).json({ error: "Failed to submit response" });
    }
  });

  // Helper function to check super admin authorization
  const checkSuperAdminAuth = async (req: any, res: any): Promise<boolean> => {
    const userId = req.headers['x-user-id'] as string;
    const userRole = req.headers['x-user-role'] as string;
    
    if (!userId || userRole !== 'super_admin') {
      res.status(403).json({ error: "Access denied. Super Admin role required." });
      return false;
    }
    return true;
  };

  // System Settings API Routes (Super Admin only)
  app.get("/api/settings", async (req, res) => {
    try {
      if (!await checkSuperAdminAuth(req, res)) return;
      const settings = await storage.getAllSettings();
      const settingsMap: Record<string, string> = {};
      settings.forEach(s => { settingsMap[s.key] = s.value; });
      res.json(settingsMap);
    } catch (error) {
      console.error("Error fetching settings:", error);
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  app.get("/api/settings/:key", async (req, res) => {
    try {
      if (!await checkSuperAdminAuth(req, res)) return;
      const setting = await storage.getSetting(req.params.key);
      if (!setting) {
        return res.status(404).json({ error: "Setting not found" });
      }
      res.json(setting);
    } catch (error) {
      console.error("Error fetching setting:", error);
      res.status(500).json({ error: "Failed to fetch setting" });
    }
  });

  app.put("/api/settings/:key", async (req, res) => {
    try {
      if (!await checkSuperAdminAuth(req, res)) return;
      const { value, updatedBy } = req.body;
      if (typeof value !== 'string') {
        return res.status(400).json({ error: "Value must be a string" });
      }
      const setting = await storage.setSetting(req.params.key, value, updatedBy);
      res.json(setting);
    } catch (error) {
      console.error("Error updating setting:", error);
      res.status(500).json({ error: "Failed to update setting" });
    }
  });

  app.post("/api/settings/batch", async (req, res) => {
    try {
      if (!await checkSuperAdminAuth(req, res)) return;
      const { settings, updatedBy } = req.body;
      if (!settings || typeof settings !== 'object') {
        return res.status(400).json({ error: "Settings object required" });
      }
      const results: Record<string, string> = {};
      for (const [key, value] of Object.entries(settings)) {
        if (typeof value === 'string') {
          await storage.setSetting(key, value, updatedBy);
          results[key] = value;
        }
      }
      res.json(results);
    } catch (error) {
      console.error("Error updating settings:", error);
      res.status(500).json({ error: "Failed to update settings" });
    }
  });

  app.delete("/api/settings/:key", async (req, res) => {
    try {
      if (!await checkSuperAdminAuth(req, res)) return;
      const deleted = await storage.deleteSetting(req.params.key);
      if (!deleted) {
        return res.status(404).json({ error: "Setting not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting setting:", error);
      res.status(500).json({ error: "Failed to delete setting" });
    }
  });

  // Holidays API Routes (Read accessible to all, Write for Super Admin only)
  app.get("/api/holidays", async (req, res) => {
    try {
      if (!await checkSuperAdminAuth(req, res)) return;
      const { year } = req.query;
      if (year && typeof year === 'string') {
        const holidays = await storage.getHolidaysByYear(parseInt(year));
        return res.json(holidays);
      }
      const holidays = await storage.getAllHolidays();
      res.json(holidays);
    } catch (error) {
      console.error("Error fetching holidays:", error);
      res.status(500).json({ error: "Failed to fetch holidays" });
    }
  });

  app.get("/api/holidays/check/:date", async (req, res) => {
    try {
      const date = new Date(req.params.date);
      if (isNaN(date.getTime())) {
        return res.status(400).json({ error: "Invalid date format" });
      }
      const isHoliday = await storage.isHoliday(date);
      res.json({ isHoliday, date: req.params.date });
    } catch (error) {
      console.error("Error checking holiday:", error);
      res.status(500).json({ error: "Failed to check holiday" });
    }
  });

  app.post("/api/holidays", async (req, res) => {
    try {
      if (!await checkSuperAdminAuth(req, res)) return;
      const { name, date, isRecurring, createdBy } = req.body;
      if (!name || !date) {
        return res.status(400).json({ error: "Name and date are required" });
      }
      const holiday = await storage.createHoliday({
        name,
        date: new Date(date),
        isRecurring: isRecurring || false,
        createdBy,
      });
      res.status(201).json(holiday);
    } catch (error) {
      console.error("Error creating holiday:", error);
      res.status(500).json({ error: "Failed to create holiday" });
    }
  });

  app.patch("/api/holidays/:id", async (req, res) => {
    try {
      if (!await checkSuperAdminAuth(req, res)) return;
      const updates: any = {};
      if (req.body.name) updates.name = req.body.name;
      if (req.body.date) updates.date = new Date(req.body.date);
      if (typeof req.body.isRecurring === 'boolean') updates.isRecurring = req.body.isRecurring;
      
      const holiday = await storage.updateHoliday(req.params.id, updates);
      if (!holiday) {
        return res.status(404).json({ error: "Holiday not found" });
      }
      res.json(holiday);
    } catch (error) {
      console.error("Error updating holiday:", error);
      res.status(500).json({ error: "Failed to update holiday" });
    }
  });

  app.delete("/api/holidays/:id", async (req, res) => {
    try {
      if (!await checkSuperAdminAuth(req, res)) return;
      const deleted = await storage.deleteHoliday(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Holiday not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting holiday:", error);
      res.status(500).json({ error: "Failed to delete holiday" });
    }
  });

  // Buildings API Routes (Read accessible to all, Write for Super Admin only)
  app.get("/api/buildings", async (req, res) => {
    try {
      if (!await checkSuperAdminAuth(req, res)) return;
      const { active } = req.query;
      if (active === 'true') {
        const buildings = await storage.getActiveBuildings();
        return res.json(buildings);
      }
      const buildings = await storage.getAllBuildings();
      res.json(buildings);
    } catch (error) {
      console.error("Error fetching buildings:", error);
      res.status(500).json({ error: "Failed to fetch buildings" });
    }
  });

  app.get("/api/buildings/:id", async (req, res) => {
    try {
      const building = await storage.getBuilding(req.params.id);
      if (!building) {
        return res.status(404).json({ error: "Building not found" });
      }
      res.json(building);
    } catch (error) {
      console.error("Error fetching building:", error);
      res.status(500).json({ error: "Failed to fetch building" });
    }
  });

  app.post("/api/buildings", async (req, res) => {
    try {
      if (!await checkSuperAdminAuth(req, res)) return;
      const { name, code, address, floors, isActive } = req.body;
      if (!name || !code) {
        return res.status(400).json({ error: "Name and code are required" });
      }
      const building = await storage.createBuilding({
        name,
        code,
        address,
        floors,
        isActive: isActive !== false,
      });
      res.status(201).json(building);
    } catch (error) {
      console.error("Error creating building:", error);
      res.status(500).json({ error: "Failed to create building" });
    }
  });

  app.patch("/api/buildings/:id", async (req, res) => {
    try {
      if (!await checkSuperAdminAuth(req, res)) return;
      const building = await storage.updateBuilding(req.params.id, req.body);
      if (!building) {
        return res.status(404).json({ error: "Building not found" });
      }
      res.json(building);
    } catch (error) {
      console.error("Error updating building:", error);
      res.status(500).json({ error: "Failed to update building" });
    }
  });

  app.delete("/api/buildings/:id", async (req, res) => {
    try {
      if (!await checkSuperAdminAuth(req, res)) return;
      const deleted = await storage.deleteBuilding(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Building not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting building:", error);
      res.status(500).json({ error: "Failed to delete building" });
    }
  });

  // Calendar API Routes
  app.get("/api/calendar/faculty", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'] as string;
      const userRole = req.headers['x-user-role'] as string;
      
      if (!userId || userRole !== 'faculty') {
        return res.status(403).json({ error: "Faculty access required" });
      }
      
      const { start, end } = req.query;
      if (!start || !end) {
        return res.status(400).json({ error: "Start and end dates are required" });
      }
      
      const startDate = new Date(start as string);
      const endDate = new Date(end as string);
      
      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return res.status(400).json({ error: "Invalid date format" });
      }
      
      const events = await storage.getFacultyCalendarEvents(userId, startDate, endDate);
      res.json(events);
    } catch (error) {
      console.error("Error fetching faculty calendar:", error);
      res.status(500).json({ error: "Failed to fetch calendar events" });
    }
  });

  app.get("/api/calendar/student", async (req, res) => {
    try {
      const userId = req.headers['x-user-id'] as string;
      const userRole = req.headers['x-user-role'] as string;
      
      if (!userId || userRole !== 'student') {
        return res.status(403).json({ error: "Student access required" });
      }
      
      const { start, end } = req.query;
      if (!start || !end) {
        return res.status(400).json({ error: "Start and end dates are required" });
      }
      
      const startDate = new Date(start as string);
      const endDate = new Date(end as string);
      
      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return res.status(400).json({ error: "Invalid date format" });
      }
      
      const events = await storage.getStudentCalendarEvents(userId, startDate, endDate);
      res.json(events);
    } catch (error) {
      console.error("Error fetching student calendar:", error);
      res.status(500).json({ error: "Failed to fetch calendar events" });
    }
  });

  // Public holidays endpoint for calendar (accessible by faculty and students)
  app.get("/api/calendar/holidays", async (req, res) => {
    try {
      const { start, end } = req.query;
      if (!start || !end) {
        return res.status(400).json({ error: "Start and end dates are required" });
      }
      
      const year = new Date(start as string).getFullYear();
      const holidays = await storage.getHolidaysByYear(year);
      res.json(holidays);
    } catch (error) {
      console.error("Error fetching holidays for calendar:", error);
      res.status(500).json({ error: "Failed to fetch holidays" });
    }
  });

  // Course Meetings API Routes
  app.get("/api/courses/:courseId/meetings", async (req, res) => {
    try {
      const meetings = await storage.getCourseMeetings(req.params.courseId);
      res.json(meetings);
    } catch (error) {
      console.error("Error fetching course meetings:", error);
      res.status(500).json({ error: "Failed to fetch course meetings" });
    }
  });

  app.post("/api/courses/:courseId/meetings", async (req, res) => {
    try {
      const { dayOfWeek, startTime, endTime, room, building, meetingType } = req.body;
      if (dayOfWeek === undefined || !startTime || !endTime) {
        return res.status(400).json({ error: "Day of week, start time, and end time are required" });
      }
      const meeting = await storage.createCourseMeeting({
        courseId: req.params.courseId,
        dayOfWeek,
        startTime,
        endTime,
        room,
        building,
        meetingType,
      });
      res.status(201).json(meeting);
    } catch (error) {
      console.error("Error creating course meeting:", error);
      res.status(500).json({ error: "Failed to create course meeting" });
    }
  });

  app.delete("/api/course-meetings/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteCourseMeeting(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Course meeting not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting course meeting:", error);
      res.status(500).json({ error: "Failed to delete course meeting" });
    }
  });

  // Profile API Routes
  app.get("/api/profile/student/:userId", async (req, res) => {
    try {
      const profile = await storage.getStudentProfile(req.params.userId);
      if (!profile) {
        return res.status(404).json({ error: "Student profile not found" });
      }
      res.json(profile);
    } catch (error) {
      console.error("Error fetching student profile:", error);
      res.status(500).json({ error: "Failed to fetch student profile" });
    }
  });

  app.post("/api/profile/student", async (req, res) => {
    try {
      const profile = await storage.createStudentProfile(req.body);
      res.status(201).json(profile);
    } catch (error) {
      console.error("Error creating student profile:", error);
      res.status(500).json({ error: "Failed to create student profile" });
    }
  });

  app.patch("/api/profile/student/:userId", async (req, res) => {
    try {
      const profile = await storage.updateStudentProfile(req.params.userId, req.body);
      if (!profile) {
        return res.status(404).json({ error: "Student profile not found" });
      }
      res.json(profile);
    } catch (error) {
      console.error("Error updating student profile:", error);
      res.status(500).json({ error: "Failed to update student profile" });
    }
  });

  app.get("/api/profile/faculty/:userId", async (req, res) => {
    try {
      const profile = await storage.getFacultyProfile(req.params.userId);
      if (!profile) {
        return res.status(404).json({ error: "Faculty profile not found" });
      }
      res.json(profile);
    } catch (error) {
      console.error("Error fetching faculty profile:", error);
      res.status(500).json({ error: "Failed to fetch faculty profile" });
    }
  });

  app.post("/api/profile/faculty", async (req, res) => {
    try {
      const profile = await storage.createFacultyProfile(req.body);
      res.status(201).json(profile);
    } catch (error) {
      console.error("Error creating faculty profile:", error);
      res.status(500).json({ error: "Failed to create faculty profile" });
    }
  });

  app.patch("/api/profile/faculty/:userId", async (req, res) => {
    try {
      const profile = await storage.updateFacultyProfile(req.params.userId, req.body);
      if (!profile) {
        return res.status(404).json({ error: "Faculty profile not found" });
      }
      res.json(profile);
    } catch (error) {
      console.error("Error updating faculty profile:", error);
      res.status(500).json({ error: "Failed to update faculty profile" });
    }
  });

  app.get("/api/profile/staff/:userId", async (req, res) => {
    try {
      const profile = await storage.getStaffProfile(req.params.userId);
      if (!profile) {
        return res.status(404).json({ error: "Staff profile not found" });
      }
      res.json(profile);
    } catch (error) {
      console.error("Error fetching staff profile:", error);
      res.status(500).json({ error: "Failed to fetch staff profile" });
    }
  });

  app.post("/api/profile/staff", async (req, res) => {
    try {
      const profile = await storage.createStaffProfile(req.body);
      res.status(201).json(profile);
    } catch (error) {
      console.error("Error creating staff profile:", error);
      res.status(500).json({ error: "Failed to create staff profile" });
    }
  });

  app.patch("/api/profile/staff/:userId", async (req, res) => {
    try {
      const profile = await storage.updateStaffProfile(req.params.userId, req.body);
      if (!profile) {
        return res.status(404).json({ error: "Staff profile not found" });
      }
      res.json(profile);
    } catch (error) {
      console.error("Error updating staff profile:", error);
      res.status(500).json({ error: "Failed to update staff profile" });
    }
  });

  // Super Admin Dashboard Stats endpoint
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      // Get all users
      const allUsers = await storage.getAllUsers();
      
      // Count students (users with 'student' role)
      const allStudents = allUsers.filter(u => u.roles.includes('student'));
      const activeStudents = allStudents.filter(u => u.isActive);
      const inactiveStudents = allStudents.filter(u => !u.isActive);
      
      // Count faculty
      const allFaculty = allUsers.filter(u => u.roles.includes('faculty'));
      const activeFaculty = allFaculty.filter(u => u.isActive);
      const inactiveFaculty = allFaculty.filter(u => !u.isActive);
      
      // Count staff
      const allStaff = allUsers.filter(u => u.roles.includes('staff'));
      const activeStaff = allStaff.filter(u => u.isActive);
      const inactiveStaff = allStaff.filter(u => !u.isActive);
      
      // Get current semester from settings
      const academicYearSetting = await storage.getSetting('academic_year');
      const currentSemesterSetting = await storage.getSetting('current_semester');
      const academicYear = academicYearSetting?.value || new Date().getFullYear().toString();
      const currentSemesterName = currentSemesterSetting?.value || 'Fall';
      const currentSemester = `${currentSemesterName} ${academicYear}`;
      
      // Get all courses and filter for current semester (active courses)
      const allCourses = await storage.getAllCourses();
      const activeCourses = allCourses.filter(c => c.semester === currentSemester);
      
      // Get all attendance records for current semester courses
      const activeCoursesIds = activeCourses.map(c => c.id);
      const allAttendance = await storage.getAllAttendance();
      
      // Calculate average attendance for current semester active courses
      const currentSemesterAttendance = allAttendance.filter(
        (a: { courseId: string; status: string }) => activeCoursesIds.includes(a.courseId) && (a.status === 'present' || a.status === 'absent')
      );
      
      let avgAttendance = 0;
      if (currentSemesterAttendance.length > 0) {
        const presentCount = currentSemesterAttendance.filter((a: { status: string }) => a.status === 'present').length;
        avgAttendance = Math.round((presentCount / currentSemesterAttendance.length) * 100 * 10) / 10;
      }
      
      // Get graduation rate from settings (default to 0 if not set)
      const graduationRateSetting = await storage.getSetting('graduation_rate');
      const graduationRate = graduationRateSetting ? parseFloat(graduationRateSetting.value) : 0;
      
      // Get departments count
      const departments = await storage.getAllDepartments();
      const departmentCount = departments.length;
      
      res.json({
        // Students
        totalStudents: allStudents.length,
        activeStudents: activeStudents.length,
        inactiveStudents: inactiveStudents.length,
        graduatedStudents: inactiveStudents.length, // Assuming inactive students are graduated/left
        
        // Faculty
        totalFaculty: allFaculty.length,
        activeFaculty: activeFaculty.length,
        inactiveFaculty: inactiveFaculty.length,
        
        // Staff
        totalStaff: allStaff.length,
        activeStaff: activeStaff.length,
        inactiveStaff: inactiveStaff.length,
        
        // Courses and attendance
        activeCourses: activeCourses.length,
        totalCourses: allCourses.length,
        avgAttendance,
        graduationRate,
        departmentCount,
        currentSemester,
      });
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ error: "Failed to fetch dashboard stats" });
    }
  });

  return httpServer;
}
