import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from 'ws';
import * as schema from '../shared/schema';

neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
const db = drizzle(pool, { schema });

async function seed() {
  console.log('Seeding database...');

  await db.delete(schema.announcementTargets);
  await db.delete(schema.announcements);
  await db.delete(schema.courseEnrollments);
  await db.delete(schema.attendanceRecords);
  await db.delete(schema.courses);
  await db.delete(schema.departments);
  await db.delete(schema.users);

  // Create Multiple Super Admins
  const [superAdmin1] = await db.insert(schema.users).values({
    name: 'Dr. Sarah Conner',
    email: 'sarah@campus.one',
    password: 'password123',
    roles: ['super_admin'],
    avatar: 'https://i.pravatar.cc/150?u=1',
    title: 'Dean of Technology',
    isActive: true,
  }).returning();

  const [superAdmin2] = await db.insert(schema.users).values({
    name: 'Prof. James Mitchell',
    email: 'james@campus.one',
    password: 'password123',
    roles: ['super_admin'],
    avatar: 'https://i.pravatar.cc/150?u=20',
    title: 'Vice Chancellor',
    isActive: true,
  }).returning();

  const [superAdmin3] = await db.insert(schema.users).values({
    name: 'Dr. Maria Rodriguez',
    email: 'maria@campus.one',
    password: 'password123',
    roles: ['super_admin'],
    avatar: 'https://i.pravatar.cc/150?u=21',
    title: 'Registrar General',
    isActive: true,
  }).returning();

  console.log('Created Super Admins:', superAdmin1.name, superAdmin2.name, superAdmin3.name);

  // Create Departments
  const [csDept] = await db.insert(schema.departments).values({
    name: 'Computer Science',
    code: 'CS',
    description: 'Department of Computer Science and Engineering',
  }).returning();

  const [histDept] = await db.insert(schema.departments).values({
    name: 'History',
    code: 'HIST',
    description: 'Department of Historical Studies',
  }).returning();

  const [mathDept] = await db.insert(schema.departments).values({
    name: 'Mathematics',
    code: 'MATH',
    description: 'Department of Mathematics',
  }).returning();

  console.log('Created Departments:', csDept.name, histDept.name, mathDept.name);

  // Create Dept Admins (report to Super Admin)
  const [csDeptAdmin] = await db.insert(schema.users).values({
    name: 'Alice Johnson',
    email: 'alice@cs.campus.one',
    password: 'password123',
    roles: ['dept_admin', 'faculty'],
    avatar: 'https://i.pravatar.cc/150?u=3',
    title: 'Head of Computer Science',
    dept: 'Computer Science',
    reportsTo: superAdmin1.id,
    isActive: true,
  }).returning();

  const [histDeptAdmin] = await db.insert(schema.users).values({
    name: 'Dr. Henry Jones',
    email: 'henry@hist.campus.one',
    password: 'password123',
    roles: ['dept_admin'],
    avatar: 'https://i.pravatar.cc/150?u=9',
    title: 'Head of History',
    dept: 'History',
    reportsTo: superAdmin1.id,
    isActive: true,
  }).returning();

  const [mathDeptAdmin] = await db.insert(schema.users).values({
    name: 'Dr. Katherine Johnson',
    email: 'katherine@math.campus.one',
    password: 'password123',
    roles: ['dept_admin', 'faculty'],
    avatar: 'https://i.pravatar.cc/150?u=10',
    title: 'Head of Mathematics',
    dept: 'Mathematics',
    reportsTo: superAdmin2.id,
    isActive: true,
  }).returning();

  console.log('Created Dept Admins:', csDeptAdmin.name, histDeptAdmin.name, mathDeptAdmin.name);

  // Create Staff (report to Dept Admins)
  const csStaff = await db.insert(schema.users).values([
    {
      name: 'Jennifer Martinez',
      email: 'jennifer@cs.campus.one',
      password: 'password123',
      roles: ['staff'],
      avatar: 'https://i.pravatar.cc/150?u=30',
      title: 'Department Coordinator',
      dept: 'Computer Science',
      reportsTo: csDeptAdmin.id,
      isActive: true,
    },
    {
      name: 'Michael Chen',
      email: 'mchen@cs.campus.one',
      password: 'password123',
      roles: ['staff'],
      avatar: 'https://i.pravatar.cc/150?u=31',
      title: 'Lab Administrator',
      dept: 'Computer Science',
      reportsTo: csDeptAdmin.id,
      isActive: true,
    },
  ]).returning();

  const histStaff = await db.insert(schema.users).values([
    {
      name: 'Patricia Williams',
      email: 'patricia@hist.campus.one',
      password: 'password123',
      roles: ['staff'],
      avatar: 'https://i.pravatar.cc/150?u=32',
      title: 'Archives Manager',
      dept: 'History',
      reportsTo: histDeptAdmin.id,
      isActive: true,
    },
  ]).returning();

  const mathStaff = await db.insert(schema.users).values([
    {
      name: 'Robert Davis',
      email: 'robert.d@math.campus.one',
      password: 'password123',
      roles: ['staff'],
      avatar: 'https://i.pravatar.cc/150?u=33',
      title: 'Department Secretary',
      dept: 'Mathematics',
      reportsTo: mathDeptAdmin.id,
      isActive: true,
    },
    {
      name: 'Susan Thompson',
      email: 'susan@math.campus.one',
      password: 'password123',
      roles: ['staff'],
      avatar: 'https://i.pravatar.cc/150?u=34',
      title: 'Research Coordinator',
      dept: 'Mathematics',
      reportsTo: mathDeptAdmin.id,
      isActive: true,
    },
  ]).returning();

  console.log('Created Staff:', csStaff.length + histStaff.length + mathStaff.length, 'total');

  // Create CS Faculty (report to CS Dept Admin)
  const [csFaculty1] = await db.insert(schema.users).values({
    name: 'Prof. Alan Turing',
    email: 'alan@cs.campus.one',
    password: 'password123',
    roles: ['faculty'],
    avatar: 'https://i.pravatar.cc/150?u=6',
    title: 'Senior Professor',
    dept: 'Computer Science',
    reportsTo: csDeptAdmin.id,
    isActive: true,
  }).returning();

  const [csFaculty2] = await db.insert(schema.users).values({
    name: 'Dr. Grace Hopper',
    email: 'grace@cs.campus.one',
    password: 'password123',
    roles: ['faculty'],
    avatar: 'https://i.pravatar.cc/150?u=7',
    title: 'Associate Professor',
    dept: 'Computer Science',
    reportsTo: csDeptAdmin.id,
    isActive: true,
  }).returning();

  // Create History Faculty (report to History Dept Admin)
  const [histFaculty1] = await db.insert(schema.users).values({
    name: 'Dr. Robert Langdon',
    email: 'robert@hist.campus.one',
    password: 'password123',
    roles: ['faculty'],
    avatar: 'https://i.pravatar.cc/150?u=4',
    title: 'Professor of Symbology',
    dept: 'History',
    reportsTo: histDeptAdmin.id,
    isActive: true,
  }).returning();

  // Create Math Faculty (report to Math Dept Admin)
  const [mathFaculty1] = await db.insert(schema.users).values({
    name: 'Prof. John Nash',
    email: 'john@math.campus.one',
    password: 'password123',
    roles: ['faculty'],
    avatar: 'https://i.pravatar.cc/150?u=11',
    title: 'Professor of Mathematics',
    dept: 'Mathematics',
    reportsTo: mathDeptAdmin.id,
    isActive: true,
  }).returning();

  console.log('Created Faculty:', csFaculty1.name, csFaculty2.name, histFaculty1.name, mathFaculty1.name);

  // Create Students (report to their Faculty/advisors)
  const csStudents = await db.insert(schema.users).values([
    {
      name: 'Emily Blunt',
      email: 'emily@student.campus.one',
      password: 'password123',
      roles: ['student'],
      avatar: 'https://i.pravatar.cc/150?u=5',
      title: 'PhD Student',
      dept: 'Computer Science',
      reportsTo: csFaculty1.id,
      isActive: true,
    },
    {
      name: 'David Lightman',
      email: 'david@student.campus.one',
      password: 'password123',
      roles: ['student'],
      avatar: 'https://i.pravatar.cc/150?u=8',
      title: 'Undergrad Senior',
      dept: 'Computer Science',
      reportsTo: csFaculty1.id,
      isActive: true,
    },
    {
      name: 'Neo Anderson',
      email: 'neo@student.campus.one',
      password: 'password123',
      roles: ['student'],
      avatar: 'https://i.pravatar.cc/150?u=12',
      title: 'Graduate Student',
      dept: 'Computer Science',
      reportsTo: csFaculty2.id,
      isActive: true,
    },
    {
      name: 'Trinity Matrix',
      email: 'trinity@student.campus.one',
      password: 'password123',
      roles: ['student'],
      avatar: 'https://i.pravatar.cc/150?u=13',
      title: 'Undergrad Junior',
      dept: 'Computer Science',
      reportsTo: csFaculty2.id,
      isActive: true,
    },
  ]).returning();

  const histStudents = await db.insert(schema.users).values([
    {
      name: 'Sophie Neveu',
      email: 'sophie@student.campus.one',
      password: 'password123',
      roles: ['student'],
      avatar: 'https://i.pravatar.cc/150?u=14',
      title: 'PhD Candidate',
      dept: 'History',
      reportsTo: histFaculty1.id,
      isActive: true,
    },
    {
      name: 'Silas Monk',
      email: 'silas@student.campus.one',
      password: 'password123',
      roles: ['student'],
      avatar: 'https://i.pravatar.cc/150?u=15',
      title: 'Masters Student',
      dept: 'History',
      reportsTo: histFaculty1.id,
      isActive: true,
    },
  ]).returning();

  const mathStudents = await db.insert(schema.users).values([
    {
      name: 'Alicia Larde',
      email: 'alicia@student.campus.one',
      password: 'password123',
      roles: ['student'],
      avatar: 'https://i.pravatar.cc/150?u=16',
      title: 'PhD Student',
      dept: 'Mathematics',
      reportsTo: mathFaculty1.id,
      isActive: true,
    },
    {
      name: 'Charles Herman',
      email: 'charles@student.campus.one',
      password: 'password123',
      roles: ['student'],
      avatar: 'https://i.pravatar.cc/150?u=17',
      title: 'Graduate Student',
      dept: 'Mathematics',
      reportsTo: mathFaculty1.id,
      isActive: true,
    },
  ]).returning();

  console.log('Created Students:', csStudents.length + histStudents.length + mathStudents.length, 'total');

  // Create Courses
  const coursesData = await db.insert(schema.courses).values([
    {
      code: 'CS101',
      name: 'Introduction to Computer Science',
      facultyId: csFaculty1.id,
      departmentId: csDept.id,
      schedule: 'Mon/Wed 10:00 AM',
      room: '101',
      building: 'Tech Building',
      semester: 'Fall 2024',
      maxStudents: 50,
    },
    {
      code: 'CS201',
      name: 'Data Structures and Algorithms',
      facultyId: csFaculty2.id,
      departmentId: csDept.id,
      schedule: 'Tue/Thu 2:00 PM',
      room: '202',
      building: 'Tech Building',
      semester: 'Fall 2024',
      maxStudents: 40,
    },
    {
      code: 'HIST101',
      name: 'World History',
      facultyId: histFaculty1.id,
      departmentId: histDept.id,
      schedule: 'Mon/Wed/Fri 11:00 AM',
      room: '301',
      building: 'Liberal Arts',
      semester: 'Fall 2024',
      maxStudents: 60,
    },
    {
      code: 'MATH201',
      name: 'Linear Algebra',
      facultyId: mathFaculty1.id,
      departmentId: mathDept.id,
      schedule: 'Tue/Thu 9:00 AM',
      room: '105',
      building: 'Science Hall',
      semester: 'Fall 2024',
      maxStudents: 35,
    },
  ]).returning();

  console.log('Created Courses:', coursesData.length);

  // Enroll students in courses
  for (const student of csStudents) {
    await db.insert(schema.courseEnrollments).values([
      { courseId: coursesData[0].id, studentId: student.id },
      { courseId: coursesData[1].id, studentId: student.id },
    ]);
  }

  for (const student of histStudents) {
    await db.insert(schema.courseEnrollments).values([
      { courseId: coursesData[2].id, studentId: student.id },
    ]);
  }

  for (const student of mathStudents) {
    await db.insert(schema.courseEnrollments).values([
      { courseId: coursesData[3].id, studentId: student.id },
    ]);
  }

  console.log('Created Course Enrollments');

  // Create sample announcements
  const [announcement1] = await db.insert(schema.announcements).values({
    title: 'Welcome to Fall Semester 2024',
    content: 'Welcome back everyone! This semester brings exciting new courses and opportunities. Please check your schedules and reach out to your advisors if you have any questions.',
    severity: 'info',
    createdBy: superAdmin1.id,
    isActive: true,
  }).returning();

  await db.insert(schema.announcementTargets).values({
    announcementId: announcement1.id,
    targetType: 'all',
  });

  const [announcement2] = await db.insert(schema.announcements).values({
    title: 'Emergency Drill Scheduled',
    content: 'A campus-wide emergency drill will be conducted on Friday at 11:00 AM. All students and staff must participate and follow evacuation protocols.',
    severity: 'emergency',
    createdBy: superAdmin2.id,
    isActive: true,
  }).returning();

  await db.insert(schema.announcementTargets).values({
    announcementId: announcement2.id,
    targetType: 'all',
  });

  const [announcement3] = await db.insert(schema.announcements).values({
    title: 'CS Department Meeting',
    content: 'All Computer Science faculty and staff are required to attend the department meeting on Monday at 3 PM in Room 301.',
    severity: 'action_required',
    createdBy: csDeptAdmin.id,
    isActive: true,
  }).returning();

  await db.insert(schema.announcementTargets).values({
    announcementId: announcement3.id,
    targetType: 'department',
    targetDepartmentId: csDept.id,
  });

  console.log('Created Sample Announcements');

  console.log('\n=== SEED SUMMARY ===');
  console.log('Super Admins: 3');
  console.log('Dept Admins: 3');
  console.log('Staff: 5');
  console.log('Faculty: 4');
  console.log('Students: 8');
  console.log('Total Users: 23');
  console.log('====================\n');

  console.log('Seeding completed successfully!');
  await pool.end();
}

seed().catch(console.error);
