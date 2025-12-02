import { drizzle } from 'drizzle-orm/neon-serverless';
import { Pool } from '@neondatabase/serverless';
import { eq, and, or, desc, sql } from 'drizzle-orm';
import * as schema from '@shared/schema';
import type {
  InsertUser, User,
  InsertDepartment, Department,
  InsertCourse, Course,
  InsertCourseEnrollment, CourseEnrollment,
  InsertAttendanceRecord, AttendanceRecord,
  InsertEmergencyAlert, EmergencyAlert,
  InsertNotification, Notification,
  InsertAnnouncement, Announcement,
} from '@shared/schema';

const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
const db = drizzle(pool, { schema });

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined>;
  getUsersByRole(role: string): Promise<User[]>;
  getUserHierarchy(): Promise<User[]>;

  // Departments
  getDepartment(id: string): Promise<Department | undefined>;
  getAllDepartments(): Promise<Department[]>;
  createDepartment(dept: InsertDepartment): Promise<Department>;
  
  // Courses
  getCourse(id: string): Promise<Course | undefined>;
  getAllCourses(): Promise<Course[]>;
  getCoursesByFaculty(facultyId: string): Promise<Course[]>;
  createCourse(course: InsertCourse): Promise<Course>;
  updateCourse(id: string, updates: Partial<InsertCourse>): Promise<Course | undefined>;
  
  // Course Enrollments
  getEnrollmentsByCourse(courseId: string): Promise<CourseEnrollment[]>;
  getEnrollmentsByStudent(studentId: string): Promise<CourseEnrollment[]>;
  enrollStudent(enrollment: InsertCourseEnrollment): Promise<CourseEnrollment>;
  
  // Attendance
  getAttendanceRecord(id: string): Promise<AttendanceRecord | undefined>;
  getAttendanceByCourse(courseId: string, date?: Date): Promise<AttendanceRecord[]>;
  getAttendanceByStudent(studentId: string): Promise<AttendanceRecord[]>;
  markAttendance(record: InsertAttendanceRecord): Promise<AttendanceRecord>;
  updateAttendance(id: string, updates: Partial<InsertAttendanceRecord>): Promise<AttendanceRecord | undefined>;
  
  // Emergency Alerts
  getAllAlerts(): Promise<EmergencyAlert[]>;
  getActiveAlerts(): Promise<EmergencyAlert[]>;
  createAlert(alert: InsertEmergencyAlert): Promise<EmergencyAlert>;
  resolveAlert(id: string): Promise<EmergencyAlert | undefined>;
  
  // Notifications
  getNotificationsByUser(userId: string): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationRead(id: string): Promise<Notification | undefined>;

  // Announcements
  getAllAnnouncements(): Promise<Announcement[]>;
  getActiveAnnouncements(): Promise<Announcement[]>;
  getAnnouncementsBySeverity(severity: string): Promise<Announcement[]>;
  createAnnouncement(announcement: InsertAnnouncement): Promise<Announcement>;
  updateAnnouncement(id: string, updates: Partial<InsertAnnouncement>): Promise<Announcement | undefined>;
  deleteAnnouncement(id: string): Promise<boolean>;
}

