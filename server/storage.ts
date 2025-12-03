import { drizzle } from 'drizzle-orm/neon-serverless';
import { Pool, neonConfig } from '@neondatabase/serverless';
import { eq, and, or, desc, sql, inArray, gte, lte } from 'drizzle-orm';
import * as schema from '@shared/schema';
import ws from 'ws';
import type {
  InsertUser, User,
  InsertDepartment, Department,
  InsertCourse, Course,
  InsertCourseFaculty, CourseFaculty,
  InsertCourseEnrollment, CourseEnrollment,
  InsertCourseMeeting, CourseMeeting,
  InsertAttendanceRecord, AttendanceRecord,
  InsertAttendanceSession, AttendanceSession,
  InsertAttendanceRound, AttendanceRound,
  InsertEmergencyAlert, EmergencyAlert,
  InsertNotification, Notification,
  InsertAnnouncement, Announcement,
  InsertAnnouncementTarget, AnnouncementTarget,
  InsertSurvey, Survey,
  InsertSurveyQuestion, SurveyQuestion,
  InsertSurveyResponse, SurveyResponse,
  InsertSurveyAnswer, SurveyAnswer,
  InsertSystemSetting, SystemSetting,
  InsertHoliday, Holiday,
  InsertBuilding, Building,
  InsertStudentProfile, StudentProfile,
  InsertFacultyProfile, FacultyProfile,
  InsertStaffProfile, StaffProfile,
} from '@shared/schema';

// Configure WebSocket for Neon serverless in Node.js environment
neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
const db = drizzle(pool, { schema });

export interface AnnouncementWithTargets extends Announcement {
  targets: AnnouncementTarget[];
  creatorName?: string;
}

export interface CreateAnnouncementInput {
  announcement: InsertAnnouncement;
  targets: Omit<InsertAnnouncementTarget, 'announcementId'>[];
}

export interface SurveyWithDetails extends Survey {
  questions: SurveyQuestion[];
  responseCount: number;
  creatorName?: string;
}

export interface SurveyResponseWithAnswers extends SurveyResponse {
  answers: SurveyAnswer[];
  respondentName?: string;
}

export interface CourseWithFaculty extends Course {
  faculty: Array<{
    id: string;
    facultyId: string;
    name: string;
    email: string;
    phone: string | null;
    title: string | null;
    isPrimary: boolean;
  }>;
}

export interface CalendarEvent {
  id: string;
  type: 'holiday' | 'class' | 'event';
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD
  startTime?: string; // HH:MM
  endTime?: string; // HH:MM
  location?: string;
  building?: string;
  courseCode?: string;
  courseName?: string;
  meetingType?: string;
  facultyName?: string;
  isAllDay: boolean;
  color?: string;
}

