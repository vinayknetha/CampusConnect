import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Valid Roles: 'super_admin', 'dept_admin', 'faculty', 'staff', 'student'
// Users Table with Multi-Role Support and Hierarchy
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  password: text("password").notNull(),
  roles: text("roles").array().notNull().default(sql`ARRAY['student']::text[]`),
  avatar: text("avatar"),
  title: text("title"),
  dept: text("dept"),
  reportsTo: varchar("reports_to").references(() => users.id),
  isActive: boolean("is_active").notNull().default(true),
  // Audit columns
  createdBy: varchar("created_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const selectUserSchema = createSelectSchema(users);

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Departments Table
export const departments = pgTable("departments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  code: text("code").notNull().unique(),
  headId: varchar("head_id").references(() => users.id),
  description: text("description"),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertDepartmentSchema = createInsertSchema(departments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertDepartment = z.infer<typeof insertDepartmentSchema>;
export type Department = typeof departments.$inferSelect;

// Courses Table
export const courses = pgTable("courses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  departmentId: varchar("department_id").references(() => departments.id),
  schedule: text("schedule"),
  room: text("room"),
  building: text("building"),
  semester: text("semester"),
  maxStudents: integer("max_students"),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCourseSchema = createInsertSchema(courses).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type Course = typeof courses.$inferSelect;

// Course Faculty Assignments (Many-to-Many)
export const courseFaculty = pgTable("course_faculty", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  courseId: varchar("course_id").references(() => courses.id, { onDelete: 'cascade' }).notNull(),
  facultyId: varchar("faculty_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  isPrimary: boolean("is_primary").default(false),
  assignedAt: timestamp("assigned_at").defaultNow().notNull(),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCourseFacultySchema = createInsertSchema(courseFaculty).omit({
  id: true,
  assignedAt: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCourseFaculty = z.infer<typeof insertCourseFacultySchema>;
export type CourseFaculty = typeof courseFaculty.$inferSelect;

// Course Enrollments Table
export const courseEnrollments = pgTable("course_enrollments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  courseId: varchar("course_id").references(() => courses.id, { onDelete: 'cascade' }).notNull(),
  studentId: varchar("student_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  enrolledAt: timestamp("enrolled_at").defaultNow().notNull(),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCourseEnrollmentSchema = createInsertSchema(courseEnrollments).omit({
  id: true,
  enrolledAt: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCourseEnrollment = z.infer<typeof insertCourseEnrollmentSchema>;
export type CourseEnrollment = typeof courseEnrollments.$inferSelect;

// Course Meetings Table - Structured class schedule
export const courseMeetings = pgTable("course_meetings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  courseId: varchar("course_id").references(() => courses.id, { onDelete: 'cascade' }).notNull(),
  dayOfWeek: integer("day_of_week").notNull(), // 0=Sunday, 1=Monday, ..., 6=Saturday
  startTime: text("start_time").notNull(), // "09:00" format
  endTime: text("end_time").notNull(), // "10:30" format
  room: text("room"),
  building: text("building"),
  meetingType: text("meeting_type").default('lecture'), // 'lecture', 'lab', 'tutorial', 'seminar'
  isActive: boolean("is_active").notNull().default(true),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCourseMeetingSchema = createInsertSchema(courseMeetings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCourseMeeting = z.infer<typeof insertCourseMeetingSchema>;
export type CourseMeeting = typeof courseMeetings.$inferSelect;

// Attendance Records Table
export const attendanceRecords = pgTable("attendance_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  courseId: varchar("course_id").references(() => courses.id, { onDelete: 'cascade' }).notNull(),
  studentId: varchar("student_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  sessionId: varchar("session_id"), // References attendance_sessions.id
  status: text("status").notNull(), // 'present', 'absent', 'late', 'pending'
  markingRound: integer("marking_round").default(1), // 1, 2, or 3 for multi-round marking
  markedAt: timestamp("marked_at").defaultNow().notNull(),
  markedBy: varchar("marked_by").references(() => users.id),
  method: text("method"), // 'qr', 'geofence', 'manual', 'facial', 'swipe'
  location: text("location"),
  geoVerified: boolean("geo_verified").default(false),
  notes: text("notes"),
  sessionStartTime: text("session_start_time"), // Store the session time slot for history display
  sessionEndTime: text("session_end_time"), // Store the session time slot for history display
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAttendanceRecordSchema = createInsertSchema(attendanceRecords).omit({
  id: true,
  markedAt: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAttendanceRecord = z.infer<typeof insertAttendanceRecordSchema>;
export type AttendanceRecord = typeof attendanceRecords.$inferSelect;

// Attendance Sessions Table - For QR code based attendance
export const attendanceSessions = pgTable("attendance_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  courseId: varchar("course_id").references(() => courses.id, { onDelete: 'cascade' }).notNull(),
  facultyId: varchar("faculty_id").references(() => users.id).notNull(),
  token: text("token").notNull().unique(),
  status: text("status").notNull().default('active'), // 'active', 'expired', 'closed', 'finalized'
  currentRound: integer("current_round").default(1), // Current marking round (1, 2, or 3)
  maxRounds: integer("max_rounds").default(3), // Maximum allowed rounds for session
  isFinalized: boolean("is_finalized").default(false), // Whether marking is finalized
  finalizedAt: timestamp("finalized_at"), // When the session was finalized
  startsAt: timestamp("starts_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  refreshInterval: integer("refresh_interval").default(30), // seconds
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAttendanceSessionSchema = createInsertSchema(attendanceSessions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAttendanceSession = z.infer<typeof insertAttendanceSessionSchema>;
export type AttendanceSession = typeof attendanceSessions.$inferSelect;

// Attendance Rounds Table - Track when each marking round was submitted
export const attendanceRounds = pgTable("attendance_rounds", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").references(() => attendanceSessions.id, { onDelete: 'cascade' }).notNull(),
  roundNumber: integer("round_number").notNull(),
  submittedAt: timestamp("submitted_at").defaultNow().notNull(),
  submittedBy: varchar("submitted_by").references(() => users.id).notNull(),
  presentCount: integer("present_count").default(0),
  absentCount: integer("absent_count").default(0),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAttendanceRoundSchema = createInsertSchema(attendanceRounds).omit({
  id: true,
  submittedAt: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAttendanceRound = z.infer<typeof insertAttendanceRoundSchema>;
export type AttendanceRound = typeof attendanceRounds.$inferSelect;

// Emergency Alerts Table
export const emergencyAlerts = pgTable("emergency_alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull(), // 'fire', 'weather', 'security', 'medical', 'drill'
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  targetAudience: text("target_audience").notNull(), // 'all', 'students', 'faculty', 'building_a', etc
  broadcastBy: varchar("broadcast_by").references(() => users.id).notNull(),
  status: text("status").notNull().default('active'), // 'active', 'resolved', 'cancelled'
  resolvedAt: timestamp("resolved_at"),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertEmergencyAlertSchema = createInsertSchema(emergencyAlerts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  resolvedAt: true,
});

export type InsertEmergencyAlert = z.infer<typeof insertEmergencyAlertSchema>;
export type EmergencyAlert = typeof emergencyAlerts.$inferSelect;

// Notifications Table
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  type: text("type").notNull(), // 'info', 'alert', 'success', 'warning'
  isRead: boolean("is_read").notNull().default(false),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

// Announcements Table with Severity Levels
export const announcements = pgTable("announcements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  content: text("content").notNull(),
  severity: text("severity").notNull(), // 'info', 'urgent', 'emergency', 'action_required'
  isActive: boolean("is_active").notNull().default(true),
  expiresAt: timestamp("expires_at"),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAnnouncementSchema = createInsertSchema(announcements).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAnnouncement = z.infer<typeof insertAnnouncementSchema>;
export type Announcement = typeof announcements.$inferSelect;

// Announcement Targets Table for flexible targeting
export const announcementTargets = pgTable("announcement_targets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  announcementId: varchar("announcement_id").references(() => announcements.id, { onDelete: 'cascade' }).notNull(),
  targetType: text("target_type").notNull(), // 'all', 'role', 'department', 'course', 'user'
  targetRole: text("target_role"), // 'student', 'faculty', 'dept_admin', 'super_admin'
  targetDepartmentId: varchar("target_department_id").references(() => departments.id, { onDelete: 'cascade' }),
  targetCourseId: varchar("target_course_id").references(() => courses.id, { onDelete: 'cascade' }),
  targetUserId: varchar("target_user_id").references(() => users.id, { onDelete: 'cascade' }),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAnnouncementTargetSchema = createInsertSchema(announcementTargets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAnnouncementTarget = z.infer<typeof insertAnnouncementTargetSchema>;
export type AnnouncementTarget = typeof announcementTargets.$inferSelect;

// Surveys Table
export const surveys = pgTable("surveys", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  isAnonymous: boolean("is_anonymous").notNull().default(false),
  status: text("status").notNull().default('draft'), // 'draft', 'active', 'closed'
  startsAt: timestamp("starts_at"),
  endsAt: timestamp("ends_at"),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSurveySchema = createInsertSchema(surveys).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSurvey = z.infer<typeof insertSurveySchema>;
export type Survey = typeof surveys.$inferSelect;

// Survey Questions Table
export const surveyQuestions = pgTable("survey_questions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  surveyId: varchar("survey_id").references(() => surveys.id, { onDelete: 'cascade' }).notNull(),
  questionText: text("question_text").notNull(),
  questionType: text("question_type").notNull(), // 'text', 'multiple_choice', 'rating', 'yes_no'
  options: text("options").array(), // For multiple choice questions
  isRequired: boolean("is_required").notNull().default(true),
  orderIndex: integer("order_index").notNull().default(0),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSurveyQuestionSchema = createInsertSchema(surveyQuestions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSurveyQuestion = z.infer<typeof insertSurveyQuestionSchema>;
export type SurveyQuestion = typeof surveyQuestions.$inferSelect;

// Survey Responses Table
export const surveyResponses = pgTable("survey_responses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  surveyId: varchar("survey_id").references(() => surveys.id, { onDelete: 'cascade' }).notNull(),
  respondentId: varchar("respondent_id").references(() => users.id, { onDelete: 'cascade' }),
  isAnonymous: boolean("is_anonymous").notNull().default(false),
  submittedAt: timestamp("submitted_at").defaultNow().notNull(),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSurveyResponseSchema = createInsertSchema(surveyResponses).omit({
  id: true,
  submittedAt: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSurveyResponse = z.infer<typeof insertSurveyResponseSchema>;
export type SurveyResponse = typeof surveyResponses.$inferSelect;

// Survey Answers Table
export const surveyAnswers = pgTable("survey_answers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  responseId: varchar("response_id").references(() => surveyResponses.id, { onDelete: 'cascade' }).notNull(),
  questionId: varchar("question_id").references(() => surveyQuestions.id, { onDelete: 'cascade' }).notNull(),
  answerText: text("answer_text"),
  selectedOptions: text("selected_options").array(),
  ratingValue: integer("rating_value"),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSurveyAnswerSchema = createInsertSchema(surveyAnswers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSurveyAnswer = z.infer<typeof insertSurveyAnswerSchema>;
export type SurveyAnswer = typeof surveyAnswers.$inferSelect;

// Sessions Table for Authentication
export const sessions = pgTable("sessions", {
  sid: varchar("sid").primaryKey(),
  sess: text("sess").notNull(),
  expire: timestamp("expire").notNull(),
});

// System Settings Table (Key-Value Store)
export const systemSettings = pgTable("system_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedBy: varchar("updated_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSystemSettingSchema = createInsertSchema(systemSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSystemSetting = z.infer<typeof insertSystemSettingSchema>;
export type SystemSetting = typeof systemSettings.$inferSelect;

// Holidays Table
export const holidays = pgTable("holidays", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  date: timestamp("date").notNull(),
  isRecurring: boolean("is_recurring").notNull().default(false),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertHolidaySchema = createInsertSchema(holidays).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertHoliday = z.infer<typeof insertHolidaySchema>;
export type Holiday = typeof holidays.$inferSelect;

// Buildings Table
export const buildings = pgTable("buildings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  address: text("address"),
  floors: integer("floors"),
  classrooms: integer("classrooms"),
  isActive: boolean("is_active").notNull().default(true),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertBuildingSchema = createInsertSchema(buildings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertBuilding = z.infer<typeof insertBuildingSchema>;
export type Building = typeof buildings.$inferSelect;

// Student Profiles Table - Role-specific data for students
export const studentProfiles = pgTable("student_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull().unique(),
  rollNumber: text("roll_number").notNull().unique(),
  admissionYear: integer("admission_year"),
  expectedGraduation: integer("expected_graduation"),
  program: text("program"), // 'Bachelor', 'Master', 'PhD'
  major: text("major"),
  minor: text("minor"),
  semester: integer("semester"),
  section: text("section"),
  cgpa: text("cgpa"),
  guardianName: text("guardian_name"),
  guardianPhone: text("guardian_phone"),
  guardianEmail: text("guardian_email"),
  address: text("address"),
  bloodGroup: text("blood_group"),
  dateOfBirth: timestamp("date_of_birth"),
  gender: text("gender"),
  nationality: text("nationality"),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertStudentProfileSchema = createInsertSchema(studentProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertStudentProfile = z.infer<typeof insertStudentProfileSchema>;
export type StudentProfile = typeof studentProfiles.$inferSelect;

// Faculty Profiles Table - Role-specific data for faculty
export const facultyProfiles = pgTable("faculty_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull().unique(),
  employeeId: text("employee_id").notNull().unique(),
  designation: text("designation"), // 'Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer'
  qualification: text("qualification"),
  specialization: text("specialization"),
  experience: integer("experience"), // years
  joiningDate: timestamp("joining_date"),
  officeRoom: text("office_room"),
  officeHours: text("office_hours"),
  researchInterests: text("research_interests"),
  publications: integer("publications"),
  address: text("address"),
  bloodGroup: text("blood_group"),
  dateOfBirth: timestamp("date_of_birth"),
  gender: text("gender"),
  emergencyContact: text("emergency_contact"),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertFacultyProfileSchema = createInsertSchema(facultyProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertFacultyProfile = z.infer<typeof insertFacultyProfileSchema>;
export type FacultyProfile = typeof facultyProfiles.$inferSelect;

// Staff Profiles Table - Role-specific data for staff
export const staffProfiles = pgTable("staff_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }).notNull().unique(),
  employeeId: text("employee_id").notNull().unique(),
  designation: text("designation"),
  department: text("department"),
  joiningDate: timestamp("joining_date"),
  workShift: text("work_shift"), // 'morning', 'evening', 'night'
  officeLocation: text("office_location"),
  supervisor: text("supervisor"),
  address: text("address"),
  bloodGroup: text("blood_group"),
  dateOfBirth: timestamp("date_of_birth"),
  gender: text("gender"),
  emergencyContact: text("emergency_contact"),
  // Audit columns
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  modifiedBy: varchar("modified_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertStaffProfileSchema = createInsertSchema(staffProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertStaffProfile = z.infer<typeof insertStaffProfileSchema>;
export type StaffProfile = typeof staffProfiles.$inferSelect;
