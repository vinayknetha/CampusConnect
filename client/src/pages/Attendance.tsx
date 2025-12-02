import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  MapPin, QrCode, ListChecks, MonitorPlay, Smartphone, 
  CheckCircle2, XCircle, UserCheck, UserX, RefreshCw, Camera,
  Users, Calendar, Clock, Building2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface User {
  id: string;
  name: string;
  email: string;
  roles: string[];
  dept?: string | null;
  avatar?: string | null;
  title?: string | null;
}

interface Department {
  id: string;
  name: string;
  code: string;
}

interface Course {
  id: string;
  code: string;
  name: string;
  departmentId?: string;
  schedule?: string;
  room?: string;
  building?: string;
  faculty?: { facultyId: string; name: string; isPrimary: boolean }[];
}

interface AttendanceRecord {
  id: string;
  courseId: string;
  studentId: string;
  status: string;
  markedAt: string;
  method?: string;
  geoVerified?: boolean;
}

interface AttendeeRecord {
  id: string;
  name: string;
  email: string;
  title?: string | null;
  avatar?: string | null;
  status: 'present' | 'absent' | 'late' | 'pending';
  checkInTime?: string;
}

export default function Attendance() {
  const { currentUser, currentRole } = useStore();
  const queryClient = useQueryClient();
  const [selectedCourse, setSelectedCourse] = useState('');
  const [activeTab, setActiveTab] = useState('list');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  
  const isDeptAdmin = currentRole === 'dept_admin';
  const isFaculty = currentRole === 'faculty';
  const isStaff = currentRole === 'staff' || (currentUser?.roles?.includes('staff') && !currentUser?.roles?.includes('dept_admin') && !currentUser?.roles?.includes('faculty'));

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await fetch('/api/departments');
      if (!res.ok) throw new Error('Failed to fetch departments');
      return res.json();
    },
  });

  const { data: courses = [] } = useQuery<Course[]>({
    queryKey: ['courses'],
    queryFn: async () => {
      const res = await fetch('/api/courses');
      if (!res.ok) throw new Error('Failed to fetch courses');
      return res.json();
    },
  });

  const facultyCourses = useMemo(() => {
    if (!currentUser?.id) return [];
    return courses.filter(c => 
      c.faculty?.some(f => f.facultyId === currentUser.id)
    );
  }, [courses, currentUser?.id]);

  useEffect(() => {
    if (facultyCourses.length > 0 && !selectedCourse) {
      setSelectedCourse(facultyCourses[0].id);
    }
  }, [facultyCourses, selectedCourse]);

  const { data: enrolledStudents = [], isLoading: loadingStudents } = useQuery<User[]>({
    queryKey: ['course-enrollments', selectedCourse],
    queryFn: async () => {
      if (!selectedCourse) return [];
      const res = await fetch(`/api/courses/${selectedCourse}/enrollments`);
      if (!res.ok) throw new Error('Failed to fetch enrollments');
      return res.json();
    },
    enabled: !!selectedCourse && (isFaculty || isDeptAdmin),
  });

  const { data: courseAttendance = [] } = useQuery<AttendanceRecord[]>({
    queryKey: ['course-attendance', selectedCourse, selectedDate],
    queryFn: async () => {
      if (!selectedCourse) return [];
      const res = await fetch(`/api/attendance?courseId=${selectedCourse}&date=${selectedDate}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!selectedCourse && (isFaculty || isDeptAdmin),
  });

  const userDepartment = useMemo(() => {
    if (!currentUser?.dept) return null;
    return departments.find(d => d.code === currentUser.dept || d.name === currentUser.dept);
  }, [currentUser?.dept, departments]);

  const { data: allUsers = [] } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await fetch('/api/users');
      if (!res.ok) throw new Error('Failed to fetch users');
      return res.json();
    },
  });

  const departmentStaff = useMemo(() => {
    if (!userDepartment) return [];
    return allUsers.filter(u => 
      (u.dept === userDepartment.code || u.dept === userDepartment.name) &&
      (u.roles.includes('faculty') || u.roles.includes('staff'))
    );
  }, [allUsers, userDepartment]);

  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, 'present' | 'absent' | 'late' | 'pending'>>({});

  useEffect(() => {
    if (courseAttendance.length > 0) {
      const records: Record<string, 'present' | 'absent' | 'late' | 'pending'> = {};
      courseAttendance.forEach(record => {
        records[record.studentId] = record.status as 'present' | 'absent' | 'late' | 'pending';
      });
      setAttendanceRecords(records);
    }
  }, [courseAttendance]);

  const markAttendanceMutation = useMutation({
    mutationFn: async ({ studentId, status }: { studentId: string; status: string }) => {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-user-id': currentUser?.id || '',
        },
        body: JSON.stringify({
          courseId: selectedCourse,
          studentId,
          status,
          method: 'manual',
        }),
      });
      if (!res.ok) throw new Error('Failed to mark attendance');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-attendance', selectedCourse, selectedDate] });
    },
  });

  const attendees: AttendeeRecord[] = useMemo(() => {
    if (isDeptAdmin && !isFaculty) {
      return departmentStaff.map(user => ({
        id: user.id,
        name: user.name,
        email: user.email,
        title: user.title,
        avatar: user.avatar,
        status: attendanceRecords[user.id] || 'pending',
      }));
    }
    if (isFaculty || (isDeptAdmin && currentUser?.roles?.includes('faculty'))) {
      return enrolledStudents.map(student => ({
        id: student.id,
        name: student.name,
        email: student.email,
        title: student.title,
        avatar: student.avatar,
        status: attendanceRecords[student.id] || 'pending',
      }));
    }
    return [];
  }, [isDeptAdmin, isFaculty, departmentStaff, enrolledStudents, attendanceRecords, currentUser?.roles]);

  const [swipeIndex, setSwipeIndex] = useState(0);
  const pendingAttendees = useMemo(() => 
    attendees.filter(a => a.status === 'pending'),
    [attendees]
  );

  const handleMarkAttendance = (userId: string, status: 'present' | 'absent' | 'late') => {
    setAttendanceRecords(prev => ({ ...prev, [userId]: status }));
    markAttendanceMutation.mutate({ studentId: userId, status });
  };

  const handleSwipe = (direction: 'left' | 'right') => {
    if (swipeIndex >= pendingAttendees.length) return;
    const userId = pendingAttendees[swipeIndex].id;
    handleMarkAttendance(userId, direction === 'right' ? 'present' : 'absent');
    setSwipeIndex(prev => prev + 1);
  };

  const stats = useMemo(() => {
    const present = attendees.filter(a => a.status === 'present').length;
    const absent = attendees.filter(a => a.status === 'absent').length;
    const late = attendees.filter(a => a.status === 'late').length;
    const pending = attendees.filter(a => a.status === 'pending').length;
    return { present, absent, late, pending, total: attendees.length };
  }, [attendees]);

  const course = courses.find(c => c.id === selectedCourse);

  if (isDeptAdmin && !currentUser?.roles?.includes('faculty')) {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-foreground">Staff Attendance</h1>
            <p className="text-muted-foreground">
              Track attendance for faculty and staff in {userDepartment?.name || 'your department'}
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-2 border rounded-md text-sm"
                data-testid="input-date"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="bg-card">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-foreground">{stats.total}</div>
              <div className="text-sm text-muted-foreground">Total Staff</div>
            </CardContent>
          </Card>
          <Card className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-900/50">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-green-700 dark:text-green-400">{stats.present}</div>
              <div className="text-sm text-green-600 dark:text-green-500">Present</div>
            </CardContent>
          </Card>
          <Card className="bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-900/50">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-red-700 dark:text-red-400">{stats.absent}</div>
              <div className="text-sm text-red-600 dark:text-red-500">Absent</div>
            </CardContent>
          </Card>
          <Card className="bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-900/50">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-amber-700 dark:text-amber-400">{stats.late}</div>
              <div className="text-sm text-amber-600 dark:text-amber-500">Late</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-gray-700 dark:text-gray-300">{stats.pending}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Pending</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="list" value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="list" className="gap-2" data-testid="tab-list">
              <ListChecks className="w-4 h-4" /> Attendance List
            </TabsTrigger>
            <TabsTrigger value="swipe" className="gap-2" data-testid="tab-swipe">
              <Smartphone className="w-4 h-4" /> Quick Swipe
            </TabsTrigger>
            <TabsTrigger value="summary" className="gap-2" data-testid="tab-summary">
              <Users className="w-4 h-4" /> Summary
            </TabsTrigger>
          </TabsList>

          <TabsContent value="list" className="animate-in zoom-in-95 duration-300">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Faculty & Staff Attendance</CardTitle>
                  <CardDescription>Mark attendance for {new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</CardDescription>
                </div>
                <Button variant="outline" size="sm" className="gap-2" data-testid="button-mark-all-present">
                  <CheckCircle2 className="w-4 h-4" /> Mark All Present
                </Button>
              </CardHeader>
              <CardContent>
                {attendees.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Users className="w-12 h-12 mx-auto mb-4 opacity-40" />
                    <p>No faculty or staff found in your department</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Title</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {attendees.map((person) => (
                        <TableRow key={person.id} data-testid={`row-staff-${person.id}`}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-3">
                              {person.avatar ? (
                                <img src={person.avatar} className="w-9 h-9 rounded-full" alt={person.name} />
                              ) : (
                                <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                                  <span className="text-sm font-medium text-primary">
                                    {person.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                                  </span>
                                </div>
                              )}
                              <div>
                                <p className="font-medium">{person.name}</p>
                                <p className="text-xs text-muted-foreground">{person.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">
                              {person.title || 'Staff'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className={cn(
                              "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium capitalize",
                              person.status === 'present' && "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
                              person.status === 'absent' && "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
                              person.status === 'late' && "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
                              person.status === 'pending' && "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400",
                            )}>
                              {person.status}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button 
                                size="sm" 
                                variant={person.status === 'present' ? 'default' : 'ghost'}
                                className={cn(
                                  "h-8 w-8 p-0",
                                  person.status === 'present' 
                                    ? "bg-green-600 hover:bg-green-700 text-white" 
                                    : "hover:bg-green-100 hover:text-green-600"
                                )}
                                onClick={() => handleMarkAttendance(person.id, 'present')}
                                data-testid={`button-present-${person.id}`}
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </Button>
                              <Button 
                                size="sm" 
                                variant={person.status === 'late' ? 'default' : 'ghost'}
                                className={cn(
                                  "h-8 w-8 p-0",
                                  person.status === 'late' 
                                    ? "bg-amber-600 hover:bg-amber-700 text-white" 
                                    : "hover:bg-amber-100 hover:text-amber-600"
                                )}
                                onClick={() => handleMarkAttendance(person.id, 'late')}
                                data-testid={`button-late-${person.id}`}
                              >
                                <Clock className="w-4 h-4" />
                              </Button>
                              <Button 
                                size="sm" 
                                variant={person.status === 'absent' ? 'default' : 'ghost'}
                                className={cn(
                                  "h-8 w-8 p-0",
                                  person.status === 'absent' 
                                    ? "bg-red-600 hover:bg-red-700 text-white" 
                                    : "hover:bg-red-100 hover:text-red-600"
                                )}
                                onClick={() => handleMarkAttendance(person.id, 'absent')}
                                data-testid={`button-absent-${person.id}`}
                              >
                                <XCircle className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="swipe" className="animate-in zoom-in-95 duration-300">
            <div className="flex flex-col items-center max-w-md mx-auto pt-8">
              <h2 className="text-2xl font-heading font-bold mb-6 text-center">Quick Attendance Review</h2>
              
              <div className="relative w-full h-[400px] flex justify-center">
                <AnimatePresence>
                  {pendingAttendees[swipeIndex] ? (
                    <motion.div
                      key={pendingAttendees[swipeIndex].id}
                      initial={{ scale: 0.9, opacity: 0, y: 20 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 1.1, opacity: 0 }}
                      className="absolute w-full max-w-sm bg-card border shadow-xl rounded-2xl overflow-hidden"
                    >
                      <div className="h-64 bg-muted relative flex items-center justify-center">
                        {pendingAttendees[swipeIndex].avatar ? (
                          <img 
                            src={pendingAttendees[swipeIndex].avatar!} 
                            alt="" 
                            className="w-full h-full object-cover" 
                          />
                        ) : (
                          <div className="w-32 h-32 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="text-4xl font-bold text-primary">
                              {pendingAttendees[swipeIndex].name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                            </span>
                          </div>
                        )}
                        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-6 pt-12">
                          <h3 className="text-2xl font-bold text-white">{pendingAttendees[swipeIndex].name}</h3>
                          <p className="text-white/80">{pendingAttendees[swipeIndex].title || 'Staff Member'}</p>
                        </div>
                      </div>
                      <div className="p-6 flex justify-between items-center">
                        <Button 
                          size="lg" 
                          variant="outline" 
                          className="h-14 w-14 rounded-full border-2 border-red-200 hover:bg-red-50 hover:border-red-500 hover:text-red-600 transition-colors"
                          onClick={() => handleSwipe('left')}
                          data-testid="button-swipe-absent"
                        >
                          <XCircle className="w-8 h-8" />
                        </Button>
                        <span className="text-sm text-muted-foreground font-medium uppercase tracking-widest">
                          Absent / Present
                        </span>
                        <Button 
                          size="lg" 
                          variant="outline" 
                          className="h-14 w-14 rounded-full border-2 border-green-200 hover:bg-green-50 hover:border-green-500 hover:text-green-600 transition-colors"
                          onClick={() => handleSwipe('right')}
                          data-testid="button-swipe-present"
                        >
                          <CheckCircle2 className="w-8 h-8" />
                        </Button>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
                      <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                        <CheckCircle2 className="w-8 h-8" />
                      </div>
                      <h3 className="text-xl font-bold">All Caught Up!</h3>
                      <p className="text-muted-foreground">You have reviewed all pending staff members.</p>
                      <Button 
                        onClick={() => {
                          setAttendanceRecords({});
                          setSwipeIndex(0);
                        }} 
                        variant="outline"
                        data-testid="button-review-again"
                      >
                        Start Over
                      </Button>
                    </div>
                  )}
                </AnimatePresence>
              </div>
              
              <p className="text-sm text-muted-foreground mt-4">
                {pendingAttendees.length - swipeIndex} remaining
              </p>
            </div>
          </TabsContent>

          <TabsContent value="summary" className="animate-in zoom-in-95 duration-300">
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                    Present Today
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {attendees.filter(a => a.status === 'present').length === 0 ? (
                    <p className="text-muted-foreground text-sm">No one marked present yet</p>
                  ) : (
                    <div className="space-y-3">
                      {attendees.filter(a => a.status === 'present').map(person => (
                        <div key={person.id} className="flex items-center gap-3 p-2 rounded-lg bg-green-50 dark:bg-green-900/20">
                          {person.avatar ? (
                            <img src={person.avatar} className="w-8 h-8 rounded-full" alt={person.name} />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-green-200 flex items-center justify-center text-green-800 text-xs font-medium">
                              {person.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-medium">{person.name}</p>
                            <p className="text-xs text-muted-foreground">{person.title}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <XCircle className="w-5 h-5 text-red-600" />
                    Absent Today
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {attendees.filter(a => a.status === 'absent').length === 0 ? (
                    <p className="text-muted-foreground text-sm">No absences recorded</p>
                  ) : (
                    <div className="space-y-3">
                      {attendees.filter(a => a.status === 'absent').map(person => (
                        <div key={person.id} className="flex items-center gap-3 p-2 rounded-lg bg-red-50 dark:bg-red-900/20">
                          {person.avatar ? (
                            <img src={person.avatar} className="w-8 h-8 rounded-full" alt={person.name} />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-red-200 flex items-center justify-center text-red-800 text-xs font-medium">
                              {person.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-medium">{person.name}</p>
                            <p className="text-xs text-muted-foreground">{person.title}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    );
  }

  // Staff view - shows their own attendance history
  if (isStaff) {
    // Generate mock attendance data for the current month
    const generateAttendanceHistory = () => {
      const today = new Date();
      const year = today.getFullYear();
      const month = today.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const records = [];
      
      for (let day = 1; day <= Math.min(daysInMonth, today.getDate()); day++) {
        const date = new Date(year, month, day);
        const dayOfWeek = date.getDay();
        
        // Skip weekends
        if (dayOfWeek === 0 || dayOfWeek === 6) continue;
        
        // Generate random status (mostly present)
        const rand = Math.random();
        let status: 'present' | 'absent' | 'late' = 'present';
        let checkInTime = '09:00 AM';
        
        if (rand > 0.9) {
          status = 'absent';
          checkInTime = '-';
        } else if (rand > 0.75) {
          status = 'late';
          const lateMinutes = Math.floor(Math.random() * 45) + 15;
          const hours = 9 + Math.floor(lateMinutes / 60);
          const mins = lateMinutes % 60;
          checkInTime = `${hours > 12 ? hours - 12 : hours}:${mins.toString().padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`;
        } else {
          const earlyMinutes = Math.floor(Math.random() * 30);
          const hours = 8 + Math.floor((30 + earlyMinutes) / 60);
          const mins = (30 + earlyMinutes) % 60;
          checkInTime = `${hours}:${mins.toString().padStart(2, '0')} AM`;
        }
        
        records.push({
          date: date.toISOString().split('T')[0],
          dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
          status,
          checkInTime,
        });
      }
      
      return records.reverse(); // Most recent first
    };
    
    const attendanceHistory = generateAttendanceHistory();
    const presentDays = attendanceHistory.filter(r => r.status === 'present').length;
    const lateDays = attendanceHistory.filter(r => r.status === 'late').length;
    const absentDays = attendanceHistory.filter(r => r.status === 'absent').length;
    const totalDays = attendanceHistory.length;
    const attendanceRate = totalDays > 0 ? Math.round(((presentDays + lateDays) / totalDays) * 100) : 0;
    
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-foreground">My Attendance</h1>
            <p className="text-muted-foreground">
              View your attendance history for {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </p>
          </div>
          <Badge variant="outline" className="text-lg px-4 py-2">
            <Building2 className="w-4 h-4 mr-2" />
            {currentUser?.dept || 'Department'}
          </Badge>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="bg-card">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-foreground">{totalDays}</div>
              <div className="text-sm text-muted-foreground">Working Days</div>
            </CardContent>
          </Card>
          <Card className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-900/50">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-green-700 dark:text-green-400">{presentDays}</div>
              <div className="text-sm text-green-600 dark:text-green-500">Present</div>
            </CardContent>
          </Card>
          <Card className="bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-900/50">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-amber-700 dark:text-amber-400">{lateDays}</div>
              <div className="text-sm text-amber-600 dark:text-amber-500">Late</div>
            </CardContent>
          </Card>
          <Card className="bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-900/50">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-red-700 dark:text-red-400">{absentDays}</div>
              <div className="text-sm text-red-600 dark:text-red-500">Absent</div>
            </CardContent>
          </Card>
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-primary">{attendanceRate}%</div>
              <div className="text-sm text-primary/80">Attendance Rate</div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Attendance History
            </CardTitle>
            <CardDescription>
              Your daily attendance records
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Day</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Check-in Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attendanceHistory.map((record) => (
                  <TableRow key={record.date} data-testid={`attendance-row-${record.date}`}>
                    <TableCell className="font-medium">
                      {new Date(record.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </TableCell>
                    <TableCell>{record.dayName}</TableCell>
                    <TableCell>
                      <Badge 
                        variant={record.status === 'present' ? 'default' : record.status === 'late' ? 'secondary' : 'destructive'}
                        className={cn(
                          record.status === 'present' && 'bg-green-100 text-green-700 hover:bg-green-100',
                          record.status === 'late' && 'bg-amber-100 text-amber-700 hover:bg-amber-100',
                          record.status === 'absent' && 'bg-red-100 text-red-700 hover:bg-red-100'
                        )}
                      >
                        {record.status === 'present' && <CheckCircle2 className="w-3 h-3 mr-1" />}
                        {record.status === 'late' && <Clock className="w-3 h-3 mr-1" />}
                        {record.status === 'absent' && <XCircle className="w-3 h-3 mr-1" />}
                        {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {record.checkInTime}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground">Smart Attendance</h1>
          <p className="text-muted-foreground">
            Capture attendance using multiple advanced techniques.
          </p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <Select value={selectedCourse} onValueChange={setSelectedCourse}>
            <SelectTrigger className="w-[250px]" data-testid="select-course">
              <SelectValue placeholder="Select Course" />
            </SelectTrigger>
            <SelectContent>
              {facultyCourses.map(c => (
                <SelectItem key={c.id} value={c.id}>{c.code} - {c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 border rounded-md text-sm"
              data-testid="input-date-faculty"
            />
          </div>
        </div>
      </div>

      <Tabs defaultValue="qr" value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5 mb-8">
          <TabsTrigger value="qr" className="gap-2"><QrCode className="w-4 h-4" /> QR Code</TabsTrigger>
          <TabsTrigger value="geo" className="gap-2"><MapPin className="w-4 h-4" /> Geofence</TabsTrigger>
          <TabsTrigger value="list" className="gap-2"><ListChecks className="w-4 h-4" /> Live List</TabsTrigger>
          <TabsTrigger value="kiosk" className="gap-2"><MonitorPlay className="w-4 h-4" /> Kiosk Mode</TabsTrigger>
          <TabsTrigger value="swipe" className="gap-2"><Smartphone className="w-4 h-4" /> Swipe</TabsTrigger>
        </TabsList>

        <TabsContent value="qr" className="space-y-4 animate-in zoom-in-95 duration-300">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <Card className="border-2 border-primary/20 shadow-xl shadow-primary/5">
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-primary">Scan to Check In</CardTitle>
                <CardDescription>Dynamic QR Code refreshes every 30s</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center pb-8">
                <div className="bg-white p-4 rounded-xl shadow-inner border mb-4">
                  <QrCode className="w-64 h-64 text-foreground" strokeWidth={1.5} />
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <RefreshCw className="w-3 h-3 animate-spin" /> 
                  Refreshing in 12s...
                </div>
              </CardContent>
            </Card>
            <div className="space-y-6">
              <h3 className="text-2xl font-bold font-heading">How it works</h3>
              <ol className="space-y-4 list-decimal list-inside text-muted-foreground">
                <li className="pl-2">Project this screen on the classroom projector.</li>
                <li className="pl-2">Students open the Campus One app.</li>
                <li className="pl-2">They scan the code to mark themselves present instantly.</li>
                <li className="pl-2">Code changes frequently to prevent sharing.</li>
              </ol>
              <Button className="w-full h-12 text-lg" size="lg" data-testid="button-fullscreen">
                Enlarge to Full Screen
              </Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="geo" className="animate-in zoom-in-95 duration-300">
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="md:col-span-2 bg-muted/30 border-dashed border-2 relative overflow-hidden group">
              <div className="absolute inset-0 bg-[url('https://api.mapbox.com/styles/v1/mapbox/streets-v11/static/-122.4241,37.78,14.25,0,0/600x600?access_token=pk.eyJ1IjoicmVwbGl0IiwiYSI6ImNsZ2w1Ym42YTA0NjUzZm90cHo3b3l1bCJ9.m2hV-tS_B_9W8F_p9j_k_Q')] bg-cover opacity-20 group-hover:opacity-30 transition-opacity" />
              <CardContent className="flex flex-col items-center justify-center h-[400px] relative z-10">
                <div className="w-32 h-32 rounded-full bg-blue-500/20 border-4 border-blue-500 animate-pulse flex items-center justify-center">
                  <MapPin className="w-12 h-12 text-blue-600" />
                </div>
                <h3 className="mt-6 text-xl font-bold text-foreground">Geofence Active</h3>
                <p className="text-muted-foreground">Radius: 50 meters around {course?.room}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Live Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="text-center p-4 bg-green-100 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-900/50">
                  <div className="text-3xl font-bold text-green-700 dark:text-green-400">42</div>
                  <div className="text-sm text-green-600 dark:text-green-500">Students Inside Zone</div>
                </div>
                <div className="text-center p-4 bg-amber-100 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-900/50">
                  <div className="text-3xl font-bold text-amber-700 dark:text-amber-400">3</div>
                  <div className="text-sm text-amber-600 dark:text-amber-500">Verifying Location...</div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="list" className="animate-in zoom-in-95 duration-300">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            <Card className="bg-card">
              <CardContent className="p-4 text-center">
                <div className="text-3xl font-bold text-foreground">{stats.total}</div>
                <div className="text-sm text-muted-foreground">Total Students</div>
              </CardContent>
            </Card>
            <Card className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-900/50">
              <CardContent className="p-4 text-center">
                <div className="text-3xl font-bold text-green-700 dark:text-green-400">{stats.present}</div>
                <div className="text-sm text-green-600 dark:text-green-500">Present</div>
              </CardContent>
            </Card>
            <Card className="bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-900/50">
              <CardContent className="p-4 text-center">
                <div className="text-3xl font-bold text-red-700 dark:text-red-400">{stats.absent}</div>
                <div className="text-sm text-red-600 dark:text-red-500">Absent</div>
              </CardContent>
            </Card>
            <Card className="bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-900/50">
              <CardContent className="p-4 text-center">
                <div className="text-3xl font-bold text-amber-700 dark:text-amber-400">{stats.late}</div>
                <div className="text-sm text-amber-600 dark:text-amber-500">Late</div>
              </CardContent>
            </Card>
            <Card className="bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <CardContent className="p-4 text-center">
                <div className="text-3xl font-bold text-gray-700 dark:text-gray-300">{stats.pending}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Pending</div>
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Live Attendance List</CardTitle>
                <CardDescription>
                  {course ? `${course.code} - ${course.name}` : 'Select a course to view enrolled students'}
                </CardDescription>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                className="gap-2"
                onClick={() => queryClient.invalidateQueries({ queryKey: ['course-enrollments', selectedCourse] })}
              >
                <RefreshCw className="w-4 h-4" /> Sync
              </Button>
            </CardHeader>
            <CardContent>
              {loadingStudents ? (
                <div className="text-center py-8 text-muted-foreground">
                  <RefreshCw className="w-6 h-6 mx-auto mb-2 animate-spin" />
                  Loading students...
                </div>
              ) : attendees.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="w-12 h-12 mx-auto mb-4 opacity-40" />
                  <p>{selectedCourse ? 'No students enrolled in this course' : 'Select a course to view enrolled students'}</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attendees.map((student) => (
                      <TableRow key={student.id} data-testid={`row-student-${student.id}`}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-3">
                            {student.avatar ? (
                              <img src={student.avatar} className="w-9 h-9 rounded-full" alt={student.name} />
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                                <span className="text-sm font-medium text-primary">
                                  {student.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                                </span>
                              </div>
                            )}
                            <div>
                              <p className="font-medium">{student.name}</p>
                              <p className="text-xs text-muted-foreground">{student.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {student.title || 'Student'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium capitalize",
                            student.status === 'present' && "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
                            student.status === 'absent' && "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
                            student.status === 'late' && "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
                            student.status === 'pending' && "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400",
                          )}>
                            {student.status}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button 
                              size="sm" 
                              variant={student.status === 'present' ? 'default' : 'ghost'}
                              className={cn(
                                "h-8 w-8 p-0",
                                student.status === 'present' 
                                  ? "bg-green-600 hover:bg-green-700 text-white" 
                                  : "hover:bg-green-100 hover:text-green-600"
                              )}
                              onClick={() => handleMarkAttendance(student.id, 'present')}
                              data-testid={`button-present-${student.id}`}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </Button>
                            <Button 
                              size="sm" 
                              variant={student.status === 'late' ? 'default' : 'ghost'}
                              className={cn(
                                "h-8 w-8 p-0",
                                student.status === 'late' 
                                  ? "bg-amber-600 hover:bg-amber-700 text-white" 
                                  : "hover:bg-amber-100 hover:text-amber-600"
                              )}
                              onClick={() => handleMarkAttendance(student.id, 'late')}
                              data-testid={`button-late-${student.id}`}
                            >
                              <Clock className="w-4 h-4" />
                            </Button>
                            <Button 
                              size="sm" 
                              variant={student.status === 'absent' ? 'default' : 'ghost'}
                              className={cn(
                                "h-8 w-8 p-0",
                                student.status === 'absent' 
                                  ? "bg-red-600 hover:bg-red-700 text-white" 
                                  : "hover:bg-red-100 hover:text-red-600"
                              )}
                              onClick={() => handleMarkAttendance(student.id, 'absent')}
                              data-testid={`button-absent-${student.id}`}
                            >
                              <XCircle className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="kiosk" className="animate-in zoom-in-95 duration-300">
          <div className="grid md:grid-cols-2 gap-8">
            <Card className="bg-black text-white overflow-hidden border-none shadow-2xl">
              <CardContent className="p-0 relative h-[400px] flex items-center justify-center bg-neutral-900">
                <Camera className="w-16 h-16 text-neutral-700" />
                <div className="absolute top-4 right-4 flex items-center gap-2 bg-black/50 backdrop-blur px-3 py-1 rounded-full text-xs font-mono text-green-400">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  LIVE FEED
                </div>
                
                <div className="absolute w-48 h-48 border-2 border-green-500/50 rounded-lg flex flex-col items-center justify-end pb-2">
                  <div className="bg-green-500 text-black text-xs font-bold px-2 py-0.5 rounded">
                    MATCH: 98%
                  </div>
                </div>
              </CardContent>
              <CardFooter className="bg-neutral-800 p-4 flex justify-between items-center">
                <span className="text-sm text-neutral-400">Camera: Front Facing 1</span>
                <Button variant="secondary" size="sm">Switch Camera</Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Scans</CardTitle>
                <CardDescription>Students recognized by facial ID</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center py-8 text-muted-foreground">
                  <Camera className="w-12 h-12 mx-auto mb-4 opacity-40" />
                  <p>No recent scans</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="swipe" className="animate-in zoom-in-95 duration-300">
          <div className="flex flex-col items-center max-w-md mx-auto pt-8">
            <h2 className="text-2xl font-heading font-bold mb-6 text-center">Review Pending Attendance</h2>
            <div className="flex flex-col items-center justify-center h-[300px] text-center space-y-4">
              <div className="w-16 h-16 bg-muted text-muted-foreground rounded-full flex items-center justify-center">
                <Users className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold">No Students to Review</h3>
              <p className="text-muted-foreground">Select a course with enrolled students to use swipe mode.</p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