export interface CourseMeetingWithCourse extends CourseMeeting {
  courseCode: string;
  courseName: string;
}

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
  updateDepartment(id: string, updates: Partial<InsertDepartment>): Promise<Department | undefined>;
  
  // Courses
  getCourse(id: string): Promise<CourseWithFaculty | undefined>;
  getAllCourses(): Promise<CourseWithFaculty[]>;
  getCoursesByFaculty(facultyId: string): Promise<CourseWithFaculty[]>;
  getCoursesByDepartment(departmentId: string): Promise<CourseWithFaculty[]>;
  createCourse(course: InsertCourse, facultyIds: string[]): Promise<CourseWithFaculty>;
  updateCourse(id: string, updates: Partial<InsertCourse>, facultyIds?: string[]): Promise<CourseWithFaculty | undefined>;
  deleteCourse(id: string): Promise<boolean>;
  
  // Course Faculty
  getCourseFaculty(courseId: string): Promise<CourseFaculty[]>;
  assignFacultyToCourse(courseId: string, facultyIds: string[]): Promise<CourseFaculty[]>;
  removeFacultyFromCourse(courseId: string, facultyId: string): Promise<boolean>;
  
  // Faculty by Department
  getFacultyByDepartment(departmentId: string): Promise<User[]>;
  
  // Students by Department
  getStudentsByDepartment(departmentId: string): Promise<User[]>;
  
  // Course Enrollments
  getEnrollmentsByCourse(courseId: string): Promise<CourseEnrollment[]>;
  getEnrollmentsByStudent(studentId: string): Promise<CourseEnrollment[]>;
  enrollStudent(enrollment: InsertCourseEnrollment): Promise<CourseEnrollment>;
  unenrollStudent(courseId: string, studentId: string): Promise<boolean>;
  getEnrolledStudentsWithDetails(courseId: string): Promise<User[]>;
  
  // Attendance
  getAllAttendance(): Promise<AttendanceRecord[]>;
  getAttendanceRecord(id: string): Promise<AttendanceRecord | undefined>;
  getAttendanceByCourse(courseId: string, date?: Date): Promise<AttendanceRecord[]>;
  getAttendanceByStudent(studentId: string): Promise<AttendanceRecord[]>;
  markAttendance(record: InsertAttendanceRecord): Promise<AttendanceRecord>;
  updateAttendance(id: string, updates: Partial<InsertAttendanceRecord>): Promise<AttendanceRecord | undefined>;
  
  // Attendance Sessions (QR-based)
  createAttendanceSession(session: InsertAttendanceSession): Promise<AttendanceSession>;
  getAttendanceSession(sessionId: string): Promise<AttendanceSession | undefined>;
  getActiveSessionForCourse(courseId: string): Promise<AttendanceSession | undefined>;
  getOrCreateDailySession(courseId: string, facultyId: string): Promise<AttendanceSession>;
  getAllActiveSessions(): Promise<AttendanceSession[]>;
  getSessionByToken(token: string): Promise<AttendanceSession | undefined>;
  updateSessionToken(sessionId: string, newToken: string, newExpiry: Date): Promise<AttendanceSession | undefined>;
  closeSession(sessionId: string): Promise<AttendanceSession | undefined>;
  advanceSessionRound(sessionId: string): Promise<AttendanceSession | undefined>;
  finalizeSession(sessionId: string): Promise<AttendanceSession | undefined>;
  resetSession(sessionId: string): Promise<AttendanceSession | undefined>;
  submitRound(sessionId: string, userId: string, presentCount: number, absentCount: number): Promise<{ session: AttendanceSession; round: AttendanceRound } | undefined>;
  getSessionRounds(sessionId: string): Promise<AttendanceRound[]>;
  getAttendanceBySessionGroupedByRound(sessionId: string): Promise<{ round: number; records: AttendanceRecord[] }[]>;
  isStudentEnrolled(courseId: string, studentId: string): Promise<boolean>;
  hasStudentMarkedAttendance(courseId: string, studentId: string, date: Date): Promise<boolean>;
  hasStudentMarkedAttendanceForSession(courseId: string, studentId: string, sessionId: string): Promise<boolean>;
  
  // Emergency Alerts
  getAllAlerts(): Promise<EmergencyAlert[]>;
  getActiveAlerts(): Promise<EmergencyAlert[]>;
  createAlert(alert: InsertEmergencyAlert): Promise<EmergencyAlert>;
  resolveAlert(id: string): Promise<EmergencyAlert | undefined>;
  
  // Notifications
  getNotificationsByUser(userId: string): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationRead(id: string): Promise<Notification | undefined>;

  // Announcements with Targeting
  getAllAnnouncements(): Promise<AnnouncementWithTargets[]>;
  getActiveAnnouncements(): Promise<AnnouncementWithTargets[]>;
  getAnnouncementsForUser(userId: string, userRoles: string[], userDept?: string): Promise<AnnouncementWithTargets[]>;
  getAnnouncementsBySeverity(severity: string): Promise<AnnouncementWithTargets[]>;
  createAnnouncementWithTargets(input: CreateAnnouncementInput): Promise<AnnouncementWithTargets>;
  updateAnnouncement(id: string, updates: Partial<InsertAnnouncement>): Promise<Announcement | undefined>;
  deleteAnnouncement(id: string): Promise<boolean>;

  // Surveys
  getAllSurveys(): Promise<SurveyWithDetails[]>;
  getActiveSurveys(): Promise<SurveyWithDetails[]>;
  getSurvey(id: string): Promise<SurveyWithDetails | undefined>;
  createSurvey(survey: InsertSurvey): Promise<Survey>;
  updateSurvey(id: string, updates: Partial<InsertSurvey>): Promise<Survey | undefined>;
  
  // Survey Questions
  getSurveyQuestions(surveyId: string): Promise<SurveyQuestion[]>;
  createSurveyQuestion(question: InsertSurveyQuestion): Promise<SurveyQuestion>;
  updateSurveyQuestion(id: string, updates: Partial<InsertSurveyQuestion>): Promise<SurveyQuestion | undefined>;
  deleteSurveyQuestion(id: string): Promise<boolean>;
  
  // Survey Responses
  getSurveyResponses(surveyId: string): Promise<SurveyResponseWithAnswers[]>;
  getUserSurveyResponse(surveyId: string, userId: string): Promise<SurveyResponse | undefined>;
  submitSurveyResponse(response: InsertSurveyResponse, answers: InsertSurveyAnswer[]): Promise<SurveyResponse>;

  // System Settings
  getAllSettings(): Promise<SystemSetting[]>;
  getSetting(key: string): Promise<SystemSetting | undefined>;
  setSetting(key: string, value: string, updatedBy?: string): Promise<SystemSetting>;
  deleteSetting(key: string): Promise<boolean>;

  // Holidays
  getAllHolidays(): Promise<Holiday[]>;
  getHolidaysByYear(year: number): Promise<Holiday[]>;
  createHoliday(holiday: InsertHoliday): Promise<Holiday>;
  updateHoliday(id: string, updates: Partial<InsertHoliday>): Promise<Holiday | undefined>;
  deleteHoliday(id: string): Promise<boolean>;
  isHoliday(date: Date): Promise<boolean>;

  // Buildings
  getAllBuildings(): Promise<Building[]>;
  getActiveBuildings(): Promise<Building[]>;
  getBuilding(id: string): Promise<Building | undefined>;
  createBuilding(building: InsertBuilding): Promise<Building>;
  updateBuilding(id: string, updates: Partial<InsertBuilding>): Promise<Building | undefined>;
  deleteBuilding(id: string): Promise<boolean>;

  // Student Profiles
  getStudentProfile(userId: string): Promise<StudentProfile | undefined>;
  createStudentProfile(profile: InsertStudentProfile): Promise<StudentProfile>;
  updateStudentProfile(userId: string, updates: Partial<InsertStudentProfile>): Promise<StudentProfile | undefined>;

  // Faculty Profiles
  getFacultyProfile(userId: string): Promise<FacultyProfile | undefined>;
  createFacultyProfile(profile: InsertFacultyProfile): Promise<FacultyProfile>;
  updateFacultyProfile(userId: string, updates: Partial<InsertFacultyProfile>): Promise<FacultyProfile | undefined>;

  // Staff Profiles
  getStaffProfile(userId: string): Promise<StaffProfile | undefined>;
  createStaffProfile(profile: InsertStaffProfile): Promise<StaffProfile>;
  updateStaffProfile(userId: string, updates: Partial<InsertStaffProfile>): Promise<StaffProfile | undefined>;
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

  async updateDepartment(id: string, updates: Partial<InsertDepartment>): Promise<Department | undefined> {
    const result = await db
      .update(schema.departments)
      .set(updates)
      .where(eq(schema.departments.id, id))
      .returning();
    return result[0];
  }

  // Helper to enrich courses with faculty info
  private async enrichCoursesWithFaculty(courses: Course[]): Promise<CourseWithFaculty[]> {
    if (courses.length === 0) return [];
    
    const courseIds = courses.map(c => c.id);
    const allFacultyAssignments = await db
      .select()
      .from(schema.courseFaculty)
      .where(inArray(schema.courseFaculty.courseId, courseIds));
    
    const facultyIds = [...new Set(allFacultyAssignments.map(cf => cf.facultyId))];
    const facultyUsers = facultyIds.length > 0
      ? await db.select().from(schema.users).where(inArray(schema.users.id, facultyIds))
      : [];
    
    const facultyMap = new Map(facultyUsers.map(u => [u.id, u]));
    
    return courses.map(course => {
      const courseFacultyAssignments = allFacultyAssignments.filter(cf => cf.courseId === course.id);
      return {
        ...course,
        faculty: courseFacultyAssignments.map(cf => {
          const user = facultyMap.get(cf.facultyId);
          return {
            id: cf.id,
            facultyId: cf.facultyId,
            name: user?.name || 'Unknown',
            email: user?.email || '',
            phone: user?.phone || null,
            title: user?.title || null,
            isPrimary: cf.isPrimary || false,
          };
        }),
      };
    });
  }

  // Courses
  async getCourse(id: string): Promise<CourseWithFaculty | undefined> {
    const result = await db.select().from(schema.courses).where(eq(schema.courses.id, id)).limit(1);
    if (!result[0]) return undefined;
    const enriched = await this.enrichCoursesWithFaculty([result[0]]);
    return enriched[0];
  }

  async getAllCourses(): Promise<CourseWithFaculty[]> {
    const courses = await db.select().from(schema.courses);
    return this.enrichCoursesWithFaculty(courses);
  }

  async getCoursesByFaculty(facultyId: string): Promise<CourseWithFaculty[]> {
    const facultyAssignments = await db
      .select()
      .from(schema.courseFaculty)
      .where(eq(schema.courseFaculty.facultyId, facultyId));
    
    if (facultyAssignments.length === 0) return [];
    
    const courseIds = facultyAssignments.map(cf => cf.courseId);
    const courses = await db
      .select()
      .from(schema.courses)
      .where(inArray(schema.courses.id, courseIds));
    
    return this.enrichCoursesWithFaculty(courses);
  }

  async createCourse(course: InsertCourse, facultyIds: string[] = []): Promise<CourseWithFaculty> {
    const result = await db.insert(schema.courses).values(course).returning();
    const newCourse = result[0];
    
    if (facultyIds.length > 0) {
      await this.assignFacultyToCourse(newCourse.id, facultyIds);
    }
    
    const enriched = await this.enrichCoursesWithFaculty([newCourse]);
    return enriched[0];
  }

  async updateCourse(id: string, updates: Partial<InsertCourse>, facultyIds?: string[]): Promise<CourseWithFaculty | undefined> {
    const result = await db
      .update(schema.courses)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(schema.courses.id, id))
      .returning();
    
    if (!result[0]) return undefined;
    
    if (facultyIds !== undefined) {
      await db.delete(schema.courseFaculty).where(eq(schema.courseFaculty.courseId, id));
      if (facultyIds.length > 0) {
        await this.assignFacultyToCourse(id, facultyIds);
      }
    }
    
    const enriched = await this.enrichCoursesWithFaculty([result[0]]);
    return enriched[0];
  }

  async deleteCourse(id: string): Promise<boolean> {
    const result = await db.delete(schema.courses).where(eq(schema.courses.id, id)).returning();
    return result.length > 0;
  }

  async getCoursesByDepartment(departmentId: string): Promise<CourseWithFaculty[]> {
    const courses = await db.select().from(schema.courses).where(eq(schema.courses.departmentId, departmentId));
    return this.enrichCoursesWithFaculty(courses);
  }

  // Course Faculty Management
  async getCourseFaculty(courseId: string): Promise<CourseFaculty[]> {
    return await db.select().from(schema.courseFaculty).where(eq(schema.courseFaculty.courseId, courseId));
  }

  async assignFacultyToCourse(courseId: string, facultyIds: string[]): Promise<CourseFaculty[]> {
    if (facultyIds.length === 0) return [];
    
    const assignments = facultyIds.map((facultyId, index) => ({
      courseId,
      facultyId,
      isPrimary: index === 0,
    }));
    
    const result = await db.insert(schema.courseFaculty).values(assignments).returning();
    return result;
  }

  async removeFacultyFromCourse(courseId: string, facultyId: string): Promise<boolean> {
    const result = await db
      .delete(schema.courseFaculty)
      .where(and(
        eq(schema.courseFaculty.courseId, courseId),
        eq(schema.courseFaculty.facultyId, facultyId)
      ))
      .returning();
    return result.length > 0;
  }

  async getFacultyByDepartment(departmentId: string): Promise<User[]> {
    const department = await this.getDepartment(departmentId);
    if (!department) return [];
    
    const allUsers = await db.select().from(schema.users).where(eq(schema.users.isActive, true));
    return allUsers.filter(u => 
      (u.dept === department.code || u.dept === department.name) && 
      u.roles.includes('faculty')
    );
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

  async unenrollStudent(courseId: string, studentId: string): Promise<boolean> {
    const result = await db
      .delete(schema.courseEnrollments)
      .where(and(
        eq(schema.courseEnrollments.courseId, courseId),
        eq(schema.courseEnrollments.studentId, studentId)
      ))
      .returning();
    return result.length > 0;
  }

  async getEnrolledStudentsWithDetails(courseId: string): Promise<User[]> {
    const enrollments = await this.getEnrollmentsByCourse(courseId);
    if (enrollments.length === 0) return [];
    
    const studentIds = enrollments.map(e => e.studentId);
    const students = await db
      .select()
      .from(schema.users)
      .where(inArray(schema.users.id, studentIds));
    return students;
  }

  async getStudentsByDepartment(departmentId: string): Promise<User[]> {
    const department = await this.getDepartment(departmentId);
    if (!department) return [];
    
    const allUsers = await db.select().from(schema.users).where(eq(schema.users.isActive, true));
    return allUsers.filter(u => 
      (u.dept === department.code || u.dept === department.name) && 
      u.roles.includes('student')
    );
  }

  // Attendance
  async getAllAttendance(): Promise<AttendanceRecord[]> {
    return await db.select().from(schema.attendanceRecords);
  }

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

  // Attendance Sessions (QR-based)
  async createAttendanceSession(session: InsertAttendanceSession): Promise<AttendanceSession> {
    const result = await db.insert(schema.attendanceSessions).values(session).returning();
    return result[0];
  }

  async getActiveSessionForCourse(courseId: string): Promise<AttendanceSession | undefined> {
    const now = new Date();
    const result = await db
      .select()
      .from(schema.attendanceSessions)
      .where(
        and(
          eq(schema.attendanceSessions.courseId, courseId),
          eq(schema.attendanceSessions.status, 'active'),
          sql`${schema.attendanceSessions.expiresAt} > ${now}`
        )
      )
      .limit(1);
    return result[0];
  }

  async getOrCreateDailySession(courseId: string, facultyId: string): Promise<AttendanceSession> {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);
    
    const existingSession = await db
      .select()
      .from(schema.attendanceSessions)
      .where(
        and(
          eq(schema.attendanceSessions.courseId, courseId),
          sql`${schema.attendanceSessions.startsAt} >= ${startOfDay}`,
          sql`${schema.attendanceSessions.startsAt} < ${endOfDay}`
        )
      )
      .orderBy(desc(schema.attendanceSessions.createdAt))
      .limit(1);
    
    if (existingSession[0]) {
      return existingSession[0];
    }
    
    const expiresAt = new Date(endOfDay.getTime());
    const dateStr = now.toISOString().split('T')[0].replace(/-/g, '');
    const uniqueToken = `daily_${courseId.slice(0, 8)}_${dateStr}_${Date.now()}`;
    
    const session = await this.createAttendanceSession({
      courseId,
      facultyId,
      token: uniqueToken,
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
    
    return session;
  }

  async getAllActiveSessions(): Promise<AttendanceSession[]> {
    const now = new Date();
    return await db
      .select()
      .from(schema.attendanceSessions)
      .where(
        and(
          eq(schema.attendanceSessions.status, 'active'),
          sql`${schema.attendanceSessions.expiresAt} > ${now}`
        )
      );
  }

  async getSessionByToken(token: string): Promise<AttendanceSession | undefined> {
    const result = await db
      .select()
      .from(schema.attendanceSessions)
      .where(eq(schema.attendanceSessions.token, token))
      .limit(1);
    return result[0];
  }

  async updateSessionToken(sessionId: string, newToken: string, newExpiry: Date): Promise<AttendanceSession | undefined> {
    const result = await db
      .update(schema.attendanceSessions)
      .set({ token: newToken, expiresAt: newExpiry, updatedAt: new Date() })
      .where(eq(schema.attendanceSessions.id, sessionId))
      .returning();
    return result[0];
  }

  async closeSession(sessionId: string): Promise<AttendanceSession | undefined> {
    const result = await db
      .update(schema.attendanceSessions)
      .set({ status: 'closed', updatedAt: new Date() })
      .where(eq(schema.attendanceSessions.id, sessionId))
      .returning();
    return result[0];
  }

  async getAttendanceSession(sessionId: string): Promise<AttendanceSession | undefined> {
    const result = await db
      .select()
      .from(schema.attendanceSessions)
      .where(eq(schema.attendanceSessions.id, sessionId))
      .limit(1);
    return result[0];
  }

  async advanceSessionRound(sessionId: string): Promise<AttendanceSession | undefined> {
    const session = await this.getAttendanceSession(sessionId);
    if (!session) return undefined;
    
    const currentRound = session.currentRound || 1;
    const maxRounds = session.maxRounds || 3;
    
    if (currentRound >= maxRounds) return session;
    
    const result = await db
      .update(schema.attendanceSessions)
      .set({ 
        currentRound: currentRound + 1,
        updatedAt: new Date() 
      })
      .where(eq(schema.attendanceSessions.id, sessionId))
      .returning();
    return result[0];
  }

  async finalizeSession(sessionId: string): Promise<AttendanceSession | undefined> {
    const result = await db
      .update(schema.attendanceSessions)
      .set({ 
        isFinalized: true, 
        finalizedAt: new Date(),
        status: 'finalized',
        updatedAt: new Date() 
      })
      .where(eq(schema.attendanceSessions.id, sessionId))
      .returning();
    return result[0];
  }

  async resetSession(sessionId: string): Promise<AttendanceSession | undefined> {
    // First get the session to find the courseId
    const session = await this.getAttendanceSession(sessionId);
    if (!session) return undefined;
    
    // Don't allow reset on finalized sessions
    if (session.isFinalized) {
      return session;
    }
    
    // Delete all attendance records for this course today (regardless of sessionId)
    const today = new Date();
    const startOfDay = new Date(today);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);
    
    await db
      .delete(schema.attendanceRecords)
      .where(
        and(
          eq(schema.attendanceRecords.courseId, session.courseId),
          gte(schema.attendanceRecords.markedAt, startOfDay),
          lte(schema.attendanceRecords.markedAt, endOfDay)
        )
      );
    
    // Keep round number the same, just update timestamp
    const result = await db
      .update(schema.attendanceSessions)
      .set({ 
        updatedAt: new Date() 
      })
      .where(eq(schema.attendanceSessions.id, sessionId))
      .returning();
    return result[0];
  }

  async submitRound(sessionId: string, userId: string, presentCount: number, absentCount: number): Promise<{ session: AttendanceSession; round: AttendanceRound } | undefined> {
    const session = await this.getAttendanceSession(sessionId);
    if (!session) return undefined;
    
    // Don't allow submit on finalized sessions
    if (session.isFinalized) return undefined;
    
    const currentRound = session.currentRound || 1;
    
    // Create round record with submission timestamp
    const roundResult = await db
      .insert(schema.attendanceRounds)
      .values({
        sessionId,
        roundNumber: currentRound,
        submittedBy: userId,
        presentCount,
        absentCount,
        createdBy: userId,
      })
      .returning();
    
    // Advance to next round if not at max
    const maxRounds = session.maxRounds || 3;
    let updatedSession = session;
    
    if (currentRound < maxRounds) {
      const sessionResult = await db
        .update(schema.attendanceSessions)
        .set({ 
          currentRound: currentRound + 1,
          updatedAt: new Date() 
        })
        .where(eq(schema.attendanceSessions.id, sessionId))
        .returning();
      updatedSession = sessionResult[0];
    }
    
    return { session: updatedSession, round: roundResult[0] };
  }

  async getSessionRounds(sessionId: string): Promise<AttendanceRound[]> {
    const result = await db
      .select()
      .from(schema.attendanceRounds)
      .where(eq(schema.attendanceRounds.sessionId, sessionId))
      .orderBy(schema.attendanceRounds.roundNumber);
    return result;
  }

  async getAttendanceBySessionGroupedByRound(sessionId: string): Promise<{ round: number; records: AttendanceRecord[] }[]> {
    const records = await db
      .select()
      .from(schema.attendanceRecords)
      .where(eq(schema.attendanceRecords.sessionId, sessionId))
      .orderBy(schema.attendanceRecords.markingRound, desc(schema.attendanceRecords.markedAt));
    
    const grouped = new Map<number, AttendanceRecord[]>();
    for (const record of records) {
      const round = record.markingRound || 1;
      if (!grouped.has(round)) {
        grouped.set(round, []);
      }
      grouped.get(round)!.push(record);
    }
    
    return Array.from(grouped.entries())
      .map(([round, records]) => ({ round, records }))
      .sort((a, b) => a.round - b.round);
  }

  async isStudentEnrolled(courseId: string, studentId: string): Promise<boolean> {
    const result = await db
      .select()
      .from(schema.courseEnrollments)
      .where(
        and(
          eq(schema.courseEnrollments.courseId, courseId),
          eq(schema.courseEnrollments.studentId, studentId)
        )
      )
      .limit(1);
    return result.length > 0;
  }

  async hasStudentMarkedAttendance(courseId: string, studentId: string, date: Date): Promise<boolean> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    
    const result = await db
      .select()
      .from(schema.attendanceRecords)
      .where(
        and(
          eq(schema.attendanceRecords.courseId, courseId),
          eq(schema.attendanceRecords.studentId, studentId),
          sql`${schema.attendanceRecords.markedAt} >= ${startOfDay}`,
          sql`${schema.attendanceRecords.markedAt} <= ${endOfDay}`
        )
      )
      .limit(1);
    return result.length > 0;
  }

  async hasStudentMarkedAttendanceForSession(courseId: string, studentId: string, sessionId: string): Promise<boolean> {
    const result = await db
      .select()
      .from(schema.attendanceRecords)
      .where(
        and(
          eq(schema.attendanceRecords.courseId, courseId),
          eq(schema.attendanceRecords.studentId, studentId),
          eq(schema.attendanceRecords.sessionId, sessionId)
        )
      )
      .limit(1);
    return result.length > 0;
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

  // Announcements with Targeting
  private async enrichAnnouncementsWithTargets(announcements: Announcement[]): Promise<AnnouncementWithTargets[]> {
    if (announcements.length === 0) return [];
    
    const announcementIds = announcements.map(a => a.id);
    const targets = await db
      .select()
      .from(schema.announcementTargets)
      .where(inArray(schema.announcementTargets.announcementId, announcementIds));
    
    const creatorIds = [...new Set(announcements.map(a => a.createdBy))];
    const creators = await db
      .select({ id: schema.users.id, name: schema.users.name })
      .from(schema.users)
      .where(inArray(schema.users.id, creatorIds));
    const creatorMap = new Map(creators.map(c => [c.id, c.name]));
    
    const targetsByAnnouncement = new Map<string, AnnouncementTarget[]>();
    for (const target of targets) {
      const existing = targetsByAnnouncement.get(target.announcementId) || [];
      existing.push(target);
      targetsByAnnouncement.set(target.announcementId, existing);
    }
    
    return announcements.map(a => ({
      ...a,
      targets: targetsByAnnouncement.get(a.id) || [],
      creatorName: creatorMap.get(a.createdBy) || 'Unknown',
    }));
  }

  async getAllAnnouncements(): Promise<AnnouncementWithTargets[]> {
    const announcements = await db
      .select()
      .from(schema.announcements)
      .orderBy(desc(schema.announcements.createdAt));
    return this.enrichAnnouncementsWithTargets(announcements);
  }

  async getActiveAnnouncements(): Promise<AnnouncementWithTargets[]> {
    const announcements = await db
      .select()
      .from(schema.announcements)
      .where(eq(schema.announcements.isActive, true))
      .orderBy(desc(schema.announcements.createdAt));
    return this.enrichAnnouncementsWithTargets(announcements);
  }

  async getAnnouncementsForUser(userId: string, userRoles: string[], userDept?: string): Promise<AnnouncementWithTargets[]> {
    // Get user's enrolled courses
    const enrollments = await db
      .select({ courseId: schema.courseEnrollments.courseId })
      .from(schema.courseEnrollments)
      .where(eq(schema.courseEnrollments.studentId, userId));
    const enrolledCourseIds = enrollments.map(e => e.courseId);
    
    // Get courses taught by this user (if faculty) - using courseFaculty junction table
    const taughtCourses = await db
      .select({ courseId: schema.courseFaculty.courseId })
      .from(schema.courseFaculty)
      .where(eq(schema.courseFaculty.facultyId, userId));
    const taughtCourseIds = taughtCourses.map(c => c.courseId);
    
    const allCourseIds = [...new Set([...enrolledCourseIds, ...taughtCourseIds])];
    
    // Get all active announcements
    const allAnnouncements = await db
      .select()
      .from(schema.announcements)
      .where(eq(schema.announcements.isActive, true))
      .orderBy(desc(schema.announcements.createdAt));
    
    if (allAnnouncements.length === 0) return [];
    
    const announcementIds = allAnnouncements.map(a => a.id);
    const allTargets = await db
      .select()
      .from(schema.announcementTargets)
      .where(inArray(schema.announcementTargets.announcementId, announcementIds));
    
    // Group targets by announcement
    const targetsByAnnouncement = new Map<string, AnnouncementTarget[]>();
    for (const target of allTargets) {
      const existing = targetsByAnnouncement.get(target.announcementId) || [];
      existing.push(target);
      targetsByAnnouncement.set(target.announcementId, existing);
    }
    
    // Filter announcements user can see
    const visibleAnnouncements = allAnnouncements.filter(announcement => {
      const targets = targetsByAnnouncement.get(announcement.id) || [];
      
      // If no targets, assume it's for everyone (backwards compatibility)
      if (targets.length === 0) return true;
      
      return targets.some(target => {
        switch (target.targetType) {
          case 'all':
            return true;
          case 'role':
            return target.targetRole && userRoles.includes(target.targetRole);
          case 'department':
            return target.targetDepartmentId && userDept === target.targetDepartmentId;
          case 'course':
            return target.targetCourseId && allCourseIds.includes(target.targetCourseId);
          case 'user':
            return target.targetUserId === userId;
          default:
            return false;
        }
      });
    });
    
    return this.enrichAnnouncementsWithTargets(visibleAnnouncements);
  }

  async getAnnouncementsBySeverity(severity: string): Promise<AnnouncementWithTargets[]> {
    const announcements = await db
      .select()
      .from(schema.announcements)
      .where(
        and(
          eq(schema.announcements.severity, severity),
          eq(schema.announcements.isActive, true)
        )
      )
      .orderBy(desc(schema.announcements.createdAt));
    return this.enrichAnnouncementsWithTargets(announcements);
  }

  async createAnnouncementWithTargets(input: CreateAnnouncementInput): Promise<AnnouncementWithTargets> {
    // Create the announcement
    const [announcement] = await db.insert(schema.announcements).values(input.announcement).returning();
    
    // Create targets
    const targets: AnnouncementTarget[] = [];
    if (input.targets.length > 0) {
      const targetValues = input.targets.map(t => ({
        ...t,
        announcementId: announcement.id,
      }));
      const insertedTargets = await db.insert(schema.announcementTargets).values(targetValues).returning();
      targets.push(...insertedTargets);
    }
    
    // Get creator name
    const creator = await this.getUser(announcement.createdBy);
    
    return {
      ...announcement,
      targets,
      creatorName: creator?.name || 'Unknown',
    };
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

  // Surveys
  private async enrichSurveysWithDetails(surveys: Survey[]): Promise<SurveyWithDetails[]> {
    if (surveys.length === 0) return [];
    
    const surveyIds = surveys.map(s => s.id);
    
    // Get all questions for these surveys
    const questions = await db
      .select()
      .from(schema.surveyQuestions)
      .where(inArray(schema.surveyQuestions.surveyId, surveyIds))
      .orderBy(schema.surveyQuestions.orderIndex);
    
    // Get response counts
    const responseCounts = await db
      .select({ 
        surveyId: schema.surveyResponses.surveyId, 
        count: sql<number>`count(*)::int` 
      })
      .from(schema.surveyResponses)
      .where(inArray(schema.surveyResponses.surveyId, surveyIds))
      .groupBy(schema.surveyResponses.surveyId);
    
    // Get creator names
    const creatorIds = [...new Set(surveys.map(s => s.createdBy))];
    const creators = await db
      .select({ id: schema.users.id, name: schema.users.name })
      .from(schema.users)
      .where(inArray(schema.users.id, creatorIds));
    const creatorMap = new Map(creators.map(c => [c.id, c.name]));
    
    // Map questions and counts to surveys
    const questionsBySurvey = new Map<string, SurveyQuestion[]>();
    for (const q of questions) {
      const existing = questionsBySurvey.get(q.surveyId) || [];
      existing.push(q);
      questionsBySurvey.set(q.surveyId, existing);
    }
    
    const countMap = new Map(responseCounts.map(r => [r.surveyId, r.count]));
    
    return surveys.map(s => ({
      ...s,
      questions: questionsBySurvey.get(s.id) || [],
      responseCount: countMap.get(s.id) || 0,
      creatorName: creatorMap.get(s.createdBy) || 'Unknown',
    }));
  }

  async getAllSurveys(): Promise<SurveyWithDetails[]> {
    const surveys = await db
      .select()
      .from(schema.surveys)
      .orderBy(desc(schema.surveys.createdAt));
    return this.enrichSurveysWithDetails(surveys);
  }

  async getActiveSurveys(): Promise<SurveyWithDetails[]> {
    const surveys = await db
      .select()
      .from(schema.surveys)
      .where(eq(schema.surveys.status, 'active'))
      .orderBy(desc(schema.surveys.createdAt));
    return this.enrichSurveysWithDetails(surveys);
  }

  async getSurvey(id: string): Promise<SurveyWithDetails | undefined> {
    const surveys = await db
      .select()
      .from(schema.surveys)
      .where(eq(schema.surveys.id, id))
      .limit(1);
    if (surveys.length === 0) return undefined;
    const enriched = await this.enrichSurveysWithDetails(surveys);
    return enriched[0];
  }

  async createSurvey(survey: InsertSurvey): Promise<Survey> {
    const result = await db.insert(schema.surveys).values(survey).returning();
    return result[0];
  }

  async updateSurvey(id: string, updates: Partial<InsertSurvey>): Promise<Survey | undefined> {
    const result = await db
      .update(schema.surveys)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(schema.surveys.id, id))
      .returning();
    return result[0];
  }

  // Survey Questions
  async getSurveyQuestions(surveyId: string): Promise<SurveyQuestion[]> {
    return await db
      .select()
      .from(schema.surveyQuestions)
      .where(eq(schema.surveyQuestions.surveyId, surveyId))
      .orderBy(schema.surveyQuestions.orderIndex);
  }

  async createSurveyQuestion(question: InsertSurveyQuestion): Promise<SurveyQuestion> {
    const result = await db.insert(schema.surveyQuestions).values(question).returning();
    return result[0];
  }

  async updateSurveyQuestion(id: string, updates: Partial<InsertSurveyQuestion>): Promise<SurveyQuestion | undefined> {
    const result = await db
      .update(schema.surveyQuestions)
      .set(updates)
      .where(eq(schema.surveyQuestions.id, id))
      .returning();
    return result[0];
  }

  async deleteSurveyQuestion(id: string): Promise<boolean> {
    const result = await db
      .delete(schema.surveyQuestions)
      .where(eq(schema.surveyQuestions.id, id))
      .returning();
    return result.length > 0;
  }

  // Survey Responses
  async getSurveyResponses(surveyId: string): Promise<SurveyResponseWithAnswers[]> {
    const responses = await db
      .select()
      .from(schema.surveyResponses)
      .where(eq(schema.surveyResponses.surveyId, surveyId))
      .orderBy(desc(schema.surveyResponses.submittedAt));
    
    if (responses.length === 0) return [];
    
    const responseIds = responses.map(r => r.id);
    const answers = await db
      .select()
      .from(schema.surveyAnswers)
      .where(inArray(schema.surveyAnswers.responseId, responseIds));
    
    // Get respondent names for non-anonymous responses
    const respondentIds = responses
      .filter(r => !r.isAnonymous && r.respondentId)
      .map(r => r.respondentId as string);
    
    const respondents = respondentIds.length > 0 
      ? await db
          .select({ id: schema.users.id, name: schema.users.name })
          .from(schema.users)
          .where(inArray(schema.users.id, respondentIds))
      : [];
    const respondentMap = new Map(respondents.map(r => [r.id, r.name]));
    
    const answersByResponse = new Map<string, SurveyAnswer[]>();
    for (const a of answers) {
      const existing = answersByResponse.get(a.responseId) || [];
      existing.push(a);
      answersByResponse.set(a.responseId, existing);
    }
    
    return responses.map(r => ({
      ...r,
      answers: answersByResponse.get(r.id) || [],
      respondentName: r.isAnonymous ? 'Anonymous' : (r.respondentId ? respondentMap.get(r.respondentId) || 'Unknown' : 'Unknown'),
    }));
  }

  async getUserSurveyResponse(surveyId: string, userId: string): Promise<SurveyResponse | undefined> {
    const result = await db
      .select()
      .from(schema.surveyResponses)
      .where(
        and(
          eq(schema.surveyResponses.surveyId, surveyId),
          eq(schema.surveyResponses.respondentId, userId)
        )
      )
      .limit(1);
    return result[0];
  }

  async submitSurveyResponse(response: InsertSurveyResponse, answers: InsertSurveyAnswer[]): Promise<SurveyResponse> {
    // Create response
    const [newResponse] = await db.insert(schema.surveyResponses).values(response).returning();
    
    // Create answers with the response ID
    if (answers.length > 0) {
      const answerValues = answers.map(a => ({
        ...a,
        responseId: newResponse.id,
      }));
      await db.insert(schema.surveyAnswers).values(answerValues);
    }
    
    return newResponse;
  }

  // System Settings
  async getAllSettings(): Promise<SystemSetting[]> {
    return await db.select().from(schema.systemSettings);
  }

  async getSetting(key: string): Promise<SystemSetting | undefined> {
    const result = await db
      .select()
      .from(schema.systemSettings)
      .where(eq(schema.systemSettings.key, key))
      .limit(1);
    return result[0];
  }

  async setSetting(key: string, value: string, updatedBy?: string): Promise<SystemSetting> {
    const existing = await this.getSetting(key);
    
    let validUpdatedBy: string | null = null;
    if (updatedBy) {
      const user = await this.getUser(updatedBy);
      if (user) {
        validUpdatedBy = updatedBy;
      }
    }
    
    if (existing) {
      const [updated] = await db
        .update(schema.systemSettings)
        .set({ value, updatedAt: new Date(), updatedBy: validUpdatedBy })
        .where(eq(schema.systemSettings.key, key))
        .returning();
      return updated;
    }
    const [created] = await db
      .insert(schema.systemSettings)
      .values({ key, value, updatedBy: validUpdatedBy })
      .returning();
    return created;
  }

  async deleteSetting(key: string): Promise<boolean> {
    const result = await db
      .delete(schema.systemSettings)
      .where(eq(schema.systemSettings.key, key))
      .returning();
    return result.length > 0;
  }

  // Holidays
  async getAllHolidays(): Promise<Holiday[]> {
    return await db.select().from(schema.holidays).orderBy(schema.holidays.date);
  }

  async getHolidaysByYear(year: number): Promise<Holiday[]> {
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year + 1, 0, 1);
    return await db
      .select()
      .from(schema.holidays)
      .where(
        and(
          sql`${schema.holidays.date} >= ${startDate}`,
          sql`${schema.holidays.date} < ${endDate}`
        )
      )
      .orderBy(schema.holidays.date);
  }

  async createHoliday(holiday: InsertHoliday): Promise<Holiday> {
    let validCreatedBy: string | null = null;
    if (holiday.createdBy) {
      const user = await this.getUser(holiday.createdBy);
      if (user) {
        validCreatedBy = holiday.createdBy;
      }
    }
    const [created] = await db.insert(schema.holidays).values({ ...holiday, createdBy: validCreatedBy }).returning();
    return created;
  }

  async updateHoliday(id: string, updates: Partial<InsertHoliday>): Promise<Holiday | undefined> {
    const [updated] = await db
      .update(schema.holidays)
      .set(updates)
      .where(eq(schema.holidays.id, id))
      .returning();
    return updated;
  }

  async deleteHoliday(id: string): Promise<boolean> {
    const result = await db
      .delete(schema.holidays)
      .where(eq(schema.holidays.id, id))
      .returning();
    return result.length > 0;
  }

  async isHoliday(date: Date): Promise<boolean> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    
    const result = await db
      .select()
      .from(schema.holidays)
      .where(
        and(
          sql`${schema.holidays.date} >= ${startOfDay}`,
          sql`${schema.holidays.date} <= ${endOfDay}`
        )
      )
      .limit(1);
    return result.length > 0;
  }

  // Buildings
  async getAllBuildings(): Promise<Building[]> {
    return await db.select().from(schema.buildings).orderBy(schema.buildings.name);
  }

  async getActiveBuildings(): Promise<Building[]> {
    return await db
      .select()
      .from(schema.buildings)
      .where(eq(schema.buildings.isActive, true))
      .orderBy(schema.buildings.name);
  }

  async getBuilding(id: string): Promise<Building | undefined> {
    const result = await db
      .select()
      .from(schema.buildings)
      .where(eq(schema.buildings.id, id))
      .limit(1);
    return result[0];
  }

  async createBuilding(building: InsertBuilding): Promise<Building> {
    const [created] = await db.insert(schema.buildings).values(building).returning();
    return created;
  }

  async updateBuilding(id: string, updates: Partial<InsertBuilding>): Promise<Building | undefined> {
    const [updated] = await db
      .update(schema.buildings)
      .set(updates)
      .where(eq(schema.buildings.id, id))
      .returning();
    return updated;
  }

  async deleteBuilding(id: string): Promise<boolean> {
    const result = await db
      .delete(schema.buildings)
      .where(eq(schema.buildings.id, id))
      .returning();
    return result.length > 0;
  }

  // Course Meetings
  async getCourseMeetings(courseId: string): Promise<CourseMeeting[]> {
    return await db
      .select()
      .from(schema.courseMeetings)
      .where(eq(schema.courseMeetings.courseId, courseId))
      .orderBy(schema.courseMeetings.dayOfWeek, schema.courseMeetings.startTime);
  }

  async createCourseMeeting(meeting: InsertCourseMeeting): Promise<CourseMeeting> {
    const [created] = await db.insert(schema.courseMeetings).values(meeting).returning();
    return created;
  }

  async updateCourseMeeting(id: string, updates: Partial<InsertCourseMeeting>): Promise<CourseMeeting | undefined> {
    const [updated] = await db
      .update(schema.courseMeetings)
      .set(updates)
      .where(eq(schema.courseMeetings.id, id))
      .returning();
    return updated;
  }

  async deleteCourseMeeting(id: string): Promise<boolean> {
    const result = await db
      .delete(schema.courseMeetings)
      .where(eq(schema.courseMeetings.id, id))
      .returning();
    return result.length > 0;
  }

  // Calendar - Get faculty calendar events
  async getFacultyCalendarEvents(facultyId: string, startDate: Date, endDate: Date): Promise<CalendarEvent[]> {
    const events: CalendarEvent[] = [];
    
    // Get holidays in date range
    const holidays = await db
      .select()
      .from(schema.holidays)
      .where(
        and(
          sql`${schema.holidays.date} >= ${startDate}`,
          sql`${schema.holidays.date} <= ${endDate}`
        )
      );
    
    for (const holiday of holidays) {
      events.push({
        id: `holiday-${holiday.id}`,
        type: 'holiday',
        title: holiday.name,
        date: holiday.date.toISOString().split('T')[0],
        isAllDay: true,
        color: '#ef4444',
      });
    }
    
    // Get faculty courses and their meetings
    const facultyCourses = await db
      .select({
        courseId: schema.courseFaculty.courseId,
        courseCode: schema.courses.code,
        courseName: schema.courses.name,
      })
      .from(schema.courseFaculty)
      .innerJoin(schema.courses, eq(schema.courseFaculty.courseId, schema.courses.id))
      .where(eq(schema.courseFaculty.facultyId, facultyId));
    
    const courseIds = facultyCourses.map(c => c.courseId);
    
    if (courseIds.length > 0) {
      const meetings = await db
        .select()
        .from(schema.courseMeetings)
        .where(
          and(
            inArray(schema.courseMeetings.courseId, courseIds),
            eq(schema.courseMeetings.isActive, true)
          )
        );
      
      // Expand meetings to actual dates in the range
      const current = new Date(startDate);
      while (current <= endDate) {
        const dayOfWeek = current.getDay();
        
        for (const meeting of meetings) {
          if (meeting.dayOfWeek === dayOfWeek) {
            const course = facultyCourses.find(c => c.courseId === meeting.courseId);
            if (course) {
              const dateStr = current.toISOString().split('T')[0];
              events.push({
                id: `class-${meeting.id}-${dateStr}`,
                type: 'class',
                title: course.courseCode,
                description: course.courseName,
                date: dateStr,
                startTime: meeting.startTime,
                endTime: meeting.endTime,
                location: meeting.room || undefined,
                building: meeting.building || undefined,
                courseCode: course.courseCode,
                courseName: course.courseName,
                meetingType: meeting.meetingType || 'lecture',
                isAllDay: false,
                color: '#6366f1',
              });
            }
          }
        }
        
        current.setDate(current.getDate() + 1);
      }
    }
    
    return events.sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      if (dateCompare !== 0) return dateCompare;
      if (a.isAllDay && !b.isAllDay) return -1;
      if (!a.isAllDay && b.isAllDay) return 1;
      return (a.startTime || '').localeCompare(b.startTime || '');
    });
  }

  // Calendar - Get student calendar events
  async getStudentCalendarEvents(studentId: string, startDate: Date, endDate: Date): Promise<CalendarEvent[]> {
    const events: CalendarEvent[] = [];
    
    // Get holidays in date range
    const holidays = await db
      .select()
      .from(schema.holidays)
      .where(
        and(
          sql`${schema.holidays.date} >= ${startDate}`,
          sql`${schema.holidays.date} <= ${endDate}`
        )
      );
    
    for (const holiday of holidays) {
      events.push({
        id: `holiday-${holiday.id}`,
        type: 'holiday',
        title: holiday.name,
        date: holiday.date.toISOString().split('T')[0],
        isAllDay: true,
        color: '#ef4444',
      });
    }
    
    // Get student enrolled courses and their meetings
    const enrolledCourses = await db
      .select({
        courseId: schema.courseEnrollments.courseId,
        courseCode: schema.courses.code,
        courseName: schema.courses.name,
      })
      .from(schema.courseEnrollments)
      .innerJoin(schema.courses, eq(schema.courseEnrollments.courseId, schema.courses.id))
      .where(eq(schema.courseEnrollments.studentId, studentId));
    
    const courseIds = enrolledCourses.map(c => c.courseId);
    
    if (courseIds.length > 0) {
      // Get primary faculty for each course
      const courseFaculty = await db
        .select({
          courseId: schema.courseFaculty.courseId,
          facultyName: schema.users.name,
        })
        .from(schema.courseFaculty)
        .innerJoin(schema.users, eq(schema.courseFaculty.facultyId, schema.users.id))
        .where(
          and(
            inArray(schema.courseFaculty.courseId, courseIds),
            eq(schema.courseFaculty.isPrimary, true)
          )
        );
      
      // Create a map of courseId to faculty name
      const facultyMap = new Map(courseFaculty.map(cf => [cf.courseId, cf.facultyName]));
      
      const meetings = await db
        .select()
        .from(schema.courseMeetings)
        .where(
          and(
            inArray(schema.courseMeetings.courseId, courseIds),
            eq(schema.courseMeetings.isActive, true)
          )
        );
      
      // Expand meetings to actual dates in the range
      const current = new Date(startDate);
      while (current <= endDate) {
        const dayOfWeek = current.getDay();
        
        for (const meeting of meetings) {
          if (meeting.dayOfWeek === dayOfWeek) {
            const course = enrolledCourses.find(c => c.courseId === meeting.courseId);
            if (course) {
              const dateStr = current.toISOString().split('T')[0];
              events.push({
                id: `class-${meeting.id}-${dateStr}`,
                type: 'class',
                title: course.courseCode,
                description: course.courseName,
                date: dateStr,
                startTime: meeting.startTime,
                endTime: meeting.endTime,
                location: meeting.room || undefined,
                building: meeting.building || undefined,
                courseCode: course.courseCode,
                courseName: course.courseName,
                meetingType: meeting.meetingType || 'lecture',
                facultyName: facultyMap.get(course.courseId) || undefined,
                isAllDay: false,
                color: '#10b981',
              });
            }
          }
        }
        
        current.setDate(current.getDate() + 1);
      }
    }
    
    return events.sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      if (dateCompare !== 0) return dateCompare;
      if (a.isAllDay && !b.isAllDay) return -1;
      if (!a.isAllDay && b.isAllDay) return 1;
      return (a.startTime || '').localeCompare(b.startTime || '');
    });
  }

  // Student Profiles
  async getStudentProfile(userId: string): Promise<StudentProfile | undefined> {
    const result = await db.select().from(schema.studentProfiles).where(eq(schema.studentProfiles.userId, userId)).limit(1);
    return result[0];
  }

  async createStudentProfile(profile: InsertStudentProfile): Promise<StudentProfile> {
    const result = await db.insert(schema.studentProfiles).values(profile).returning();
    return result[0];
  }

  async updateStudentProfile(userId: string, updates: Partial<InsertStudentProfile>): Promise<StudentProfile | undefined> {
    const result = await db.update(schema.studentProfiles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(schema.studentProfiles.userId, userId))
      .returning();
    return result[0];
  }

  // Faculty Profiles
  async getFacultyProfile(userId: string): Promise<FacultyProfile | undefined> {
    const result = await db.select().from(schema.facultyProfiles).where(eq(schema.facultyProfiles.userId, userId)).limit(1);
    return result[0];
  }

  async createFacultyProfile(profile: InsertFacultyProfile): Promise<FacultyProfile> {
    const result = await db.insert(schema.facultyProfiles).values(profile).returning();
    return result[0];
  }

  async updateFacultyProfile(userId: string, updates: Partial<InsertFacultyProfile>): Promise<FacultyProfile | undefined> {
    const result = await db.update(schema.facultyProfiles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(schema.facultyProfiles.userId, userId))
      .returning();
    return result[0];
  }

  // Staff Profiles
  async getStaffProfile(userId: string): Promise<StaffProfile | undefined> {
    const result = await db.select().from(schema.staffProfiles).where(eq(schema.staffProfiles.userId, userId)).limit(1);
    return result[0];
  }

  async createStaffProfile(profile: InsertStaffProfile): Promise<StaffProfile> {
    const result = await db.insert(schema.staffProfiles).values(profile).returning();
    return result[0];
  }

  async updateStaffProfile(userId: string, updates: Partial<InsertStaffProfile>): Promise<StaffProfile | undefined> {
    const result = await db.update(schema.staffProfiles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(schema.staffProfiles.userId, userId))
      .returning();
    return result[0];
  }
}

export const storage = new DbStorage();
