import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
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
  Users, Calendar, Clock, Building2, Maximize2, Minimize2, Play, Square, AlertCircle,
  ChevronLeft, ChevronRight, BookOpen, Save
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'qrcode';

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
  sessionId?: string;
  sessionStartTime?: string;
  sessionEndTime?: string;
}

interface AttendeeRecord {
  id: string;
  name: string;
  email: string;
  title?: string | null;
  avatar?: string | null;
  status: 'present' | 'absent' | 'pending';
  checkInTime?: string;
  studentIntent?: 'attending' | 'not_attending' | 'undecided';
}

interface AttendanceSession {
  id: string;
  courseId: string;
  facultyId: string;
  token: string;
  status: string;
  startsAt: string;
  expiresAt: string;
  refreshInterval: number;
  currentRound?: number;
  maxRounds?: number;
  isFinalized?: boolean;
  finalizedAt?: string;
}

interface RoundAttendanceData {
  [roundNumber: string]: {
    [studentId: string]: 'present' | 'absent';
  };
}

interface SubmittedRound {
  id: string;
  sessionId: string;
  roundNumber: number;
  submittedAt: string;
  submittedBy: string;
  presentCount: number;
  absentCount: number;
}

export default function Attendance() {
  const { currentUser, currentRole } = useStore();
  const queryClient = useQueryClient();
  const [selectedCourse, setSelectedCourse] = useState('');
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('list');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const qrContainerRef = useRef<HTMLDivElement>(null);
  
  const isDeptAdmin = currentRole === 'dept_admin';
  const isFaculty = currentRole === 'faculty';
  const isStaff = currentRole === 'staff' || (currentUser?.roles?.includes('staff') && !currentUser?.roles?.includes('dept_admin') && !currentUser?.roles?.includes('faculty'));
  const isStudent = currentRole === 'student';

  const handleFullscreen = useCallback(async () => {
    if (!qrContainerRef.current) return;
    
    try {
      if (!document.fullscreenElement) {
        await qrContainerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (err) {
      console.error('Fullscreen error:', err);
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // QR Session State (Faculty)
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [activeSession, setActiveSession] = useState<AttendanceSession | null>(null);
  const [dailySession, setDailySession] = useState<AttendanceSession | null>(null);
  const [countdown, setCountdown] = useState(30);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  
  // Submitted rounds data - stores attendance status per round per student
  const [roundAttendanceData, setRoundAttendanceData] = useState<RoundAttendanceData>({});
  const [submittedRounds, setSubmittedRounds] = useState<SubmittedRound[]>([]);
  
  // QR Scanner State (Student)
  const [scannerActive, setScannerActive] = useState(false);
  const [scanResult, setScanResult] = useState<{ success: boolean; message: string } | null>(null);
  const [scanLoading, setScanLoading] = useState(false);
  const scannerRef = useRef<HTMLDivElement>(null);

  // Generate QR code from token
  const generateQRCode = useCallback(async (token: string) => {
    try {
      const qrData = JSON.stringify({
        type: 'campus_attendance',
        token,
        timestamp: Date.now()
      });
      const dataUrl = await QRCode.toDataURL(qrData, {
        width: 400,
        margin: 2,
        color: {
          dark: '#1453CC',
          light: '#FFFFFF'
        },
        errorCorrectionLevel: 'H'
      });
      setQrCodeDataUrl(dataUrl);
    } catch (err) {
      console.error('QR generation error:', err);
    }
  }, []);

  // Start session mutation
  const startSessionMutation = useMutation({
    mutationFn: async ({ courseId, facultyId }: { courseId: string; facultyId: string }) => {
      const res = await fetch('/api/attendance/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId, facultyId, durationMinutes: 90 }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to start session');
      }
      return res.json();
    },
    onSuccess: (session: AttendanceSession) => {
      setActiveSession(session);
      generateQRCode(session.token);
      setCountdown(session.refreshInterval || 30);
      setSessionError(null);
    },
    onError: (error: Error) => {
      setSessionError(error.message);
    }
  });

  // Refresh token mutation
  const refreshTokenMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const res = await fetch(`/api/attendance/sessions/${sessionId}/refresh`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Failed to refresh token');
      return res.json();
    },
    onSuccess: (session: AttendanceSession) => {
      setActiveSession(session);
      generateQRCode(session.token);
      setCountdown(session.refreshInterval || 30);
    }
  });

  // Close session mutation
  const closeSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const res = await fetch(`/api/attendance/sessions/${sessionId}/close`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Failed to close session');
      return res.json();
    },
    onSuccess: () => {
      setActiveSession(null);
      setQrCodeDataUrl('');
      setCountdown(30);
      queryClient.invalidateQueries({ queryKey: ['course-attendance', selectedCourse] });
    }
  });

  // Advance to next marking round mutation
  const advanceRoundMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const res = await fetch(`/api/attendance/sessions/${sessionId}/next-round`, {
        method: 'POST',
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to advance to next round');
      }
      return res.json();
    },
    onSuccess: (session: AttendanceSession) => {
      setDailySession(session);
      if (activeSession?.id === session.id) {
        setActiveSession(session);
      }
      queryClient.invalidateQueries({ queryKey: ['course-attendance', selectedCourse] });
    },
    onError: (error: Error) => {
      setSessionError(error.message);
    }
  });

  // Finalize session mutation
  const finalizeSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const res = await fetch(`/api/attendance/sessions/${sessionId}/finalize`, {
        method: 'POST',
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to finalize session');
      }
      return res.json();
    },
    onSuccess: (session: AttendanceSession) => {
      setDailySession(session);
      if (activeSession?.id === session.id) {
        setActiveSession(session);
      }
      queryClient.invalidateQueries({ queryKey: ['course-attendance', selectedCourse] });
    },
    onError: (error: Error) => {
      setSessionError(error.message);
    }
  });

  // Reset session mutation (back to round 1, clears all attendance records)
  const resetSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const res = await fetch(`/api/attendance/sessions/${sessionId}/reset`, {
        method: 'POST',
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to reset session');
      }
      return res.json();
    },
    onSuccess: (session: AttendanceSession) => {
      setDailySession(session);
      if (activeSession?.id === session.id) {
        setActiveSession(session);
      }
      // Clear round data since we're resetting
      setRoundAttendanceData({});
      setSubmittedRounds([]);
      setAttendanceRecords({});
      setStudentIntents({});
      // Refresh attendance data and enrollments to show cleared statuses
      queryClient.invalidateQueries({ queryKey: ['course-attendance', selectedCourse] });
      queryClient.invalidateQueries({ queryKey: ['course-enrollments', selectedCourse] });
    },
    onError: (error: Error) => {
      setSessionError(error.message);
    }
  });

  // Submit round mutation (save round with timestamp and advance to next)
  const submitRoundMutation = useMutation({
    mutationFn: async ({ sessionId, presentCount, absentCount, currentRoundData }: { 
      sessionId: string; 
      presentCount: number; 
      absentCount: number;
      currentRoundData: Record<string, 'present' | 'absent' | 'pending'>;
    }) => {
      const res = await fetch(`/api/attendance/sessions/${sessionId}/submit-round`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-user-id': currentUser?.id || '',
        },
        body: JSON.stringify({ presentCount, absentCount }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to submit round');
      }
      const result = await res.json();
      
      // Also fetch the submitted rounds
      const roundsRes = await fetch(`/api/attendance/sessions/${sessionId}/submitted-rounds`);
      const submittedRoundsData = roundsRes.ok ? await roundsRes.json() : [];
      
      return { ...result, currentRoundData, submittedRounds: submittedRoundsData };
    },
    onSuccess: (result: { session: AttendanceSession; currentRoundData: Record<string, 'present' | 'absent' | 'pending'>; submittedRounds: SubmittedRound[] }) => {
      const previousRound = (dailySession?.currentRound || 1);
      
      // Save the current round's attendance data
      const roundData: { [studentId: string]: 'present' | 'absent' } = {};
      Object.entries(result.currentRoundData).forEach(([studentId, status]) => {
        if (status === 'present' || status === 'absent') {
          roundData[studentId] = status;
        }
      });
      
      setRoundAttendanceData(prev => ({
        ...prev,
        [previousRound.toString()]: roundData
      }));
      
      // Update submitted rounds (deduplicate by roundNumber)
      const uniqueRounds = result.submittedRounds.reduce((acc: SubmittedRound[], round) => {
        if (!acc.some(r => r.roundNumber === round.roundNumber)) {
          acc.push(round);
        }
        return acc;
      }, []);
      setSubmittedRounds(uniqueRounds);
      
      // Reset the current attendance records (for the new round)
      setAttendanceRecords({});
      setStudentIntents({});
      
      // Update session
      setDailySession(result.session);
      if (activeSession?.id === result.session.id) {
        setActiveSession(result.session);
      }
      
      // Don't invalidate course-attendance query immediately as we want to show reset state
    },
    onError: (error: Error) => {
      setSessionError(error.message);
    }
  });

  // Scan QR mutation (Student)
  const scanAttendanceMutation = useMutation({
    mutationFn: async (token: string) => {
      const res = await fetch('/api/attendance/scan', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-user-id': currentUser?.id || '',
        },
        body: JSON.stringify({
          token,
          geoVerified: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to mark attendance');
      }
      return data;
    },
    onSuccess: () => {
      setScanResult({ success: true, message: 'Attendance marked successfully!' });
      setScannerActive(false);
      queryClient.invalidateQueries({ queryKey: ['student-attendance'] });
    },
    onError: (error: Error) => {
      setScanResult({ success: false, message: error.message });
    }
  });

  // Handle QR scan result
  const handleQRScan = useCallback(async (result: string) => {
    if (scanLoading) return;
    
    try {
      const qrData = JSON.parse(result);
      if (qrData.type !== 'campus_attendance' || !qrData.token) {
        setScanResult({ success: false, message: 'Invalid QR code. Please scan a Campus One attendance code.' });
        return;
      }
      
      setScanLoading(true);
      scanAttendanceMutation.mutate(qrData.token, {
        onSettled: () => setScanLoading(false)
      });
    } catch (e) {
      setScanResult({ success: false, message: 'Invalid QR code format' });
    }
  }, [scanLoading, scanAttendanceMutation]);

  // Initialize QR scanner
  useEffect(() => {
    if (!scannerActive || !scannerRef.current || !isStudent) return;
    
    let html5QrCode: any = null;
    
    const initScanner = async () => {
      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        html5QrCode = new Html5Qrcode('qr-scanner-region');
        
        await html5QrCode.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
          },
          (decodedText: string) => {
            handleQRScan(decodedText);
            html5QrCode?.stop();
          },
          () => {} // Ignore errors during scanning
        );
      } catch (err) {
        console.error('Scanner error:', err);
        setScanResult({ success: false, message: 'Failed to access camera. Please allow camera permissions.' });
        setScannerActive(false);
      }
    };
    
    initScanner();
    
    return () => {
      html5QrCode?.stop().catch(() => {});
    };
  }, [scannerActive, isStudent, handleQRScan]);

  // Countdown timer for token refresh
  useEffect(() => {
    if (!activeSession) return;
    
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          refreshTokenMutation.mutate(activeSession.id);
          return activeSession.refreshInterval || 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeSession, refreshTokenMutation]);

  // Check for existing active session on course change (for QR)
  useEffect(() => {
    if (!selectedCourse || !isFaculty) return;
    
    const checkActiveSession = async () => {
      try {
        const res = await fetch(`/api/attendance/sessions/active/${selectedCourse}`);
        if (res.ok) {
          const session = await res.json();
          setActiveSession(session);
          if (session.token) {
            generateQRCode(session.token);
          }
          // Calculate remaining time
          const expiresAt = new Date(session.expiresAt).getTime();
          const now = Date.now();
          const remaining = Math.floor((expiresAt - now) / 1000);
          setCountdown(Math.min(remaining, session.refreshInterval || 30));
        } else {
          setActiveSession(null);
          setQrCodeDataUrl('');
        }
      } catch (err) {
        console.error('Error checking active session:', err);
      }
    };
    
    checkActiveSession();
  }, [selectedCourse, isFaculty, generateQRCode]);

  // Automatically fetch/create daily session when course is expanded (for multi-round marking)
  useEffect(() => {
    if (!selectedCourse || !isFaculty || !currentUser?.id) return;
    
    const fetchDailySession = async () => {
      try {
        const res = await fetch(`/api/attendance/sessions/daily/${selectedCourse}`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'x-user-id': currentUser.id 
          },
        });
        if (res.ok) {
          const session = await res.json();
          setDailySession(session);
          
          // Fetch submitted rounds for this session
          if (session.id) {
            const roundsRes = await fetch(`/api/attendance/sessions/${session.id}/submitted-rounds`);
            if (roundsRes.ok) {
              const rounds: SubmittedRound[] = await roundsRes.json();
              // Deduplicate by roundNumber
              const uniqueRounds = rounds.reduce((acc: SubmittedRound[], round) => {
                if (!acc.some(r => r.roundNumber === round.roundNumber)) {
                  acc.push(round);
                }
                return acc;
              }, []);
              setSubmittedRounds(uniqueRounds);
              
              // Fetch attendance data grouped by round
              const attendanceRes = await fetch(`/api/attendance/sessions/${session.id}/rounds`);
              if (attendanceRes.ok) {
                const data = await attendanceRes.json();
                if (data.rounds) {
                  const roundData: RoundAttendanceData = {};
                  Object.entries(data.rounds).forEach(([roundNum, records]) => {
                    roundData[roundNum] = {};
                    (records as any[]).forEach(record => {
                      if (record.status === 'present' || record.status === 'absent' || record.status === 'late') {
                        roundData[roundNum][record.studentId] = record.status === 'late' ? 'present' : record.status;
                      }
                    });
                  });
                  setRoundAttendanceData(roundData);
                }
              }
            }
          }
        }
      } catch (err) {
        console.error('Error fetching daily session:', err);
      }
    };
    
    // Reset round data before fetching
    setRoundAttendanceData({});
    setSubmittedRounds([]);
    
    fetchDailySession();
  }, [selectedCourse, isFaculty, currentUser?.id]);

  const handleStartSession = () => {
    if (!selectedCourse || !currentUser?.id) return;
    setSessionLoading(true);
    startSessionMutation.mutate(
      { courseId: selectedCourse, facultyId: currentUser.id },
      { onSettled: () => setSessionLoading(false) }
    );
  };

  const handleEndSession = () => {
    if (!activeSession) return;
    closeSessionMutation.mutate(activeSession.id);
  };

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

  // Fetch all active attendance sessions (for students)
  const { data: allActiveSessions = [] } = useQuery<AttendanceSession[]>({
    queryKey: ['active-sessions'],
    queryFn: async () => {
      const res = await fetch('/api/attendance/sessions/active');
      if (!res.ok) return [];
      return res.json();
    },
    enabled: isStudent,
    refetchInterval: 10000, // Refetch every 10 seconds to detect new sessions
  });

  // Fetch student's enrolled courses
  const { data: studentEnrollments = [] } = useQuery<{ courseId: string; enrolledAt: string }[]>({
    queryKey: ['student-enrollments', currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return [];
      const res = await fetch(`/api/students/${currentUser.id}/enrollments`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: isStudent && !!currentUser?.id,
  });

  // Get enrolled courses with details for student
  const studentCourses = useMemo(() => {
    if (!isStudent || studentEnrollments.length === 0) return [];
    return courses.filter(c => studentEnrollments.some(e => e.courseId === c.id));
  }, [courses, studentEnrollments, isStudent]);

  // Fetch student's attendance records for today
  const { data: studentTodayAttendance = [] } = useQuery<AttendanceRecord[]>({
    queryKey: ['student-attendance-today', currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return [];
      const today = new Date().toISOString().split('T')[0];
      const res = await fetch(`/api/attendance?studentId=${currentUser.id}&date=${today}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: isStudent && !!currentUser?.id,
  });

  // Fetch student's full attendance history
  const { data: studentAttendanceHistory = [] } = useQuery<AttendanceRecord[]>({
    queryKey: ['student-attendance-history', currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return [];
      const res = await fetch(`/api/attendance?studentId=${currentUser.id}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: isStudent && !!currentUser?.id,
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

  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, 'present' | 'absent' | 'pending'>>({});
  const [studentIntents, setStudentIntents] = useState<Record<string, 'attending' | 'not_attending' | 'undecided'>>({});

  useEffect(() => {
    const records: Record<string, 'present' | 'absent' | 'pending'> = {};
    const intents: Record<string, 'attending' | 'not_attending' | 'undecided'> = {};
    
    if (courseAttendance.length > 0) {
      courseAttendance.forEach(record => {
        const status = record.status === 'late' ? 'present' : record.status;
        records[record.studentId] = status as 'present' | 'absent' | 'pending';
        
        // Check if this is a student-marked "not attending" (manual method with absent status)
        if (record.method === 'manual' && record.status === 'absent') {
          intents[record.studentId] = 'not_attending';
        } else if (record.status === 'present' || record.status === 'late') {
          intents[record.studentId] = 'attending';
        }
      });
    }
    
    setAttendanceRecords(records);
    setStudentIntents(intents);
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
          sessionId: dailySession?.id,
          markingRound: dailySession?.currentRound || 1,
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
        studentIntent: studentIntents[user.id] || 'undecided',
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
        studentIntent: studentIntents[student.id] || 'undecided',
      }));
    }
    return [];
  }, [isDeptAdmin, isFaculty, departmentStaff, enrolledStudents, attendanceRecords, studentIntents, currentUser?.roles]);

  const [swipeIndex, setSwipeIndex] = useState(0);
  const pendingAttendees = useMemo(() => 
    attendees.filter(a => a.status === 'pending'),
    [attendees]
  );

  const handleMarkAttendance = (userId: string, status: 'present' | 'absent') => {
    setAttendanceRecords(prev => ({ ...prev, [userId]: status }));
    markAttendanceMutation.mutate({ studentId: userId, status });
  };

  const handleMarkAllPresent = () => {
    const updates: Record<string, 'present' | 'absent' | 'pending'> = {};
    attendees.forEach(student => {
      if (student.status !== 'present') {
        updates[student.id] = 'present';
        markAttendanceMutation.mutate({ studentId: student.id, status: 'present' });
      }
    });
    setAttendanceRecords(prev => ({ ...prev, ...updates }));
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
    const pending = attendees.filter(a => a.status === 'pending').length;
    return { present, absent, pending, total: attendees.length };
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

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="gap-2" 
                  onClick={handleMarkAllPresent}
                  data-testid="button-mark-all-present"
                >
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
                        <TableHead>Attending</TableHead>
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
                              person.status === 'pending' && "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400",
                            )}>
                              {person.status}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className={cn(
                              "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium",
                              person.studentIntent === 'attending' && "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
                              person.studentIntent === 'not_attending' && "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
                              person.studentIntent === 'undecided' && "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
                            )}>
                              {person.studentIntent === 'attending' ? 'Yes' : 
                               person.studentIntent === 'not_attending' ? 'Maybe Not' : 
                               '—'}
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

  // Student view - scan QR to mark attendance and view history
  if (isStudent) {
    // Helper to parse schedule string like "Mon/Wed/Fri 9:00 AM - 10:00 AM"
    const parseSchedule = (schedule?: string) => {
      if (!schedule) return { days: ['TBA'], time: 'TBA' };
      
      // Try to match common patterns
      const patterns = [
        /^([A-Za-z\/]+)\s+(.+)$/,  // "Mon/Wed/Fri 9:00 AM - 10:00 AM"
        /^([A-Za-z\/\s]+)\s+(\d.+)$/, // "Mon Wed Fri 9:00 AM"
      ];
      
      for (const pattern of patterns) {
        const match = schedule.match(pattern);
        if (match) {
          // Split days by / or space
          const daysStr = match[1].trim();
          const days = daysStr.split(/[\/\s]+/).filter(d => d.length > 0);
          return { days, time: match[2].trim() };
        }
      }
      
      return { days: [schedule], time: '' };
    };

    // Check which courses have active sessions
    const getAttendanceStatus = (courseId: string) => {
      const record = studentTodayAttendance.find(r => r.courseId === courseId);
      // Treat 'cancelled' as no record (student undid their "not attending" choice)
      if (record && record.status === 'cancelled') return null;
      return record ? record.status : null;
    };

    const hasActiveSession = (courseId: string) => {
      return allActiveSessions.some(s => s.courseId === courseId);
    };

    // Helper to check if a course is scheduled for today
    const isTodaysClass = (schedule?: string) => {
      if (!schedule) return false;
      
      const today = new Date();
      const dayOfWeek = today.getDay(); // 0=Sun, 1=Mon, 2=Tue, etc.
      
      const dayMappings: { [key: string]: number[] } = {
        'sun': [0], 'sunday': [0],
        'mon': [1], 'monday': [1], 'm': [1],
        'tue': [2], 'tuesday': [2], 't': [2],
        'wed': [3], 'wednesday': [3], 'w': [3],
        'thu': [4], 'thursday': [4], 'th': [4],
        'fri': [5], 'friday': [5], 'f': [5],
        'sat': [6], 'saturday': [6],
      };
      
      const scheduleLower = schedule.toLowerCase();
      
      for (const [dayStr, dayNums] of Object.entries(dayMappings)) {
        if (scheduleLower.includes(dayStr) && dayNums.includes(dayOfWeek)) {
          return true;
        }
      }
      
      return false;
    };

    // Use student's enrolled courses, filter to only today's classes
    const allEnrolledCourses = studentCourses.length > 0 ? studentCourses : courses.slice(0, 5);
    const displayCourses = allEnrolledCourses.filter(c => isTodaysClass(c.schedule));

    // Count active sessions only for student's enrolled courses
    const myActiveSessionsCount = allActiveSessions.filter(s => 
      displayCourses.some(c => c.id === s.courseId)
    ).length;

    // Get past attendance (excluding today)
    const today = new Date().toISOString().split('T')[0];
    const pastAttendance = studentAttendanceHistory
      .filter(r => !r.markedAt.startsWith(today))
      .sort((a, b) => new Date(b.markedAt).getTime() - new Date(a.markedAt).getTime());

    // Group attendance by course
    const attendanceByCourseFull = pastAttendance.reduce((acc, record) => {
      const courseId = record.courseId;
      if (!acc[courseId]) {
        acc[courseId] = [];
      }
      acc[courseId].push(record);
      return acc;
    }, {} as Record<string, typeof pastAttendance>);

    // Pagination for grouped history
    const [historyPage, setHistoryPage] = useState(1);
    const [selectedCourseFilter, setSelectedCourseFilter] = useState<string>('all');
    const [expandedCourses, setExpandedCourses] = useState<Set<string>>(new Set());
    const itemsPerPage = 5;
    
    // Toggle expanded state for a course
    const toggleCourseExpanded = (courseId: string) => {
      setExpandedCourses(prev => {
        const next = new Set(prev);
        if (next.has(courseId)) {
          next.delete(courseId);
        } else {
          next.add(courseId);
        }
        return next;
      });
    };
    
    // Get filtered course groups
    const filteredCourseIds = selectedCourseFilter === 'all' 
      ? Object.keys(attendanceByCourseFull)
      : [selectedCourseFilter];
    
    const totalCourseGroups = filteredCourseIds.length;
    const totalPages = Math.ceil(totalCourseGroups / itemsPerPage);
    const paginatedCourseIds = filteredCourseIds.slice(
      (historyPage - 1) * itemsPerPage, 
      historyPage * itemsPerPage
    );

    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-foreground">My Attendance</h1>
            <p className="text-muted-foreground">
              Mark attendance for your classes by scanning QR codes
            </p>
          </div>
          <Badge variant="outline" className="text-lg px-4 py-2">
            <Building2 className="w-4 h-4 mr-2" />
            {currentUser?.dept || 'Student'}
          </Badge>
        </div>

        {/* Scan Result Alert */}
        {scanResult && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "p-4 rounded-lg border flex items-center gap-3",
              scanResult.success 
                ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-900/50 text-green-800 dark:text-green-300"
                : "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-900/50 text-red-800 dark:text-red-300"
            )}
          >
            {scanResult.success ? (
              <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
            )}
            <span className="font-medium">{scanResult.message}</span>
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto"
              onClick={() => setScanResult(null)}
            >
              Dismiss
            </Button>
          </motion.div>
        )}

        {/* QR Scanner Modal */}
        {scannerActive && (
          <Card className="border-2 border-primary">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Camera className="w-5 h-5 text-primary" />
                  Scanning QR Code
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setScannerActive(false)}
                  data-testid="button-stop-scanner"
                >
                  <Square className="w-4 h-4 mr-2" />
                  Stop
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center">
              <div 
                id="qr-scanner-region" 
                ref={scannerRef}
                className="w-full max-w-md aspect-square bg-black rounded-lg overflow-hidden"
              />
            </CardContent>
          </Card>
        )}

        {/* Today's Classes - Full Width & Bigger */}
        <Card className="border-2">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Calendar className="w-6 h-6 text-primary" />
                  Today's Classes
                </CardTitle>
                <CardDescription className="text-base mt-1">
                  {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                </CardDescription>
              </div>
              {myActiveSessionsCount > 0 && (
                <Badge className="bg-green-600 text-white animate-pulse">
                  <div className="w-2 h-2 bg-white rounded-full mr-2" />
                  {myActiveSessionsCount} Active Session{myActiveSessionsCount > 1 ? 's' : ''}
                </Badge>
              )}
            </div>
            
            {/* Attendance Statistics - Below Header */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
              <div className="bg-card border-2 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-foreground">{displayCourses.length}</div>
                <div className="text-xs text-muted-foreground">Total Classes</div>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 border-2 border-green-200 dark:border-green-900/50 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-green-700 dark:text-green-400">
                  {studentTodayAttendance.filter(r => 
                    displayCourses.some(c => c.id === r.courseId) && 
                    (r.status === 'present' || r.status === 'late')
                  ).length}
                </div>
                <div className="text-xs text-green-600 dark:text-green-500">Present</div>
              </div>
              <div className="bg-amber-50 dark:bg-amber-900/20 border-2 border-amber-200 dark:border-amber-900/50 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-amber-700 dark:text-amber-400">
                  {displayCourses.length - studentTodayAttendance.filter(r => 
                    displayCourses.some(c => c.id === r.courseId)
                  ).length}
                </div>
                <div className="text-xs text-amber-600 dark:text-amber-500">Pending</div>
              </div>
              <div className="bg-primary/5 border-2 border-primary/20 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-primary">
                  {myActiveSessionsCount}
                </div>
                <div className="text-xs text-primary/80">Active Sessions</div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {displayCourses.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>No classes scheduled for today</p>
                </div>
              ) : (
                displayCourses.map((course) => {
                  const status = getAttendanceStatus(course.id);
                  const isActive = hasActiveSession(course.id);
                  const isMarked = status === 'present' || status === 'late';
                  
                  return (
                    <div 
                      key={course.id}
                      className={cn(
                        "p-5 rounded-xl border-2 transition-all relative",
                        isMarked 
                          ? "bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-800"
                          : status === 'absent'
                            ? "bg-orange-50 dark:bg-orange-900/20 border-orange-300 dark:border-orange-800"
                            : isActive
                              ? "bg-primary/5 border-primary/30 shadow-sm"
                              : "bg-muted/50 border-muted-foreground/20"
                      )}
                      data-testid={`class-card-${course.id}`}
                    >
                      {/* Status Badge - Top Right Corner */}
                      <div className="absolute top-3 right-3">
                        {isMarked ? (
                          <Badge className="bg-green-600 text-white px-3 py-1.5 text-xs">
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                            Present
                          </Badge>
                        ) : status === 'absent' ? (
                          <Badge 
                            className={cn(
                              "bg-orange-500 text-white px-3 py-1.5 text-xs",
                              !isActive && "cursor-pointer hover:bg-orange-600"
                            )}
                            onClick={async () => {
                              if (isActive) return;
                              const record = studentTodayAttendance.find(r => r.courseId === course.id);
                              if (record) {
                                try {
                                  const res = await fetch(`/api/attendance/${record.id}`, {
                                    method: 'PATCH',
                                    headers: { 
                                      'Content-Type': 'application/json',
                                      'x-user-id': currentUser?.id || '' 
                                    },
                                    body: JSON.stringify({ status: 'cancelled' })
                                  });
                                  if (res.ok) {
                                    queryClient.invalidateQueries({ queryKey: ['student-attendance-today'] });
                                    setScanResult({ success: true, message: `Reverted to Not Started for ${course.name}` });
                                  }
                                } catch (error) {
                                  console.error('Error reverting status:', error);
                                }
                              }
                            }}
                            title={!isActive ? "Click to revert to Not Started" : undefined}
                          >
                            <XCircle className="w-3.5 h-3.5 mr-1.5" />
                            Not Attending
                            {!isActive && <RefreshCw className="w-3 h-3 ml-1.5" />}
                          </Badge>
                        ) : isActive ? (
                          <Badge className="bg-primary text-white px-3 py-1.5 text-xs animate-pulse">
                            <div className="w-2 h-2 bg-white rounded-full mr-1.5" />
                            Live
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="px-3 py-1.5 text-xs text-muted-foreground">
                            <Clock className="w-3.5 h-3.5 mr-1.5" />
                            Not Started
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-col gap-4 pr-28">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <span className="text-lg font-bold text-primary">{course.code}</span>
                            <span className="text-lg font-semibold">{course.name}</span>
                          </div>
                          
                          {/* Schedule Info - Days and Time on separate lines */}
                          <div className="space-y-2 mb-3">
                            {/* Days Row */}
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground uppercase tracking-wide w-12">Days:</span>
                              <div className="flex flex-wrap gap-1.5">
                                {parseSchedule(course.schedule).days.map((day, idx) => (
                                  <span 
                                    key={idx}
                                    className="px-2.5 py-1 bg-primary/10 text-primary text-xs font-medium rounded-full border border-primary/20"
                                  >
                                    {day}
                                  </span>
                                ))}
                              </div>
                            </div>
                            {/* Time Row */}
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground uppercase tracking-wide w-12">Time:</span>
                              <span className="px-3 py-1 bg-muted rounded-full text-sm font-medium">
                                {parseSchedule(course.schedule).time || 'TBA'}
                              </span>
                            </div>
                          </div>
                          
                          {/* Location and Faculty */}
                          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Building2 className="w-4 h-4" />
                              {course.room ? `${course.building || ''} ${course.room}`.trim() : 'Room TBA'}
                            </span>
                            {course.faculty && course.faculty.length > 0 && (
                              <span className="flex items-center gap-1">
                                <Users className="w-4 h-4" />
                                {course.faculty[0].name}
                              </span>
                            )}
                          </div>
                        </div>
                        
                        {/* Not Able to Attend Button - Bottom right corner, aligned with Not Started badge */}
                        {!isMarked && status !== 'absent' && (
                          <div className="absolute bottom-4 right-3">
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1.5 text-orange-600 border-orange-300 hover:bg-orange-50 dark:hover:bg-orange-900/20"
                              onClick={async () => {
                                try {
                                  const res = await fetch('/api/attendance', {
                                    method: 'POST',
                                    headers: { 
                                      'Content-Type': 'application/json',
                                      'x-user-id': currentUser?.id || ''
                                    },
                                    body: JSON.stringify({
                                      courseId: course.id,
                                      studentId: currentUser?.id,
                                      status: 'absent',
                                      method: 'manual',
                                      notes: 'Student marked as not attending'
                                    })
                                  });
                                  if (res.ok) {
                                    queryClient.invalidateQueries({ queryKey: ['student-attendance-today'] });
                                    setScanResult({ success: true, message: `Marked as not attending for ${course.name}` });
                                  }
                                } catch (error) {
                                  console.error('Error marking not attending:', error);
                                }
                              }}
                              data-testid={`button-not-attending-${course.id}`}
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Not Able to Attend
                            </Button>
                          </div>
                        )}
                        
                        {/* Action Buttons */}
                        <div className="flex items-center gap-2 flex-wrap">
                          {isActive && !isMarked && (
                            <Button
                              size="default"
                              className="gap-2 bg-primary hover:bg-primary/90"
                              onClick={() => {
                                setScanResult(null);
                                setScannerActive(true);
                              }}
                              disabled={scanLoading}
                              data-testid={`button-scan-${course.id}`}
                            >
                              {scanLoading ? (
                                <>
                                  <RefreshCw className="w-4 h-4 animate-spin" />
                                  Processing...
                                </>
                              ) : (
                                <>
                                  <QrCode className="w-4 h-4" />
                                  {status === 'absent' ? 'Changed Mind? Scan Now' : 'Scan to Mark'}
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                      
                      {isActive && !isMarked && (
                        <div className="mt-3 pt-3 border-t border-primary/20">
                          <p className="text-sm text-primary font-medium flex items-center gap-2">
                            <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                            Faculty is taking attendance now - tap "Scan to Mark" to mark your presence
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>

        {/* Attendance History Section - Grouped by Course */}
        {pastAttendance.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <ListChecks className="w-5 h-5 text-primary" />
                    Attendance History
                  </CardTitle>
                  <CardDescription>
                    Your attendance records grouped by course ({pastAttendance.length} total records)
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Select 
                    value={selectedCourseFilter} 
                    onValueChange={(v) => { setSelectedCourseFilter(v); setHistoryPage(1); }}
                  >
                    <SelectTrigger className="w-[200px]" data-testid="select-course-filter">
                      <SelectValue placeholder="Filter by course" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Courses</SelectItem>
                      {Object.keys(attendanceByCourseFull).map(courseId => {
                        const course = courses.find(c => c.id === courseId);
                        return (
                          <SelectItem key={courseId} value={courseId}>
                            {course?.code || 'Unknown'} - {course?.name || 'Course'}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {paginatedCourseIds.map((courseId) => {
                  const course = courses.find(c => c.id === courseId);
                  const records = attendanceByCourseFull[courseId] || [];
                  const presentCount = records.filter(r => r.status === 'present' || r.status === 'late').length;
                  const attendanceRate = records.length > 0 ? Math.round((presentCount / records.length) * 100) : 0;
                  
                  return (
                    <div key={courseId} className="border rounded-lg overflow-hidden">
                      {/* Course Header */}
                      <div className="bg-muted/50 p-4 border-b">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                              <BookOpen className="w-6 h-6 text-primary" />
                            </div>
                            <div>
                              <h4 className="font-semibold text-lg">{course?.code || 'Unknown'}</h4>
                              <p className="text-sm text-muted-foreground">{course?.name || 'Unknown Course'}</p>
                              {course?.faculty && course.faculty.length > 0 && (
                                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                  <Users className="w-3 h-3" />
                                  {course.faculty.find(f => f.isPrimary)?.name || course.faculty[0]?.name}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-center px-3">
                              <div className="text-2xl font-bold text-primary">{records.length}</div>
                              <div className="text-xs text-muted-foreground">Classes</div>
                            </div>
                            <div className="text-center px-3 border-l">
                              <div className="text-2xl font-bold text-green-600">{presentCount}</div>
                              <div className="text-xs text-muted-foreground">Present</div>
                            </div>
                            <div className="text-center px-3 border-l">
                              <div className={cn(
                                "text-2xl font-bold",
                                attendanceRate >= 75 ? "text-green-600" : attendanceRate >= 50 ? "text-amber-600" : "text-red-600"
                              )}>
                                {attendanceRate}%
                              </div>
                              <div className="text-xs text-muted-foreground">Rate</div>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Records List */}
                      <div className="divide-y">
                        {(expandedCourses.has(courseId) ? records : records.slice(0, 5)).map((record) => {
                          const recordDate = new Date(record.markedAt);
                          return (
                            <div 
                              key={record.id}
                              className="flex items-center justify-between p-3 hover:bg-muted/30 transition-colors"
                            >
                              <div className="flex items-center gap-3">
                                <div className={cn(
                                  "w-8 h-8 rounded-full flex items-center justify-center",
                                  record.status === 'present' || record.status === 'late'
                                    ? "bg-green-100 dark:bg-green-900/30"
                                    : "bg-red-100 dark:bg-red-900/30"
                                )}>
                                  {record.status === 'present' || record.status === 'late' ? (
                                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                                  ) : (
                                    <XCircle className="w-4 h-4 text-red-600" />
                                  )}
                                </div>
                                <div>
                                  <div className="text-sm font-medium flex items-center gap-2">
                                    <span>
                                      {recordDate.toLocaleDateString('en-US', { 
                                        weekday: 'long', 
                                        month: 'short', 
                                        day: 'numeric',
                                        year: 'numeric'
                                      })}
                                    </span>
                                    {record.sessionStartTime && record.sessionEndTime && (
                                      <span className="px-2 py-0.5 bg-muted rounded text-xs font-normal">
                                        {record.sessionStartTime} - {record.sessionEndTime}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    Marked at {recordDate.toLocaleTimeString('en-US', { 
                                      hour: '2-digit', 
                                      minute: '2-digit'
                                    })}
                                  </div>
                                </div>
                              </div>
                              <Badge 
                                variant={record.status === 'present' || record.status === 'late' ? 'default' : 'destructive'}
                                className={cn(
                                  "text-xs",
                                  record.status === 'present' ? 'bg-green-600' : 
                                  record.status === 'late' ? 'bg-amber-500' : ''
                                )}
                              >
                                {record.status === 'present' ? 'Present' : record.status === 'late' ? 'Late' : 'Absent'}
                              </Badge>
                            </div>
                          );
                        })}
                        {records.length > 5 && (
                          <button 
                            onClick={() => toggleCourseExpanded(courseId)}
                            className="w-full p-3 text-center text-sm font-medium text-primary bg-primary/5 hover:bg-primary/10 transition-colors cursor-pointer flex items-center justify-center gap-2"
                            data-testid={`button-expand-${courseId}`}
                          >
                            {expandedCourses.has(courseId) ? (
                              <>
                                <ChevronLeft className="w-4 h-4 rotate-90" />
                                Show less
                              </>
                            ) : (
                              <>
                                <ChevronRight className="w-4 h-4 rotate-90" />
                                +{records.length - 5} more records
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-6 pt-4 border-t">
                  <div className="text-sm text-muted-foreground">
                    Showing {(historyPage - 1) * itemsPerPage + 1} - {Math.min(historyPage * itemsPerPage, totalCourseGroups)} of {totalCourseGroups} courses
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setHistoryPage(p => Math.max(1, p - 1))}
                      disabled={historyPage === 1}
                      data-testid="button-prev-page"
                    >
                      <ChevronLeft className="w-4 h-4 mr-1" />
                      Previous
                    </Button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                        <Button
                          key={page}
                          variant={page === historyPage ? "default" : "outline"}
                          size="sm"
                          className="w-8 h-8 p-0"
                          onClick={() => setHistoryPage(page)}
                          data-testid={`button-page-${page}`}
                        >
                          {page}
                        </Button>
                      ))}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setHistoryPage(p => Math.min(totalPages, p + 1))}
                      disabled={historyPage === totalPages}
                      data-testid="button-next-page"
                    >
                      Next
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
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
        let status: 'present' | 'absent' = 'present';
        let checkInTime = '09:00 AM';
        
        if (rand > 0.9) {
          status = 'absent';
          checkInTime = '-';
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
    const absentDays = attendanceHistory.filter(r => r.status === 'absent').length;
    const totalDays = attendanceHistory.length;
    const attendanceRate = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;
    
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

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
                        variant={record.status === 'present' ? 'default' : 'destructive'}
                        className={cn(
                          record.status === 'present' && 'bg-green-100 text-green-700 hover:bg-green-100',
                          record.status === 'absent' && 'bg-red-100 text-red-700 hover:bg-red-100'
                        )}
                      >
                        {record.status === 'present' && <CheckCircle2 className="w-3 h-3 mr-1" />}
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

  const handleCourseCardClick = (courseId: string) => {
    if (expandedCourse === courseId) {
      setExpandedCourse(null);
      setSelectedCourse('');
    } else {
      setExpandedCourse(courseId);
      setSelectedCourse(courseId);
      setActiveTab('list');
    }
  };

  const getCoursePresentCount = (courseId: string) => {
    return courseAttendance.filter(r => r.courseId === courseId && r.status === 'present').length;
  };

  const getCourseTotalCount = (courseId: string) => {
    const courseData = courses.find(c => c.id === courseId);
    if (!courseData) return 0;
    return enrolledStudents.length;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground">Smart Attendance</h1>
          <p className="text-muted-foreground">
            Manage attendance for your courses today
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-muted-foreground" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-2 border rounded-md text-sm bg-background"
            data-testid="input-date-faculty"
          />
        </div>
      </div>

      {facultyCourses.length === 0 ? (
        <Card className="p-12 text-center">
          <BookOpen className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
          <h3 className="text-lg font-semibold mb-2">No Courses Assigned</h3>
          <p className="text-muted-foreground">You don't have any courses assigned yet.</p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {facultyCourses.map((courseItem) => (
            <Card 
              key={courseItem.id}
              className={cn(
                "transition-all duration-300 cursor-pointer",
                expandedCourse === courseItem.id 
                  ? "ring-2 ring-primary shadow-lg" 
                  : "hover:shadow-md hover:border-primary/50"
              )}
              data-testid={`course-card-${courseItem.id}`}
            >
              <CardHeader 
                className="cursor-pointer"
                onClick={() => handleCourseCardClick(courseItem.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <BookOpen className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{courseItem.code} - {courseItem.name}</CardTitle>
                      <CardDescription className="flex items-center gap-3 mt-1">
                        {courseItem.schedule && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {courseItem.schedule}
                          </span>
                        )}
                        {courseItem.room && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {courseItem.room}{courseItem.building && `, ${courseItem.building}`}
                          </span>
                        )}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {expandedCourse === courseItem.id && (
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                          {stats.present} Present
                        </Badge>
                        <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">
                          {stats.pending} Pending
                        </Badge>
                      </div>
                    )}
                    <ChevronRight className={cn(
                      "w-5 h-5 text-muted-foreground transition-transform duration-200",
                      expandedCourse === courseItem.id && "rotate-90"
                    )} />
                  </div>
                </div>
              </CardHeader>

              <AnimatePresence>
                {expandedCourse === courseItem.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    <CardContent className="pt-0 border-t">
                      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full mt-4">
                        <TabsList className="grid w-full grid-cols-3 mb-6">
                          <TabsTrigger value="list" className="gap-2"><ListChecks className="w-4 h-4" /> Live List</TabsTrigger>
                          <TabsTrigger value="qr" className="gap-2"><QrCode className="w-4 h-4" /> QR Code</TabsTrigger>
                          <TabsTrigger value="geo" className="gap-2"><MapPin className="w-4 h-4" /> Geofence</TabsTrigger>
                        </TabsList>

                        <TabsContent value="list" className="animate-in zoom-in-95 duration-300">
                          {/* Multi-Round Marking Indicator - Always show for this course's daily session */}
                          {dailySession && dailySession.courseId === courseItem.id && (
                            <div className={cn(
                              "mb-4 p-4 rounded-lg border-2",
                              dailySession.isFinalized 
                                ? "bg-blue-50 dark:bg-blue-900/20 border-blue-300 dark:border-blue-800"
                                : "bg-amber-50 dark:bg-amber-900/20 border-amber-300 dark:border-amber-800"
                            )}>
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div className="flex items-center gap-4">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium text-muted-foreground">Marking Round:</span>
                                    <div className="flex items-center gap-1">
                                      {Array.from({ length: dailySession.maxRounds ?? 3 }, (_, i) => i + 1).map((round) => (
                                        <div 
                                          key={round}
                                          className={cn(
                                            "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all",
                                            round <= (dailySession.currentRound || 1)
                                              ? "bg-primary text-white"
                                              : "bg-muted text-muted-foreground"
                                          )}
                                        >
                                          {round}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                  {dailySession.isFinalized ? (
                                    <Badge className="bg-blue-600 text-white">
                                      <CheckCircle2 className="w-3 h-3 mr-1" />
                                      Finalized
                                    </Badge>
                                  ) : (
                                    <Badge variant="outline" className="border-amber-500 text-amber-700 dark:text-amber-400">
                                      Round {dailySession.currentRound || 1} of {dailySession.maxRounds || 3}
                                    </Badge>
                                  )}
                                </div>
                                
                                {!dailySession.isFinalized && (
                                  <div className="flex items-center gap-2">
                                    {(dailySession.currentRound || 1) < (dailySession.maxRounds || 3) && (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => advanceRoundMutation.mutate(dailySession.id)}
                                        disabled={advanceRoundMutation.isPending}
                                        className="gap-2"
                                        data-testid="button-next-round"
                                      >
                                        <ChevronRight className="w-4 h-4" />
                                        Next Round
                                      </Button>
                                    )}
                                    <Button
                                      variant="default"
                                      size="sm"
                                      onClick={() => finalizeSessionMutation.mutate(dailySession.id)}
                                      disabled={finalizeSessionMutation.isPending}
                                      className="gap-2 bg-blue-600 hover:bg-blue-700"
                                      data-testid="button-finalize-marking"
                                    >
                                      <CheckCircle2 className="w-4 h-4" />
                                      Finalize Marking
                                    </Button>
                                  </div>
                                )}
                              </div>
                              
                              {dailySession.isFinalized && dailySession.finalizedAt && (
                                <p className="text-xs text-muted-foreground mt-2">
                                  Finalized on {new Date(dailySession.finalizedAt).toLocaleString()}
                                </p>
                              )}
                            </div>
                          )}

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                            <div className="bg-card rounded-lg border p-3 text-center">
                              <div className="text-2xl font-bold text-foreground">{stats.total}</div>
                              <div className="text-xs text-muted-foreground">Total</div>
                            </div>
                            <div className="bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-900/50 p-3 text-center">
                              <div className="text-2xl font-bold text-green-700 dark:text-green-400">{stats.present}</div>
                              <div className="text-xs text-green-600 dark:text-green-500">Present</div>
                            </div>
                            <div className="bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-900/50 p-3 text-center">
                              <div className="text-2xl font-bold text-red-700 dark:text-red-400">{stats.absent}</div>
                              <div className="text-xs text-red-600 dark:text-red-500">Absent</div>
                            </div>
                            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 text-center">
                              <div className="text-2xl font-bold text-gray-700 dark:text-gray-300">{stats.pending}</div>
                              <div className="text-xs text-gray-600 dark:text-gray-400">Pending</div>
                            </div>
                          </div>
                          
                          <div className="flex items-center justify-end gap-2 mb-4">
                            <Button 
                              variant="default" 
                              size="sm" 
                              className={cn(
                                "gap-2 bg-green-600 hover:bg-green-700",
                                dailySession?.isFinalized && "opacity-50 cursor-not-allowed"
                              )}
                              onClick={handleMarkAllPresent}
                              disabled={attendees.length === 0 || dailySession?.isFinalized}
                              data-testid="button-mark-all-present-faculty"
                            >
                              <CheckCircle2 className="w-4 h-4" /> Mark All Present
                            </Button>
                            {dailySession && dailySession.courseId === courseItem.id && !dailySession.isFinalized && (
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="gap-2"
                                onClick={() => resetSessionMutation.mutate(dailySession.id)}
                                disabled={resetSessionMutation.isPending}
                                data-testid="button-reset-session"
                              >
                                <RefreshCw className="w-4 h-4" /> Reset
                              </Button>
                            )}
                          </div>

                          {loadingStudents ? (
                            <div className="text-center py-8 text-muted-foreground">
                              <RefreshCw className="w-6 h-6 mx-auto mb-2 animate-spin" />
                              Loading students...
                            </div>
                          ) : attendees.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                              <Users className="w-12 h-12 mx-auto mb-4 opacity-40" />
                              <p>No students enrolled in this course</p>
                            </div>
                          ) : (
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Student</TableHead>
                                  {/* Show Round columns only after finalization */}
                                  {dailySession?.isFinalized && submittedRounds.map((round) => (
                                    <TableHead key={round.id} className="text-center">
                                      Round {round.roundNumber}
                                    </TableHead>
                                  ))}
                                  <TableHead>Status</TableHead>
                                  {/* Hide Attending and Actions columns after all rounds submitted but not finalized */}
                                  {!((dailySession?.currentRound || 1) > (dailySession?.maxRounds || 3) && !dailySession?.isFinalized) && (
                                    <>
                                      <TableHead>Attending</TableHead>
                                      <TableHead className="text-right">Actions</TableHead>
                                    </>
                                  )}
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {attendees.map((student) => {
                                  // Determine if all rounds are complete (ready for finalization)
                                  const allRoundsComplete = (dailySession?.currentRound || 1) > (dailySession?.maxRounds || 3);
                                  
                                  return (
                                  <TableRow key={student.id} data-testid={`row-student-${student.id}`}>
                                    <TableCell className="font-medium">
                                      <div className="flex items-center gap-3">
                                        {student.avatar ? (
                                          <img src={student.avatar} className="w-8 h-8 rounded-full" alt={student.name} />
                                        ) : (
                                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                                            <span className="text-xs font-medium text-primary">
                                              {student.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                                            </span>
                                          </div>
                                        )}
                                        <span className="text-sm">{student.name}</span>
                                      </div>
                                    </TableCell>
                                    {/* Round columns showing submitted attendance - only after finalization */}
                                    {dailySession?.isFinalized && submittedRounds.map((round) => {
                                      const roundData = roundAttendanceData[round.roundNumber.toString()];
                                      const status = roundData?.[student.id];
                                      return (
                                        <TableCell key={round.id} className="text-center">
                                          {status ? (
                                            <span className={cn(
                                              "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium",
                                              status === 'present' && "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
                                              status === 'absent' && "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
                                            )}>
                                              {status === 'present' ? (
                                                <><CheckCircle2 className="w-3 h-3" /> P</>
                                              ) : (
                                                <><XCircle className="w-3 h-3" /> A</>
                                              )}
                                            </span>
                                          ) : (
                                            <span className="text-gray-400">—</span>
                                          )}
                                        </TableCell>
                                      );
                                    })}
                                    <TableCell>
                                      {/* Show "Final" status when all rounds complete but not finalized yet */}
                                      {allRoundsComplete && !dailySession?.isFinalized ? (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                                          <CheckCircle2 className="w-3 h-3" /> Final
                                        </span>
                                      ) : (
                                        <span className={cn(
                                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium capitalize",
                                          student.status === 'present' && "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
                                          student.status === 'absent' && "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
                                          student.status === 'pending' && "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400",
                                        )}>
                                          {dailySession?.isFinalized ? 'Completed' : student.status}
                                        </span>
                                      )}
                                    </TableCell>
                                    {/* Hide Attending and Actions cells after all rounds submitted but not finalized */}
                                    {!(allRoundsComplete && !dailySession?.isFinalized) && (
                                      <>
                                        <TableCell>
                                          <span className={cn(
                                            "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium",
                                            student.studentIntent === 'attending' && "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
                                            student.studentIntent === 'not_attending' && "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
                                            student.studentIntent === 'undecided' && "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
                                          )}>
                                            {student.studentIntent === 'attending' ? 'Yes' : 
                                             student.studentIntent === 'not_attending' ? 'Maybe Not' : '—'}
                                          </span>
                                        </TableCell>
                                        <TableCell className="text-right">
                                          <div className="flex items-center justify-end gap-1">
                                            <Button 
                                              size="sm" 
                                              variant={student.status === 'present' ? 'default' : 'ghost'}
                                              className={cn(
                                                "h-7 w-7 p-0",
                                                student.status === 'present' 
                                                  ? "bg-green-600 hover:bg-green-700 text-white" 
                                                  : "hover:bg-green-100 hover:text-green-600",
                                                dailySession?.isFinalized && "opacity-50 cursor-not-allowed"
                                              )}
                                              onClick={() => handleMarkAttendance(student.id, 'present')}
                                              disabled={dailySession?.isFinalized}
                                              data-testid={`button-present-${student.id}`}
                                            >
                                              <CheckCircle2 className="w-4 h-4" />
                                            </Button>
                                            <Button 
                                              size="sm" 
                                              variant={student.status === 'absent' ? 'default' : 'ghost'}
                                              className={cn(
                                                "h-7 w-7 p-0",
                                                student.status === 'absent' 
                                                  ? "bg-red-600 hover:bg-red-700 text-white" 
                                                  : "hover:bg-red-100 hover:text-red-600",
                                                dailySession?.isFinalized && "opacity-50 cursor-not-allowed"
                                              )}
                                              onClick={() => handleMarkAttendance(student.id, 'absent')}
                                              disabled={dailySession?.isFinalized}
                                              data-testid={`button-absent-${student.id}`}
                                            >
                                              <XCircle className="w-4 h-4" />
                                            </Button>
                                          </div>
                                        </TableCell>
                                      </>
                                    )}
                                  </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          )}
                          
                          {/* Submit Button - only show when session exists, not finalized, and rounds remaining */}
                          {dailySession && dailySession.courseId === courseItem.id && !dailySession.isFinalized && attendees.length > 0 && (dailySession.currentRound || 1) <= (dailySession.maxRounds || 3) && (
                            <div className="mt-6 flex justify-center">
                              <Button 
                                size="lg"
                                className="gap-2 bg-blue-600 hover:bg-blue-700 text-white px-8"
                                onClick={() => {
                                  submitRoundMutation.mutate({
                                    sessionId: dailySession.id,
                                    presentCount: stats.present,
                                    absentCount: stats.absent,
                                    currentRoundData: attendanceRecords,
                                  });
                                }}
                                disabled={submitRoundMutation.isPending}
                                data-testid="button-submit-round"
                              >
                                {submitRoundMutation.isPending ? (
                                  <><RefreshCw className="w-4 h-4 animate-spin" /> Submitting...</>
                                ) : (
                                  <>
                                    <Save className="w-4 h-4" /> 
                                    Submit Round {dailySession.currentRound || 1}
                                  </>
                                )}
                              </Button>
                            </div>
                          )}
                          
                          {/* Show Finalize button after all rounds are submitted */}
                          {dailySession && dailySession.courseId === courseItem.id && !dailySession.isFinalized && (dailySession.currentRound || 1) > (dailySession.maxRounds || 3) && (
                            <div className="mt-6 flex flex-col items-center gap-3">
                              <p className="text-sm text-muted-foreground">All {dailySession.maxRounds || 3} rounds completed. Ready to finalize.</p>
                              <Button 
                                size="lg"
                                className="gap-2 bg-green-600 hover:bg-green-700 text-white px-8"
                                onClick={() => finalizeSessionMutation.mutate(dailySession.id)}
                                disabled={finalizeSessionMutation.isPending}
                                data-testid="button-finalize-after-rounds"
                              >
                                {finalizeSessionMutation.isPending ? (
                                  <><RefreshCw className="w-4 h-4 animate-spin" /> Finalizing...</>
                                ) : (
                                  <><CheckCircle2 className="w-4 h-4" /> Finalize Attendance</>
                                )}
                              </Button>
                            </div>
                          )}
                        </TabsContent>

                        <TabsContent value="qr" className="space-y-4 animate-in zoom-in-95 duration-300">
                          {!activeSession ? (
                            <div className="text-center py-8">
                              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                                <QrCode className="w-8 h-8 text-primary" />
                              </div>
                              <h3 className="text-lg font-bold mb-2">Start QR Attendance</h3>
                              <p className="text-sm text-muted-foreground mb-4">
                                Generate a QR code for students to scan
                              </p>
                              {sessionError && (
                                <div className="mb-4 p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-lg text-red-600 dark:text-red-400 text-xs flex items-center gap-2 max-w-xs mx-auto">
                                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                                  {sessionError}
                                </div>
                              )}
                              <Button 
                                className="gap-2"
                                onClick={handleStartSession}
                                disabled={sessionLoading}
                                data-testid="button-start-session"
                              >
                                {sessionLoading ? (
                                  <><RefreshCw className="w-4 h-4 animate-spin" /> Starting...</>
                                ) : (
                                  <><Play className="w-4 h-4" /> Start Session</>
                                )}
                              </Button>
                            </div>
                          ) : (
                            <div ref={qrContainerRef} className="flex flex-col items-center">
                              <div className="flex items-center gap-2 mb-3">
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                                </span>
                                <span className="text-xs font-medium text-green-600">Session Active</span>
                              </div>
                              <div className="bg-white p-3 rounded-xl shadow-inner border mb-3">
                                {qrCodeDataUrl ? (
                                  <img src={qrCodeDataUrl} alt="QR Code" className="w-48 h-48 rounded-lg" data-testid="img-qr-code" />
                                ) : (
                                  <div className="w-48 h-48 flex items-center justify-center bg-muted rounded-lg">
                                    <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
                                  </div>
                                )}
                              </div>
                              <div className={cn(
                                "flex items-center gap-2 px-3 py-1 rounded-full text-xs mb-4",
                                countdown <= 5 ? "bg-amber-100 text-amber-700" : "bg-muted text-muted-foreground"
                              )}>
                                <RefreshCw className={cn("w-3 h-3", countdown <= 5 && "animate-spin")} />
                                Refreshing in {countdown}s
                              </div>
                              <div className="flex gap-2">
                                <Button variant="outline" size="sm" className="gap-1" onClick={handleFullscreen}>
                                  <Maximize2 className="w-4 h-4" /> Fullscreen
                                </Button>
                                <Button variant="destructive" size="sm" className="gap-1" onClick={handleEndSession} disabled={closeSessionMutation.isPending}>
                                  <Square className="w-3 h-3" /> End
                                </Button>
                              </div>
                            </div>
                          )}
                        </TabsContent>

                        <TabsContent value="geo" className="animate-in zoom-in-95 duration-300">
                          <div className="text-center py-8">
                            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-blue-500/20 border-2 border-blue-500 animate-pulse flex items-center justify-center">
                              <MapPin className="w-8 h-8 text-blue-600" />
                            </div>
                            <h3 className="text-lg font-bold text-foreground">Geofence Mode</h3>
                            <p className="text-sm text-muted-foreground mt-1">
                              Automatically marks students present when they enter the classroom zone
                            </p>
                            <p className="text-xs text-muted-foreground mt-2">
                              Radius: 50 meters around {course?.room || 'classroom'}
                            </p>
                          </div>
                        </TabsContent>
                      </Tabs>
                    </CardContent>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
