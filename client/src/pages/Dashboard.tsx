import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useStore, COURSES, RECENT_ATTENDANCE } from '@/lib/store';
import type { EmergencyAlert } from '@shared/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell 
} from 'recharts';
import { 
  Users, GraduationCap, CalendarCheck, AlertTriangle, MapPin, Clock, 
  TrendingUp, TrendingDown, Building2, BookOpen, Calendar, ChevronRight,
  FileText, Download, ChevronDown, X, User, History, CheckCircle2
} from 'lucide-react';
import { cn } from '@/lib/utils';

const currentYear = new Date().getFullYear();

const weeklyData = [
  { name: 'Mon', attendance: 92 },
  { name: 'Tue', attendance: 88 },
  { name: 'Wed', attendance: 95 },
  { name: 'Thu', attendance: 85 },
  { name: 'Fri', attendance: 78 },
];

const monthlyData = [
  { month: 'Jan', attendance: 91, students: 2750 },
  { month: 'Feb', attendance: 89, students: 2780 },
  { month: 'Mar', attendance: 93, students: 2800 },
  { month: 'Apr', attendance: 90, students: 2820 },
  { month: 'May', attendance: 88, students: 2830 },
  { month: 'Jun', attendance: 85, students: 2750 },
  { month: 'Jul', attendance: 0, students: 0 },
  { month: 'Aug', attendance: 87, students: 2850 },
  { month: 'Sep', attendance: 92, students: 2900 },
  { month: 'Oct', attendance: 94, students: 2920 },
  { month: 'Nov', attendance: 91, students: 2910 },
  { month: 'Dec', attendance: 89, students: 2850 },
];

const departmentData = [
  { name: 'Computer Science', students: 850, attendance: 94, color: '#6366f1' },
  { name: 'History', students: 420, attendance: 89, color: '#f59e0b' },
  { name: 'Mathematics', students: 380, attendance: 92, color: '#10b981' },
  { name: 'Physics', students: 320, attendance: 91, color: '#ef4444' },
  { name: 'Engineering', students: 480, attendance: 93, color: '#8b5cf6' },
  { name: 'Business', students: 400, attendance: 87, color: '#06b6d4' },
];

const yearlyReports = [
  { 
    year: currentYear, 
    totalStudents: 2850, 
    avgAttendance: 91.5, 
    totalCourses: 124,
    departments: 6,
    facultyCount: 45,
    graduationRate: 94.2,
    status: 'current'
  },
  { 
    year: currentYear - 1, 
    totalStudents: 2680, 
    avgAttendance: 89.2, 
    totalCourses: 118,
    departments: 6,
    facultyCount: 42,
    graduationRate: 92.8,
    status: 'completed'
  },
  { 
    year: currentYear - 2, 
    totalStudents: 2520, 
    avgAttendance: 87.5, 
    totalCourses: 112,
    departments: 5,
    facultyCount: 38,
    graduationRate: 91.5,
    status: 'completed'
  },
  { 
    year: currentYear - 3, 
    totalStudents: 2350, 
    avgAttendance: 86.1, 
    totalCourses: 105,
    departments: 5,
    facultyCount: 35,
    graduationRate: 89.7,
    status: 'completed'
  },
];