export class DbStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(schema.users).where(eq(schema.users.id, id)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
    return result[0];
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(schema.users).where(eq(schema.users.isActive, true));
  }

  async createUser(user: InsertUser): Promise<User> {
    const result = await db.insert(schema.users).values(user).returning();
    return result[0];
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    const result = await db
      .update(schema.users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(schema.users.id, id))
      .returning();
    return result[0];
  }

  async getUsersByRole(role: string): Promise<User[]> {
    return await db
      .select()
      .from(schema.users)
      .where(sql`${schema.users.roles} @> ARRAY[${role}]::text[]`);
  }

  async getUserHierarchy(): Promise<User[]> {
    return await db.select().from(schema.users).where(eq(schema.users.isActive, true));
  }

  // Departments
  async getDepartment(id: string): Promise<Department | undefined> {
    const result = await db.select().from(schema.departments).where(eq(schema.departments.id, id)).limit(1);
    return result[0];
  }

  async getAllDepartments(): Promise<Department[]> {
    return await db.select().from(schema.departments);
  }

  async createDepartment(dept: InsertDepartment): Promise<Department> {
    const result = await db.insert(schema.departments).values(dept).returning();
    return result[0];
  }

  // Courses
  async getCourse(id: string): Promise<Course | undefined> {
    const result = await db.select().from(schema.courses).where(eq(schema.courses.id, id)).limit(1);
    return result[0];
  }

  async getAllCourses(): Promise<Course[]> {
    return await db.select().from(schema.courses);
  }

  async getCoursesByFaculty(facultyId: string): Promise<Course[]> {
    return await db.select().from(schema.courses).where(eq(schema.courses.facultyId, facultyId));
  }

  async createCourse(course: InsertCourse): Promise<Course> {
    const result = await db.insert(schema.courses).values(course).returning();
    return result[0];
  }

  async updateCourse(id: string, updates: Partial<InsertCourse>): Promise<Course | undefined> {
    const result = await db
      .update(schema.courses)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(schema.courses.id, id))
      .returning();
    return result[0];
  }

  // Course Enrollments
  async getEnrollmentsByCourse(courseId: string): Promise<CourseEnrollment[]> {
    return await db.select().from(schema.courseEnrollments).where(eq(schema.courseEnrollments.courseId, courseId));
  }

  async getEnrollmentsByStudent(studentId: string): Promise<CourseEnrollment[]> {
    return await db.select().from(schema.courseEnrollments).where(eq(schema.courseEnrollments.studentId, studentId));
  }

  async enrollStudent(enrollment: InsertCourseEnrollment): Promise<CourseEnrollment> {
    const result = await db.insert(schema.courseEnrollments).values(enrollment).returning();
    return result[0];
  }

  // Attendance
  async getAttendanceRecord(id: string): Promise<AttendanceRecord | undefined> {
    const result = await db.select().from(schema.attendanceRecords).where(eq(schema.attendanceRecords.id, id)).limit(1);
    return result[0];
  }

  async getAttendanceByCourse(courseId: string, date?: Date): Promise<AttendanceRecord[]> {
    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      
      return await db
        .select()
        .from(schema.attendanceRecords)
        .where(
          and(
            eq(schema.attendanceRecords.courseId, courseId),
            sql`${schema.attendanceRecords.markedAt} >= ${startOfDay}`,
            sql`${schema.attendanceRecords.markedAt} <= ${endOfDay}`
          )
        );
    }
    return await db.select().from(schema.attendanceRecords).where(eq(schema.attendanceRecords.courseId, courseId));
  }

  async getAttendanceByStudent(studentId: string): Promise<AttendanceRecord[]> {
    return await db
      .select()
      .from(schema.attendanceRecords)
      .where(eq(schema.attendanceRecords.studentId, studentId))
      .orderBy(desc(schema.attendanceRecords.markedAt));
  }

  async markAttendance(record: InsertAttendanceRecord): Promise<AttendanceRecord> {
    const result = await db.insert(schema.attendanceRecords).values(record).returning();
    return result[0];
  }

  async updateAttendance(id: string, updates: Partial<InsertAttendanceRecord>): Promise<AttendanceRecord | undefined> {
    const result = await db
      .update(schema.attendanceRecords)
      .set(updates)
      .where(eq(schema.attendanceRecords.id, id))
      .returning();
    return result[0];
  }

  // Emergency Alerts
  async getAllAlerts(): Promise<EmergencyAlert[]> {
    return await db.select().from(schema.emergencyAlerts).orderBy(desc(schema.emergencyAlerts.createdAt));
  }

  async getActiveAlerts(): Promise<EmergencyAlert[]> {
    return await db
      .select()
      .from(schema.emergencyAlerts)
      .where(eq(schema.emergencyAlerts.status, 'active'))
      .orderBy(desc(schema.emergencyAlerts.createdAt));
  }

  async createAlert(alert: InsertEmergencyAlert): Promise<EmergencyAlert> {
    const result = await db.insert(schema.emergencyAlerts).values(alert).returning();
    return result[0];
  }

  async resolveAlert(id: string): Promise<EmergencyAlert | undefined> {
    const result = await db
      .update(schema.emergencyAlerts)
      .set({ status: 'resolved', resolvedAt: new Date() })
      .where(eq(schema.emergencyAlerts.id, id))
      .returning();
    return result[0];
  }

  // Notifications
  async getNotificationsByUser(userId: string): Promise<Notification[]> {
    return await db
      .select()
      .from(schema.notifications)
      .where(eq(schema.notifications.userId, userId))
      .orderBy(desc(schema.notifications.createdAt));
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const result = await db.insert(schema.notifications).values(notification).returning();
    return result[0];
  }

  async markNotificationRead(id: string): Promise<Notification | undefined> {
    const result = await db
      .update(schema.notifications)
      .set({ isRead: true })
      .where(eq(schema.notifications.id, id))
      .returning();
    return result[0];
  }

  // Announcements
  async getAllAnnouncements(): Promise<Announcement[]> {
    return await db
      .select()
      .from(schema.announcements)
      .orderBy(desc(schema.announcements.createdAt));
  }

  async getActiveAnnouncements(): Promise<Announcement[]> {
    return await db
      .select()
      .from(schema.announcements)
      .where(eq(schema.announcements.isActive, true))
      .orderBy(desc(schema.announcements.createdAt));
  }

  async getAnnouncementsBySeverity(severity: string): Promise<Announcement[]> {
    return await db
      .select()
      .from(schema.announcements)
      .where(
        and(
          eq(schema.announcements.severity, severity),
          eq(schema.announcements.isActive, true)
        )
      )
      .orderBy(desc(schema.announcements.createdAt));
  }

  async createAnnouncement(announcement: InsertAnnouncement): Promise<Announcement> {
    const result = await db.insert(schema.announcements).values(announcement).returning();
    return result[0];
  }

  async updateAnnouncement(id: string, updates: Partial<InsertAnnouncement>): Promise<Announcement | undefined> {
    const result = await db
      .update(schema.announcements)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(schema.announcements.id, id))
      .returning();
    return result[0];
  }

  async deleteAnnouncement(id: string): Promise<boolean> {
    const result = await db
      .update(schema.announcements)
      .set({ isActive: false })
      .where(eq(schema.announcements.id, id))
      .returning();
    return result.length > 0;
  }
}

export const storage = new DbStorage();