export default function Dashboard() {
  const { currentUser, currentRole } = useStore();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const isSuperAdmin = currentRole === 'super_admin';
  const isDeptAdmin = currentRole === 'dept_admin';
  const isFaculty = currentRole === 'faculty';
  const isStaff = currentRole === 'staff' || (currentUser?.roles?.includes('staff') && !currentUser?.roles?.includes('dept_admin') && !currentUser?.roles?.includes('faculty'));
  const isStudent = currentRole === 'student';

  // Fetch academic settings for displaying current year and semester
  const { data: settings = {} } = useQuery({
    queryKey: ['/api/settings'],
    queryFn: async () => {
      const res = await fetch('/api/settings');
      if (!res.ok) return {};
      return res.json();
    },
    staleTime: Infinity,
  });

  // Fetch dashboard stats for Super Admin
  const { data: dashboardStats } = useQuery({
    queryKey: ['/api/dashboard/stats'],
    queryFn: async () => {
      const res = await fetch('/api/dashboard/stats');
      if (!res.ok) return null;
      return res.json();
    },
    staleTime: 30000,
    enabled: isSuperAdmin,
  });

  // Fetch active emergency alerts
  const { data: activeAlerts = [] } = useQuery<EmergencyAlert[]>({
    queryKey: ['active-alerts'],
    queryFn: async () => {
      const res = await fetch('/api/alerts?active=true');
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 30000,
  });

  const academicYear = settings.academic_year || new Date().getFullYear().toString();
  const currentSemesterName = settings.current_semester || 'Fall';
  const currentSemester = `${currentSemesterName} ${academicYear}`;

  // Fetch courses for mapping course names
  const { data: courses = [] } = useQuery({
    queryKey: ['/api/courses'],
    queryFn: async () => {
      const res = await fetch('/api/courses');
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: Infinity,
    enabled: isStudent,
  });

  // Fetch student's attendance records
  const { data: studentAttendance = [] } = useQuery({
    queryKey: ['/api/attendance', 'student', currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return [];
      const res = await fetch(`/api/attendance?studentId=${currentUser.id}`);
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 30000,
    enabled: isStudent && !!currentUser?.id,
  });

  // State for selected course dialog
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  // Memoized course-grouped attendance statistics
  const courseAttendanceSummary = useMemo(() => {
    if (!studentAttendance.length || !courses.length) return [];
    
    const courseMap = new Map<string, {
      courseId: string;
      courseCode: string;
      courseName: string;
      facultyName: string;
      semester: string;
      building: string;
      room: string;
      schedule: string;
      totalClasses: number;
      presentCount: number;
      absentCount: number;
      attendanceRate: number;
      totalHours: number;
      attendedHours: number;
      records: any[];
    }>();

    studentAttendance.forEach((record: any) => {
      const course = courses.find((c: any) => c.id === record.courseId);
      if (!course) return;

      // Only count finalized records (present or absent), skip pending
      const isFinalized = record.status === 'present' || record.status === 'absent';
      
      // Get primary faculty name or first faculty member
      const primaryFaculty = course.faculty?.find((f: any) => f.isPrimary) || course.faculty?.[0];
      const facultyName = primaryFaculty?.name || '';

      const existing = courseMap.get(record.courseId) || {
        courseId: record.courseId,
        courseCode: course.code || 'Unknown',
        courseName: course.name || 'Unknown Course',
        facultyName,
        semester: course.semester || 'Fall 2024',
        building: course.building || '',
        room: course.room || '',
        schedule: course.schedule || '',
        totalClasses: 0,
        presentCount: 0,
        absentCount: 0,
        attendanceRate: 0,
        totalHours: 0,
        attendedHours: 0,
        records: [] as any[],
      };

      // Only count finalized attendance for stats
      if (isFinalized) {
        existing.totalClasses++;
        existing.totalHours += 1; // 1 hour per class (default)
        
        if (record.status === 'present') {
          existing.presentCount++;
          existing.attendedHours += 1;
        } else if (record.status === 'absent') {
          existing.absentCount++;
        }
      }

      // Include record in list for display (even pending)
      existing.records.push({
        ...record,
        courseCode: course.code,
        courseName: course.name,
        building: course.building,
        room: course.room,
      });

      courseMap.set(record.courseId, existing);
    });

    // Calculate attendance rates and sort records
    return Array.from(courseMap.values()).map(course => {
      course.attendanceRate = course.totalClasses > 0 
        ? Math.round((course.presentCount / course.totalClasses) * 100) 
        : 100;
      course.records.sort((a: any, b: any) => 
        new Date(b.markedAt).getTime() - new Date(a.markedAt).getTime()
      );
      return course;
    }).sort((a, b) => a.courseCode.localeCompare(b.courseCode));
  }, [studentAttendance, courses]);

  // Split courses into active (current semester) and past semesters
  const { activeCourses, pastCourses } = useMemo(() => {
    const active = courseAttendanceSummary.filter(c => c.semester === currentSemester);
    const past = courseAttendanceSummary.filter(c => c.semester !== currentSemester);
    return { activeCourses: active, pastCourses: past };
  }, [courseAttendanceSummary, currentSemester]);

  // Group past courses by semester
  const pastCoursesBySemester = useMemo(() => {
    const grouped = new Map<string, typeof pastCourses>();
    pastCourses.forEach(course => {
      const existing = grouped.get(course.semester) || [];
      existing.push(course);
      grouped.set(course.semester, existing);
    });
    // Sort semesters in reverse chronological order
    const sortedEntries = Array.from(grouped.entries()).sort((a, b) => {
      const semesterOrder = (s: string) => {
        const [season, year] = s.split(' ');
        const seasonValue = season === 'Fall' ? 3 : season === 'Summer' ? 2 : season === 'Spring' ? 1 : 0;
        return parseInt(year) * 10 + seasonValue;
      };
      return semesterOrder(b[0]) - semesterOrder(a[0]);
    });
    return sortedEntries;
  }, [pastCourses]);

  // State for expanded past semesters
  const [expandedSemesters, setExpandedSemesters] = useState<Set<string>>(new Set());

  // Get selected course data
  const selectedCourse = useMemo(() => {
    if (!selectedCourseId) return null;
    return courseAttendanceSummary.find(c => c.courseId === selectedCourseId) || null;
  }, [selectedCourseId, courseAttendanceSummary]);

  // Export function for course attendance
  const exportCourseAttendance = (course: typeof selectedCourse) => {
    if (!course) return;
    
    const csvRows = [
      ['Course Attendance Report'],
      [`Course: ${course.courseCode} - ${course.courseName}`],
      [`Faculty: ${course.facultyName || 'Not Assigned'}`],
      [`Generated: ${new Date().toLocaleDateString()}`],
      [''],
      ['Summary Statistics'],
      [`Total Classes,${course.totalClasses}`],
      [`Classes Attended,${course.presentCount}`],
      [`Classes Absent,${course.absentCount}`],
      [`Attendance Rate,${course.attendanceRate}%`],
      [`Total Hours,${course.totalHours}`],
      [`Attended Hours,${course.attendedHours}`],
      [''],
      ['Attendance Records'],
      ['Date', 'Time', 'Status', 'Location', 'Method'],
      ...course.records.map((r: any) => {
        const date = new Date(r.markedAt);
        const statusLabel = r.status === 'present' ? 'Present' : r.status === 'absent' ? 'Absent' : 'Pending';
        return [
          date.toLocaleDateString(),
          date.toLocaleTimeString(),
          statusLabel,
          r.building && r.room ? `${r.building} ${r.room}` : '-',
          r.method || 'manual'
        ];
      })
    ];

    const csvContent = csvRows.map(row => 
      Array.isArray(row) ? row.join(',') : row
    ).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${course.courseCode}_attendance_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Calculate current semester student attendance stats (only finalized records from active courses)
  const currentSemesterStats = useMemo(() => {
    const activeCourseTotals = activeCourses.reduce((acc, course) => {
      acc.total += course.totalClasses;
      acc.present += course.presentCount;
      acc.absent += course.absentCount;
      acc.hours += course.totalHours;
      acc.attendedHours += course.attendedHours;
      return acc;
    }, { total: 0, present: 0, absent: 0, hours: 0, attendedHours: 0 });
    return activeCourseTotals;
  }, [activeCourses]);

  const currentSemesterRate = currentSemesterStats.total > 0 
    ? Math.round((currentSemesterStats.present / currentSemesterStats.total) * 100) 
    : 100;

  // Calculate past semester stats grouped by semester
  const pastSemesterStats = useMemo(() => {
    const statsMap = new Map<string, { total: number; present: number; absent: number; rate: number }>();
    pastCoursesBySemester.forEach(([semester, semesterCourses]) => {
      const totals = semesterCourses.reduce((acc, course) => {
        acc.total += course.totalClasses;
        acc.present += course.presentCount;
        acc.absent += course.absentCount;
        return acc;
      }, { total: 0, present: 0, absent: 0 });
      const rate = totals.total > 0 ? Math.round((totals.present / totals.total) * 100) : 100;
      statsMap.set(semester, { ...totals, rate });
    });
    return statsMap;
  }, [pastCoursesBySemester]);

  const currentReport = yearlyReports.find(r => r.year === selectedYear) || yearlyReports[0];
  const previousReport = yearlyReports.find(r => r.year === selectedYear - 1);

  const getGrowth = (current: number, previous?: number) => {
    if (!previous) return null;
    const growth = ((current - previous) / previous * 100).toFixed(1);
    return parseFloat(growth);
  };

  // Format timestamp for display
  const formatAttendanceTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();
    
    const timeStr = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    
    if (isToday) return `Today, ${timeStr}`;
    if (isYesterday) return `Yesterday, ${timeStr}`;
    return `${dateStr}, ${timeStr}`;
  };

  if (isStudent) {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-foreground">My Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome back, {currentUser?.name}. You have 2 classes today.
            </p>
          </div>
          <Badge variant="outline" className="text-sm px-4 py-2 bg-primary/5 border-primary/20">
            <Calendar className="w-4 h-4 mr-2 text-primary" />
            {currentSemester}
          </Badge>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-l-4 border-l-green-500">
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Overall Attendance</CardTitle>
              <CalendarCheck className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{currentSemesterRate}%</div>
              <p className="text-xs text-muted-foreground">
                {currentSemesterRate >= 90 ? 'You are doing great!' : currentSemesterRate >= 75 ? 'Keep it up!' : 'Attendance needs improvement'}
              </p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-blue-500">
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Classes Present</CardTitle>
              <CalendarCheck className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{currentSemesterStats.present}</div>
              <p className="text-xs text-muted-foreground">Out of {currentSemesterStats.total} classes this semester</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-red-500">
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Classes Absent</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{currentSemesterStats.absent}</div>
              <p className="text-xs text-muted-foreground">This semester</p>
            </CardContent>
          </Card>
        </div>

        {/* Active Courses - Current Semester */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
                Active Courses
                <Badge variant="outline" className="ml-2 text-xs">{currentSemester}</Badge>
              </h2>
              <p className="text-sm text-muted-foreground">Current semester courses - Click to view details</p>
            </div>
          </div>

          {activeCourses.length === 0 ? (
            <Card className="p-8 text-center">
              <CalendarCheck className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-30" />
              <p className="text-muted-foreground">No active courses this semester</p>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {activeCourses.map((course) => (
                <Card 
                  key={course.courseId}
                  className="cursor-pointer hover:shadow-lg hover:border-primary/50 transition-all duration-200 overflow-hidden group"
                  onClick={() => setSelectedCourseId(course.courseId)}
                  data-testid={`course-tile-${course.courseId}`}
                >
                  <div className={cn(
                    "h-2 w-full",
                    course.attendanceRate >= 90 ? "bg-green-500" : 
                    course.attendanceRate >= 75 ? "bg-amber-500" : "bg-red-500"
                  )} />
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg font-bold group-hover:text-primary transition-colors">
                          {course.courseCode}
                        </CardTitle>
                        <CardDescription className="text-sm line-clamp-1">
                          {course.courseName}
                        </CardDescription>
                        {course.facultyName && (
                          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {course.facultyName}
                          </p>
                        )}
                      </div>
                      <div className={cn(
                        "text-2xl font-bold",
                        course.attendanceRate >= 90 ? "text-green-600" : 
                        course.attendanceRate >= 75 ? "text-amber-600" : "text-red-600"
                      )}>
                        {course.attendanceRate}%
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Progress 
                      value={course.attendanceRate} 
                      className={cn(
                        "h-2",
                        course.attendanceRate >= 90 ? "[&>div]:bg-green-500" : 
                        course.attendanceRate >= 75 ? "[&>div]:bg-amber-500" : "[&>div]:bg-red-500"
                      )}
                    />
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-2 bg-muted/50 rounded-lg">
                        <p className="text-lg font-bold text-green-600">{course.presentCount}</p>
                        <p className="text-xs text-muted-foreground">Present</p>
                      </div>
                      <div className="p-2 bg-muted/50 rounded-lg">
                        <p className="text-lg font-bold text-red-600">{course.absentCount}</p>
                        <p className="text-xs text-muted-foreground">Absent</p>
                      </div>
                      <div className="p-2 bg-muted/50 rounded-lg">
                        <p className="text-lg font-bold">{course.totalClasses}</p>
                        <p className="text-xs text-muted-foreground">Total</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {course.attendedHours}/{course.totalHours} hrs
                      </span>
                      <span className="flex items-center gap-1 text-primary group-hover:underline">
                        View Details
                        <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Past Semesters - Collapsible Sections */}
        {pastCoursesBySemester.length > 0 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <History className="w-5 h-5 text-muted-foreground" />
                Past Semesters
              </h2>
              <p className="text-sm text-muted-foreground">Historical attendance records</p>
            </div>

            <div className="space-y-3">
              {pastCoursesBySemester.map(([semester, semesterCourses]) => (
                <Collapsible
                  key={semester}
                  open={expandedSemesters.has(semester)}
                  onOpenChange={(open) => {
                    const newSet = new Set(expandedSemesters);
                    if (open) {
                      newSet.add(semester);
                    } else {
                      newSet.delete(semester);
                    }
                    setExpandedSemesters(newSet);
                  }}
                >
                  <Card className="overflow-hidden">
                    <CollapsibleTrigger asChild>
                      <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors py-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Badge variant="secondary" className="text-sm">
                              {semester}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {semesterCourses.length} course{semesterCourses.length !== 1 ? 's' : ''}
                            </span>
                            {pastSemesterStats.get(semester) && (
                              <div className="flex items-center gap-2 text-xs">
                                <span className="text-muted-foreground">•</span>
                                <span className={cn(
                                  "font-semibold",
                                  (pastSemesterStats.get(semester)?.rate || 0) >= 90 ? "text-green-600" :
                                  (pastSemesterStats.get(semester)?.rate || 0) >= 75 ? "text-amber-600" : "text-red-600"
                                )}>
                                  {pastSemesterStats.get(semester)?.rate}% attendance
                                </span>
                                <span className="text-muted-foreground">
                                  ({pastSemesterStats.get(semester)?.present}/{pastSemesterStats.get(semester)?.total} classes)
                                </span>
                              </div>
                            )}
                          </div>
                          <ChevronDown className={cn(
                            "w-5 h-5 text-muted-foreground transition-transform duration-200",
                            expandedSemesters.has(semester) && "rotate-180"
                          )} />
                        </div>
                      </CardHeader>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <CardContent className="pt-0 pb-4">
                        <div className="grid gap-3 md:grid-cols-2">
                          {semesterCourses.map((course) => (
                            <div
                              key={course.courseId}
                              className="p-3 border rounded-lg cursor-pointer hover:bg-muted/30 transition-colors"
                              onClick={() => setSelectedCourseId(course.courseId)}
                              data-testid={`past-course-tile-${course.courseId}`}
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-sm truncate">{course.courseCode}</p>
                                  <p className="text-xs text-muted-foreground truncate">{course.courseName}</p>
                                  {course.facultyName && (
                                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                      <User className="w-3 h-3" />
                                      {course.facultyName}
                                    </p>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 ml-2">
                                  <div className={cn(
                                    "text-lg font-bold",
                                    course.attendanceRate >= 90 ? "text-green-600" : 
                                    course.attendanceRate >= 75 ? "text-amber-600" : "text-red-600"
                                  )}>
                                    {course.attendanceRate}%
                                  </div>
                                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                                </div>
                              </div>
                              <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                                <span>{course.presentCount}/{course.totalClasses} present</span>
                                <span>{course.attendedHours} hrs</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Card>
                </Collapsible>
              ))}
            </div>
          </div>
        )}

        {/* Course Attendance Detail Dialog */}
        <Dialog open={!!selectedCourseId} onOpenChange={(open) => !open && setSelectedCourseId(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            {selectedCourse && (
              <>
                <DialogHeader className="pb-4 border-b">
                  <div className="flex items-start justify-between">
                    <div>
                      <DialogTitle className="text-xl font-bold">
                        {selectedCourse.courseCode} - {selectedCourse.courseName}
                      </DialogTitle>
                      <DialogDescription className="mt-1">
                        {selectedCourse.building && selectedCourse.room && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {selectedCourse.building} {selectedCourse.room}
                          </span>
                        )}
                      </DialogDescription>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => exportCourseAttendance(selectedCourse)}
                      data-testid="export-attendance-btn"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export CSV
                    </Button>
                  </div>
                </DialogHeader>

                {/* Stats Summary */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 py-4">
                  <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg text-center">
                    <p className="text-2xl font-bold text-green-600">{selectedCourse.attendanceRate}%</p>
                    <p className="text-xs text-green-700 dark:text-green-400">Attendance Rate</p>
                  </div>
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-center">
                    <p className="text-2xl font-bold text-blue-600">{selectedCourse.presentCount}</p>
                    <p className="text-xs text-blue-700 dark:text-blue-400">Classes Present</p>
                  </div>
                  <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg text-center">
                    <p className="text-2xl font-bold text-red-600">{selectedCourse.absentCount}</p>
                    <p className="text-xs text-red-700 dark:text-red-400">Classes Absent</p>
                  </div>
                  <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg text-center">
                    <p className="text-2xl font-bold text-purple-600">{selectedCourse.attendedHours}h</p>
                    <p className="text-xs text-purple-700 dark:text-purple-400">Hours Attended</p>
                  </div>
                </div>

                {/* Attendance Records List */}
                <div className="flex-1 overflow-hidden">
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <CalendarCheck className="w-4 h-4" />
                    Attendance Records
                  </h4>
                  <ScrollArea className="h-[300px] pr-4">
                    <div className="space-y-2">
                      {selectedCourse.records.map((record: any, i: number) => {
                        const getStatusColor = (status: string) => {
                          switch (status) {
                            case 'present': return 'bg-green-500';
                            case 'absent': return 'bg-red-500';
                            default: return 'bg-amber-500';
                          }
                        };
                        const getStatusBadgeClass = (status: string) => {
                          switch (status) {
                            case 'present': return 'bg-green-100 text-green-700 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-400';
                            case 'absent': return 'bg-red-100 text-red-700 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400';
                            default: return 'bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400';
                          }
                        };
                        const getStatusLabel = (status: string) => {
                          switch (status) {
                            case 'present': return 'Present';
                            case 'absent': return 'Absent';
                            default: return 'Pending';
                          }
                        };
                        return (
                          <div 
                            key={record.id || i} 
                            className="flex items-center justify-between p-3 border rounded-lg bg-card hover:bg-accent/5 transition-colors"
                            data-testid={`course-attendance-record-${record.id}`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={cn("w-2 h-10 rounded-full", getStatusColor(record.status))} />
                              <div>
                                <p className="font-medium text-foreground">
                                  {formatAttendanceTime(record.markedAt)}
                                </p>
                                <p className="text-xs text-muted-foreground flex items-center gap-2">
                                  <span className="capitalize">{record.method || 'manual'}</span>
                                  {record.building && record.room && (
                                    <>
                                      <span>•</span>
                                      <span>{record.building} {record.room}</span>
                                    </>
                                  )}
                                </p>
                              </div>
                            </div>
                            <Badge 
                              variant="outline"
                              className={getStatusBadgeClass(record.status)}
                            >
                              {getStatusLabel(record.status)}
                            </Badge>
                          </div>
                        );
                      })}
                    </div>
                  </ScrollArea>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Notifications Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Alerts & Notifications
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeAlerts.length > 0 ? activeAlerts.map(alert => (
              <div key={alert.id} className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                <div className="flex items-center gap-2 text-destructive font-bold mb-1">
                  <AlertTriangle className="w-4 h-4" />
                  {alert.type} Alert
                </div>
                <p className="text-sm text-destructive/80">{alert.subject}</p>
              </div>
            )) : (
              <p className="text-sm text-muted-foreground py-2">No active alerts</p>
            )}
            <div className="p-3 bg-muted rounded-md">
              <p className="text-sm font-medium">Assignment Due</p>
              <p className="text-xs text-muted-foreground">CS101 Project due tomorrow</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Staff Dashboard - shows personal attendance and department info
  if (isStaff) {
    const staffAttendanceData = [
      { month: 'Sep', present: 20, late: 2, absent: 0 },
      { month: 'Oct', present: 21, late: 1, absent: 1 },
      { month: 'Nov', present: 19, late: 2, absent: 1 },
      { month: 'Dec', present: 1, late: 0, absent: 0 },
    ];
    
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-foreground">My Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome back, {currentUser?.name}. Here's your overview.
            </p>
          </div>
          <Badge variant="outline" className="text-sm px-4 py-2">
            <Building2 className="w-4 h-4 mr-2" />
            {currentUser?.dept || 'Department'}
          </Badge>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card className="border-l-4 border-l-green-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
              <CalendarCheck className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">96%</div>
              <p className="text-xs text-muted-foreground">This month</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Days Present</CardTitle>
              <Users className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">61</div>
              <p className="text-xs text-muted-foreground">This semester</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-amber-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Late Arrivals</CardTitle>
              <Clock className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-600">5</div>
              <p className="text-xs text-muted-foreground">This semester</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-red-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Days Absent</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">2</div>
              <p className="text-xs text-muted-foreground">This semester</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Monthly Attendance Overview</CardTitle>
              <CardDescription>Your attendance record by month</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={staffAttendanceData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                  <Bar dataKey="present" fill="#22c55e" radius={[4, 4, 0, 0]} name="Present" />
                  <Bar dataKey="late" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Late" />
                  <Bar dataKey="absent" fill="#ef4444" radius={[4, 4, 0, 0]} name="Absent" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks and notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-800 flex items-center justify-center">
                    <CalendarCheck className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="font-medium text-green-800 dark:text-green-300">Today's Status</p>
                    <p className="text-sm text-green-600 dark:text-green-400">Checked in at 8:45 AM</p>
                  </div>
                </div>
              </div>
              
              <div className="p-4 bg-muted rounded-lg">
                <p className="font-medium mb-2">Upcoming</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Department Meeting</span>
                    <span className="text-muted-foreground">Tomorrow 10:00 AM</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Monthly Review</span>
                    <span className="text-muted-foreground">Dec 15</span>
                  </div>
                </div>
              </div>

              {activeAlerts.length > 0 && (
                <div className="p-4 bg-destructive/10 rounded-lg border border-destructive/20">
                  <div className="flex items-center gap-2 text-destructive font-medium mb-2">
                    <AlertTriangle className="w-4 h-4" />
                    Active Alerts
                  </div>
                  {activeAlerts.map(alert => (
                    <p key={alert.id} className="text-sm text-destructive/80">{alert.type} - {alert.subject}</p>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Dept Admin Dashboard - department overview and management
  if (isDeptAdmin) {
    const deptStats = {
      faculty: 8,
      staff: 4,
      students: 245,
      courses: 12,
      avgAttendance: 93.5,
    };

    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-foreground">Department Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome back, {currentUser?.name}. Here's your department overview.
            </p>
          </div>
          <div className="flex gap-2">
            <Badge variant="default" className="text-sm px-4 py-2">
              <Building2 className="w-4 h-4 mr-2" />
              {currentUser?.dept || 'Department'}
            </Badge>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Faculty</CardTitle>
              <BookOpen className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{deptStats.faculty}</div>
              <p className="text-xs text-muted-foreground">Teaching staff</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-teal-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Staff</CardTitle>
              <Users className="h-4 w-4 text-teal-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{deptStats.staff}</div>
              <p className="text-xs text-muted-foreground">Administrative</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-green-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Students</CardTitle>
              <GraduationCap className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{deptStats.students}</div>
              <p className="text-xs text-muted-foreground">Enrolled</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-purple-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Courses</CardTitle>
              <BookOpen className="h-4 w-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{deptStats.courses}</div>
              <p className="text-xs text-muted-foreground">Active courses</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-amber-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Attendance</CardTitle>
              <CalendarCheck className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{deptStats.avgAttendance}%</div>
              <p className="text-xs text-muted-foreground">Dept. average</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-7">
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>Weekly Attendance Trend</CardTitle>
              <CardDescription>Department-wide attendance this week</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}%`} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                  <Bar dataKey="attendance" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Today's Overview</CardTitle>
              <CardDescription>Staff and faculty attendance status</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-800 flex items-center justify-center">
                    <Users className="w-4 h-4 text-green-600" />
                  </div>
                  <span className="font-medium">Present</span>
                </div>
                <span className="text-2xl font-bold text-green-600">10</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-800 flex items-center justify-center">
                    <Clock className="w-4 h-4 text-amber-600" />
                  </div>
                  <span className="font-medium">Late</span>
                </div>
                <span className="text-2xl font-bold text-amber-600">1</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-800 flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                  </div>
                  <span className="font-medium">Absent</span>
                </div>
                <span className="text-2xl font-bold text-red-600">1</span>
              </div>

              {activeAlerts.length > 0 && (
                <div className="mt-4 p-3 bg-destructive/10 rounded-lg border border-destructive/20">
                  <div className="flex items-center gap-2 text-destructive font-medium mb-2">
                    <AlertTriangle className="w-4 h-4" />
                    Active Alerts
                  </div>
                  {activeAlerts.map(alert => (
                    <p key={alert.id} className="text-sm text-destructive/80">{alert.type} - {alert.subject}</p>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Faculty Dashboard - shows courses, students, schedule, and trends
  if (isFaculty) {
    const facultyCourses = [
      { id: 'c1', code: 'CS101', name: 'Introduction to Computer Science', students: 45, schedule: 'Mon/Wed 10:00 AM', room: 'Tech Building 101', avgAttendance: 94 },
      { id: 'c2', code: 'CS201', name: 'Data Structures & Algorithms', students: 38, schedule: 'Tue/Thu 2:00 PM', room: 'Tech Building 202', avgAttendance: 91 },
      { id: 'c3', code: 'CS301', name: 'Advanced Programming', students: 28, schedule: 'Fri 9:00 AM', room: 'Tech Building 105', avgAttendance: 88 },
    ];

    const totalStudents = facultyCourses.reduce((sum, c) => sum + c.students, 0);
    const avgCourseAttendance = Math.round(facultyCourses.reduce((sum, c) => sum + c.avgAttendance, 0) / facultyCourses.length);

    const weeklyTrend = [
      { day: 'Mon', attendance: 92 },
      { day: 'Tue', attendance: 88 },
      { day: 'Wed', attendance: 95 },
      { day: 'Thu', attendance: 90 },
      { day: 'Fri', attendance: 85 },
    ];

    const todaySchedule = [
      { time: '10:00 AM', course: 'CS101', room: 'Tech 101', status: 'completed' },
      { time: '2:00 PM', course: 'CS201', room: 'Tech 202', status: 'upcoming' },
      { time: '4:00 PM', course: 'Office Hours', room: 'Faculty Office', status: 'upcoming' },
    ];

    const facultyAttendanceData = [
      { month: 'Sep', present: 21, late: 1, absent: 0 },
      { month: 'Oct', present: 22, late: 0, absent: 1 },
      { month: 'Nov', present: 20, late: 1, absent: 1 },
      { month: 'Dec', present: 1, late: 0, absent: 0 },
    ];

    const [myAttendanceOpen, setMyAttendanceOpen] = useState(true);
    const [teachingOverviewOpen, setTeachingOverviewOpen] = useState(true);

    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-foreground">Faculty Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome back, {currentUser?.name}. Here's your overview.
            </p>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="text-sm px-4 py-2 bg-primary/5 border-primary/20">
              <Calendar className="w-4 h-4 mr-2 text-primary" />
              {currentSemester} {academicYear}
            </Badge>
            <Badge variant="outline" className="text-sm px-4 py-2">
              <Building2 className="w-4 h-4 mr-2" />
              {currentUser?.dept || 'Department'}
            </Badge>
          </div>
        </div>

        {/* Active Alerts Section - At Top */}
        {activeAlerts.length > 0 && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-destructive flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Active Alerts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                {activeAlerts.map((alert) => (
                  <div key={alert.id} className="flex items-center gap-3 p-3 bg-background rounded-lg border border-destructive/20">
                    <div className="w-2 h-8 bg-destructive rounded-full" />
                    <div>
                      <p className="font-medium text-destructive">{alert.type} Alert</p>
                      <p className="text-xs text-muted-foreground">{alert.subject}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* My Attendance Section - Collapsible */}
        <Collapsible open={myAttendanceOpen} onOpenChange={setMyAttendanceOpen}>
          <CollapsibleTrigger asChild>
            <button className="w-full flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer" data-testid="toggle-my-attendance">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-primary" />
                My Attendance
              </h2>
              <ChevronDown className={cn(
                "w-5 h-5 text-muted-foreground transition-transform duration-200",
                myAttendanceOpen ? "rotate-0" : "-rotate-90"
              )} />
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-4 pt-4">
            <div className="grid gap-4 md:grid-cols-3">
            <Card className="border-l-4 border-l-green-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
                <CalendarCheck className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">97%</div>
                <p className="text-xs text-muted-foreground">This semester</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-blue-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Days Present</CardTitle>
                <Users className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">64</div>
                <p className="text-xs text-muted-foreground">This semester</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-red-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Days Absent</CardTitle>
                <AlertTriangle className="h-4 w-4 text-red-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">2</div>
                <p className="text-xs text-muted-foreground">This semester</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>My Monthly Attendance</CardTitle>
                <CardDescription>Your attendance record by month</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={facultyAttendanceData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Bar dataKey="present" fill="#22c55e" radius={[4, 4, 0, 0]} name="Present" />
                    <Bar dataKey="absent" fill="#ef4444" radius={[4, 4, 0, 0]} name="Absent" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Today's Schedule
                </CardTitle>
                <CardDescription>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {todaySchedule.map((item, i) => (
                  <div 
                    key={i} 
                    className={cn(
                      "flex items-center justify-between p-3 rounded-lg border",
                      item.status === 'completed' ? 'bg-muted/50 border-muted' : 'bg-primary/5 border-primary/20'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-2 h-8 rounded-full",
                        item.status === 'completed' ? 'bg-green-500' : 'bg-primary'
                      )} />
                      <div>
                        <p className="font-medium text-sm">{item.course}</p>
                        <p className="text-xs text-muted-foreground">{item.room}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-sm">{item.time}</p>
                      <p className={cn(
                        "text-xs",
                        item.status === 'completed' ? 'text-green-600' : 'text-primary'
                      )}>
                        {item.status === 'completed' ? 'Done' : 'Upcoming'}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Teaching Overview Section - Collapsible */}
        <Collapsible open={teachingOverviewOpen} onOpenChange={setTeachingOverviewOpen}>
          <CollapsibleTrigger asChild>
            <button className="w-full flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer" data-testid="toggle-teaching-overview">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-primary" />
                Teaching Overview
              </h2>
              <ChevronDown className={cn(
                "w-5 h-5 text-muted-foreground transition-transform duration-200",
                teachingOverviewOpen ? "rotate-0" : "-rotate-90"
              )} />
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-4 pt-4">
            <div className="grid gap-4 md:grid-cols-4">
            <Card className="border-l-4 border-l-primary">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Courses</CardTitle>
                <BookOpen className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{facultyCourses.length}</div>
                <p className="text-xs text-muted-foreground">Fall 2024 Semester</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-green-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                <GraduationCap className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalStudents}</div>
                <p className="text-xs text-muted-foreground">Across all courses</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-blue-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg Course Attendance</CardTitle>
                <CalendarCheck className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{avgCourseAttendance}%</div>
                <p className="text-xs text-muted-foreground">Across your courses</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-amber-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Classes Today</CardTitle>
                <Clock className="h-4 w-4 text-amber-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">2</div>
                <p className="text-xs text-muted-foreground">Next: 2:00 PM</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Student Attendance Trend</CardTitle>
              <CardDescription>Average student attendance across your courses this week</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={weeklyTrend}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}%`} domain={[70, 100]} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                  <Line type="monotone" dataKey="attendance" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: 'hsl(var(--primary))' }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>My Courses - Fall 2024</CardTitle>
              <CardDescription>Active courses and their attendance statistics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                {facultyCourses.map((course) => (
                  <Card key={course.id} className="border hover:shadow-md transition-shadow">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary">{course.code}</Badge>
                        <span className={cn(
                          "text-sm font-bold",
                          course.avgAttendance >= 90 ? 'text-green-600' : course.avgAttendance >= 80 ? 'text-amber-600' : 'text-red-600'
                        )}>
                          {course.avgAttendance}%
                        </span>
                      </div>
                      <CardTitle className="text-base mt-2">{course.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="pb-4">
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <GraduationCap className="w-4 h-4" />
                          <span>{course.students} students enrolled</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Clock className="w-4 h-4" />
                          <span>{course.schedule}</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          <span>{course.room}</span>
                        </div>
                      </div>
                      <div className="mt-3">
                        <div className="flex justify-between text-xs mb-1">
                          <span>Attendance</span>
                          <span>{course.avgAttendance}%</span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div 
                            className={cn(
                              "h-full rounded-full",
                              course.avgAttendance >= 90 ? 'bg-green-500' : course.avgAttendance >= 80 ? 'bg-amber-500' : 'bg-red-500'
                            )}
                            style={{ width: `${course.avgAttendance}%` }}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
          </CollapsibleContent>
        </Collapsible>
      </div>
    );
  }

  if (isSuperAdmin) {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-foreground">Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome back, {currentUser?.name}. Here's your institutional overview.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="destructive" className="shadow-lg shadow-destructive/20">
              <AlertTriangle className="mr-2 h-4 w-4" />
              Broadcast Emergency
            </Button>
            <Button variant="outline">
              <Download className="mr-2 h-4 w-4" />
              Export Report
            </Button>
          </div>
        </div>

        {/* Current Semester Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Calendar className="w-6 h-6 text-primary" />
            <div>
              <h2 className="text-2xl font-bold">{dashboardStats?.currentSemester || currentSemester}</h2>
              <p className="text-sm text-muted-foreground">Current semester statistics</p>
            </div>
          </div>
          <Badge variant="default" className="text-sm px-3 py-1">
            Current Semester
          </Badge>
        </div>

        {/* Current Semester Stats */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="hover:shadow-md transition-shadow border-l-4 border-l-primary" data-testid="card-total-students">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Students</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{(dashboardStats?.totalStudents || 0).toLocaleString()}</div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                <span className="text-green-600">{dashboardStats?.activeStudents || 0} active</span>
                <span>•</span>
                <span className="text-amber-600">{dashboardStats?.graduatedStudents || 0} graduated/left</span>
              </div>
            </CardContent>
          </Card>
          <Card className="hover:shadow-md transition-shadow border-l-4 border-l-green-500" data-testid="card-avg-attendance">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg. Attendance</CardTitle>
              <CalendarCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboardStats?.avgAttendance || 0}%</div>
              <p className="text-xs text-muted-foreground">Current semester active courses</p>
            </CardContent>
          </Card>
          <Card className="hover:shadow-md transition-shadow border-l-4 border-l-amber-500" data-testid="card-active-courses">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Courses</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboardStats?.activeCourses || 0}</div>
              <p className="text-xs text-muted-foreground">{dashboardStats?.totalCourses || 0} total courses</p>
            </CardContent>
          </Card>
          <Card className="hover:shadow-md transition-shadow border-l-4 border-l-purple-500" data-testid="card-graduation-rate">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Graduation Rate</CardTitle>
              <GraduationCap className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboardStats?.graduationRate || 0}%</div>
              <p className="text-xs text-muted-foreground">{dashboardStats?.departmentCount || 0} departments</p>
            </CardContent>
          </Card>
        </div>

        {/* Faculty and Staff Stats */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="hover:shadow-md transition-shadow" data-testid="card-faculty-stats">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Faculty Members</CardTitle>
              <GraduationCap className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboardStats?.totalFaculty || 0}</div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                <span className="text-green-600">{dashboardStats?.activeFaculty || 0} active</span>
                <span>•</span>
                <span className="text-red-600">{dashboardStats?.inactiveFaculty || 0} resigned/inactive</span>
              </div>
            </CardContent>
          </Card>
          <Card className="hover:shadow-md transition-shadow" data-testid="card-staff-stats">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Staff Members</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{dashboardStats?.totalStaff || 0}</div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                <span className="text-green-600">{dashboardStats?.activeStaff || 0} active</span>
                <span>•</span>
                <span className="text-red-600">{dashboardStats?.inactiveStaff || 0} resigned/inactive</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Current Year Charts */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>{currentYear} Monthly Attendance Trends</CardTitle>
              <CardDescription>Average attendance rate by month</CardDescription>
            </CardHeader>
            <CardContent className="pl-2">
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="month" 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(value) => `${value}%`}
                    domain={[0, 100]}
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="attendance" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    dot={{ fill: 'hsl(var(--primary))' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Department Performance</CardTitle>
              <CardDescription>Students and attendance by department</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {departmentData.slice(0, 5).map((dept, i) => (
                  <div key={dept.name} className="flex items-center gap-4">
                    <div 
                      className="w-3 h-3 rounded-full shrink-0" 
                      style={{ backgroundColor: dept.color }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium truncate">{dept.name}</span>
                        <span className="text-sm text-muted-foreground">{dept.attendance}%</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full rounded-full transition-all duration-500"
                          style={{ 
                            width: `${dept.attendance}%`,
                            backgroundColor: dept.color 
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Alerts Section */}
        {activeAlerts.length > 0 && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-destructive flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Active Alerts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                {activeAlerts.map((alert) => (
                  <div key={alert.id} className="flex items-center gap-3 p-3 bg-background rounded-lg border border-destructive/20">
                    <div className="w-2 h-8 bg-destructive rounded-full" />
                    <div>
                      <p className="font-medium text-destructive">{alert.type} Alert</p>
                      <p className="text-xs text-muted-foreground">{alert.subject}</p>
                    </div>
                    <Badge variant="destructive" className="ml-2">{alert.status}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Past Years Reports */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-muted-foreground" />
            <h3 className="text-lg font-semibold">Past Year Reports</h3>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {yearlyReports.filter(r => r.year !== currentYear).map((report) => (
              <Card 
                key={report.year} 
                className={cn(
                  "cursor-pointer hover:shadow-md transition-all",
                  selectedYear === report.year && "ring-2 ring-primary"
                )}
                onClick={() => setSelectedYear(report.year)}
                data-testid={`year-report-${report.year}`}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{report.year}</CardTitle>
                    <Badge variant="secondary">Completed</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Students</p>
                      <p className="font-bold">{report.totalStudents.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Attendance</p>
                      <p className="font-bold">{report.avgAttendance}%</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Courses</p>
                      <p className="font-bold">{report.totalCourses}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Grad Rate</p>
                      <p className="font-bold">{report.graduationRate}%</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" className="w-full mt-3 gap-2">
                    View Full Report <ChevronRight className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Faculty / Dept Admin Dashboard
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {currentUser?.name}. Here's what's happening today.
          </p>
        </div>
        <div className="flex gap-2">
          <Button>View Reports</Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-primary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">2,850</div>
            <p className="text-xs text-muted-foreground">+180 from last semester</p>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-chart-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Attendance</CardTitle>
            <CalendarCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">92%</div>
            <p className="text-xs text-muted-foreground">+2.5% from last week</p>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-chart-4">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Courses</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">124</div>
            <p className="text-xs text-muted-foreground">12 classes active now</p>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-chart-5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{activeAlerts.length}</div>
            <p className="text-xs text-muted-foreground">Active emergency alerts</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        {/* Main Chart */}
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Attendance Trends</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="name" 
                  stroke="hsl(var(--muted-foreground))" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                  tickFormatter={(value) => `${value}%`} 
                />
                <Tooltip 
                  cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Bar 
                  dataKey="attendance" 
                  fill="hsl(var(--primary))" 
                  radius={[4, 4, 0, 0]} 
                  barSize={40}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Recent Activity / Schedule */}
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>{isFaculty ? "Today's Schedule" : "Recent Activity"}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {COURSES.map((course, i) => (
                <div key={course.id} className="flex items-center">
                  <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                    {course.code.substring(0, 2)}
                  </div>
                  <div className="ml-4 space-y-1">
                    <p className="text-sm font-medium leading-none">{course.name}</p>
                    <p className="text-xs text-muted-foreground">{course.schedule} • {course.room}</p>
                  </div>
                  <div className="ml-auto font-medium text-sm">
                    {i === 0 ? <span className="text-green-600">Live</span> : <span className="text-muted-foreground">Upcoming</span>}
                  </div>
                </div>
              ))}
              
              {activeAlerts.length > 0 && (
                <div className="border-t pt-4 mt-4">
                  <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-3">Alerts</h4>
                  {activeAlerts.map((alert) => (
                    <div key={alert.id} className="flex items-center p-3 bg-destructive/10 rounded-md border border-destructive/20">
                      <AlertTriangle className="h-4 w-4 text-destructive mr-2" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-destructive">{alert.type} Alert</p>
                        <p className="text-xs text-destructive/80">{alert.subject}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
