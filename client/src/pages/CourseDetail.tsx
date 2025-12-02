import { useState, useMemo } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { 
  ArrowLeft, 
  Save, 
  Loader2, 
  Users, 
  GraduationCap,
  UserPlus,
  UserMinus,
  BookOpen,
  Calendar,
  MapPin,
  Clock,
  Search,
  Mail,
  Phone
} from 'lucide-react';

interface CourseFaculty {
  id: string;
  facultyId: string;
  name: string;
  email: string;
  phone: string | null;
  title: string | null;
  isPrimary: boolean;
}

interface Course {
  id: string;
  code: string;
  name: string;
  departmentId?: string | null;
  schedule?: string | null;
  room?: string | null;
  building?: string | null;
  semester?: string | null;
  maxStudents?: number | null;
  faculty: CourseFaculty[];
}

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

const SEMESTERS = [
  'Spring 2024', 'Summer 2024', 'Fall 2024',
  'Spring 2025', 'Summer 2025', 'Fall 2025',
  'Spring 2026',
];

const DAYS = [
  { id: 'M', label: 'Mon' },
  { id: 'T', label: 'Tue' },
  { id: 'W', label: 'Wed' },
  { id: 'TH', label: 'Thu' },
  { id: 'F', label: 'Fri' },
];

const TIME_OPTIONS = [
  '8:00 AM', '8:30 AM', '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM',
  '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM',
  '2:00 PM', '2:30 PM', '3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM',
  '5:00 PM', '5:30 PM', '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM',
];

const parseSchedule = (schedule: string | null | undefined) => {
  if (!schedule) return { days: [] as string[], startTime: '9:00 AM', endTime: '10:00 AM' };
  
  const daysMatch = schedule.match(/^([MTWTHF/]+)/);
  const timeMatch = schedule.match(/(\d{1,2}:\d{2}\s*(?:AM|PM))\s*-\s*(\d{1,2}:\d{2}\s*(?:AM|PM))/i);
  
  let days: string[] = [];
  if (daysMatch) {
    const dayStr = daysMatch[1];
    if (dayStr.includes('TH')) days.push('TH');
    if (dayStr.includes('M') && !dayStr.includes('AM')) days.push('M');
    if (dayStr.includes('T') && !dayStr.includes('TH')) days.push('T');
    if (dayStr.includes('W')) days.push('W');
    if (dayStr.includes('F')) days.push('F');
  }
  
  return {
    days,
    startTime: timeMatch ? timeMatch[1].trim() : '9:00 AM',
    endTime: timeMatch ? timeMatch[2].trim() : '10:00 AM',
  };
};

const formatSchedule = (days: string[], startTime: string, endTime: string) => {
  if (days.length === 0) return '';
  const sortedDays = ['M', 'T', 'W', 'TH', 'F'].filter(d => days.includes(d));
  return `${sortedDays.join('/')} ${startTime} - ${endTime}`;
};

export default function CourseDetailPage() {
  const { id: courseId } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { currentUser, currentRole } = useStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [studentSearch, setStudentSearch] = useState('');
  const [enrolledSearch, setEnrolledSearch] = useState('');

  const isDeptAdmin = currentRole === 'dept_admin';

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await fetch('/api/departments');
      if (!res.ok) throw new Error('Failed to fetch departments');
      return res.json();
    },
  });

  const userDepartment = useMemo(() => {
    if (!currentUser?.dept) return null;
    return departments.find(d => d.code === currentUser.dept || d.name === currentUser.dept);
  }, [currentUser?.dept, departments]);

  const { data: course, isLoading: courseLoading } = useQuery<Course>({
    queryKey: ['course', courseId],
    queryFn: async () => {
      const res = await fetch(`/api/courses/${courseId}`);
      if (!res.ok) throw new Error('Failed to fetch course');
      return res.json();
    },
    enabled: !!courseId,
  });

  const { data: facultyList = [] } = useQuery<User[]>({
    queryKey: ['department-faculty', userDepartment?.id],
    queryFn: async () => {
      if (!userDepartment) return [];
      const res = await fetch(`/api/departments/${userDepartment.id}/faculty`);
      if (!res.ok) throw new Error('Failed to fetch faculty');
      return res.json();
    },
    enabled: isDeptAdmin && !!userDepartment,
  });

  const { data: departmentStudents = [] } = useQuery<User[]>({
    queryKey: ['department-students', userDepartment?.id],
    queryFn: async () => {
      if (!userDepartment) return [];
      const res = await fetch(`/api/departments/${userDepartment.id}/students`);
      if (!res.ok) throw new Error('Failed to fetch students');
      return res.json();
    },
    enabled: isDeptAdmin && !!userDepartment,
  });

  const { data: enrolledStudents = [] } = useQuery<User[]>({
    queryKey: ['course-enrollments', courseId],
    queryFn: async () => {
      const res = await fetch(`/api/courses/${courseId}/enrollments`);
      if (!res.ok) throw new Error('Failed to fetch enrollments');
      return res.json();
    },
    enabled: !!courseId,
  });

  const parsed = useMemo(() => parseSchedule(course?.schedule), [course?.schedule]);

  const [formData, setFormData] = useState({
    code: '',
    name: '',
    facultyIds: [] as string[],
    selectedDays: [] as string[],
    startTime: '9:00 AM',
    endTime: '10:00 AM',
    room: '',
    building: '',
    semester: '',
    maxStudents: 30,
  });

  const [hasLoaded, setHasLoaded] = useState(false);

  useMemo(() => {
    if (course && !hasLoaded) {
      setFormData({
        code: course.code,
        name: course.name,
        facultyIds: (course.faculty || []).map(f => f.facultyId),
        selectedDays: parsed.days,
        startTime: parsed.startTime,
        endTime: parsed.endTime,
        room: course.room || '',
        building: course.building || '',
        semester: course.semester || '',
        maxStudents: course.maxStudents || 30,
      });
      setHasLoaded(true);
    }
  }, [course, parsed, hasLoaded]);

  const updateCourseMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(`/api/courses/${courseId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to update course');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course', courseId] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      toast({ title: "Course Updated", description: "Course details have been saved successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update course.", variant: "destructive" });
    },
  });

  const enrollMutation = useMutation({
    mutationFn: async (studentId: string) => {
      const res = await fetch(`/api/courses/${courseId}/enrollments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId }),
      });
      if (!res.ok) throw new Error('Failed to enroll student');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-enrollments', courseId] });
      toast({ title: "Student Enrolled", description: "Student has been added to the course." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to enroll student.", variant: "destructive" });
    },
  });

  const unenrollMutation = useMutation({
    mutationFn: async (studentId: string) => {
      const res = await fetch(`/api/courses/${courseId}/enrollments/${studentId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to unenroll student');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-enrollments', courseId] });
      toast({ title: "Student Removed", description: "Student has been removed from the course." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to remove student.", variant: "destructive" });
    },
  });

  const toggleDay = (dayId: string) => {
    setFormData(prev => ({
      ...prev,
      selectedDays: prev.selectedDays.includes(dayId)
        ? prev.selectedDays.filter(d => d !== dayId)
        : [...prev.selectedDays, dayId],
    }));
  };

  const toggleFaculty = (facultyId: string) => {
    setFormData(prev => {
      const currentFacultyIds = prev.facultyIds || [];
      const newFacultyIds = currentFacultyIds.includes(facultyId)
        ? currentFacultyIds.filter(id => id !== facultyId)
        : [...currentFacultyIds, facultyId];
      return { ...prev, facultyIds: newFacultyIds };
    });
  };

  const handleSave = () => {
    const facultyIds = formData.facultyIds || [];
    if (!formData.code || !formData.name) {
      toast({
        title: "Validation Error",
        description: "Course code and name are required.",
        variant: "destructive",
      });
      return;
    }

    const schedule = formatSchedule(formData.selectedDays, formData.startTime, formData.endTime);

    updateCourseMutation.mutate({
      code: formData.code,
      name: formData.name,
      facultyIds: facultyIds,
      schedule: schedule || null,
      room: formData.room || null,
      building: formData.building || null,
      semester: formData.semester || null,
      maxStudents: formData.maxStudents,
    });
  };

  const enrolledStudentIds = new Set(enrolledStudents.map(s => s.id));
  
  const availableStudents = useMemo(() => {
    return departmentStudents.filter(s => !enrolledStudentIds.has(s.id));
  }, [departmentStudents, enrolledStudentIds]);

  const filteredAvailable = useMemo(() => {
    if (!studentSearch) return availableStudents;
    const search = studentSearch.toLowerCase();
    return availableStudents.filter(s => 
      s.name.toLowerCase().includes(search) || 
      s.email.toLowerCase().includes(search)
    );
  }, [availableStudents, studentSearch]);

  const filteredEnrolled = useMemo(() => {
    if (!enrolledSearch) return enrolledStudents;
    const search = enrolledSearch.toLowerCase();
    return enrolledStudents.filter(s => 
      s.name.toLowerCase().includes(search) || 
      s.email.toLowerCase().includes(search)
    );
  }, [enrolledStudents, enrolledSearch]);

  if (courseLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold">Course not found</h2>
        <Button onClick={() => navigate('/courses')} className="mt-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Courses
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/courses')} data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <Badge variant="secondary" className="text-sm">{course.code}</Badge>
              <h1 className="text-2xl font-heading font-bold">{course.name}</h1>
            </div>
            <p className="text-muted-foreground mt-1">
              {course.semester || 'No semester assigned'} • {enrolledStudents.length} students enrolled
            </p>
          </div>
        </div>
        
        {isDeptAdmin && (
          <Button 
            onClick={handleSave} 
            disabled={updateCourseMutation.isPending}
            data-testid="button-save-course"
          >
            {updateCourseMutation.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Save Changes
          </Button>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                Course Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="code">Course Code *</Label>
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value }))}
                    disabled={!isDeptAdmin}
                    data-testid="input-course-code"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="semester">Semester</Label>
                  <Select
                    value={formData.semester}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, semester: value }))}
                    disabled={!isDeptAdmin}
                  >
                    <SelectTrigger data-testid="select-semester">
                      <SelectValue placeholder="Select semester" />
                    </SelectTrigger>
                    <SelectContent>
                      {SEMESTERS.map(sem => (
                        <SelectItem key={sem} value={sem}>{sem}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Course Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  disabled={!isDeptAdmin}
                  data-testid="input-course-name"
                />
              </div>

              <div className="space-y-3">
                <Label>Schedule</Label>
                <div className="space-y-3">
                  <div className="flex gap-2">
                    {DAYS.map(day => (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() => isDeptAdmin && toggleDay(day.id)}
                        disabled={!isDeptAdmin}
                        className={cn(
                          "flex-1 py-2 px-3 text-sm font-medium rounded-md border transition-colors",
                          formData.selectedDays.includes(day.id)
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background hover:bg-accent border-input",
                          !isDeptAdmin && "opacity-60 cursor-not-allowed"
                        )}
                        data-testid={`day-${day.id}`}
                      >
                        {day.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">Start Time</Label>
                      <Select
                        value={formData.startTime}
                        onValueChange={(value) => setFormData(prev => ({ ...prev, startTime: value }))}
                        disabled={!isDeptAdmin}
                      >
                        <SelectTrigger data-testid="select-start-time">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TIME_OPTIONS.map(time => (
                            <SelectItem key={time} value={time}>{time}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">End Time</Label>
                      <Select
                        value={formData.endTime}
                        onValueChange={(value) => setFormData(prev => ({ ...prev, endTime: value }))}
                        disabled={!isDeptAdmin}
                      >
                        <SelectTrigger data-testid="select-end-time">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TIME_OPTIONS.map(time => (
                            <SelectItem key={time} value={time}>{time}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="room">Room</Label>
                  <Input
                    id="room"
                    value={formData.room}
                    onChange={(e) => setFormData(prev => ({ ...prev, room: e.target.value }))}
                    disabled={!isDeptAdmin}
                    data-testid="input-room"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="building">Building</Label>
                  <Input
                    id="building"
                    value={formData.building}
                    onChange={(e) => setFormData(prev => ({ ...prev, building: e.target.value }))}
                    disabled={!isDeptAdmin}
                    data-testid="input-building"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxStudents">Max Students</Label>
                <Input
                  id="maxStudents"
                  type="number"
                  value={formData.maxStudents}
                  onChange={(e) => setFormData(prev => ({ ...prev, maxStudents: parseInt(e.target.value) || 30 }))}
                  disabled={!isDeptAdmin}
                  data-testid="input-max-students"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Assigned Faculty
              </CardTitle>
              <CardDescription>
                {isDeptAdmin ? 'Select faculty members who will teach this course' : 'Faculty members teaching this course'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isDeptAdmin ? (
                <>
                  {(formData.facultyIds?.length || 0) > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {(formData.facultyIds || []).map(fId => {
                        const faculty = facultyList.find(f => f.id === fId);
                        return faculty ? (
                          <Badge key={fId} variant="secondary" className="py-1.5">
                            {faculty.name}
                            {formData.facultyIds[0] === fId && (
                              <span className="ml-1 text-xs text-primary">(Primary)</span>
                            )}
                          </Badge>
                        ) : null;
                      })}
                    </div>
                  )}
                  <ScrollArea className="h-48">
                    <div className="space-y-1">
                      {facultyList.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-4">
                          No faculty members available
                        </p>
                      ) : (
                        facultyList.map(faculty => (
                          <div
                            key={faculty.id}
                            className={cn(
                              "flex items-center gap-3 p-2 rounded-md hover:bg-accent cursor-pointer transition-colors",
                              (formData.facultyIds || []).includes(faculty.id) && "bg-accent"
                            )}
                            onClick={() => toggleFaculty(faculty.id)}
                            data-testid={`faculty-${faculty.id}`}
                          >
                            <Checkbox 
                              checked={(formData.facultyIds || []).includes(faculty.id)}
                            />
                            <div className="flex-1">
                              <p className="text-sm font-medium">{faculty.name}</p>
                              <p className="text-xs text-muted-foreground">{faculty.title || faculty.email}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </ScrollArea>
                </>
              ) : (
                <div className="space-y-3">
                  {(course?.faculty || []).length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No faculty assigned to this course
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {(course?.faculty || []).map((f) => (
                        <div 
                          key={f.id} 
                          className="p-3 border rounded-lg bg-muted/30"
                          data-testid={`faculty-card-${f.facultyId}`}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <span className="font-medium">{f.name}</span>
                            {f.isPrimary && (
                              <Badge variant="default" className="text-xs">Primary</Badge>
                            )}
                          </div>
                          {f.title && (
                            <p className="text-sm text-muted-foreground mb-2">{f.title}</p>
                          )}
                          <div className="flex flex-col gap-1.5 text-sm">
                            <a 
                              href={`mailto:${f.email}`} 
                              className="flex items-center gap-2 text-primary hover:underline"
                              data-testid={`faculty-email-${f.facultyId}`}
                            >
                              <Mail className="w-4 h-4" />
                              {f.email}
                            </a>
                            {f.phone && (
                              <a 
                                href={`tel:${f.phone}`} 
                                className="flex items-center gap-2 text-primary hover:underline"
                                data-testid={`faculty-phone-${f.facultyId}`}
                              >
                                <Phone className="w-4 h-4" />
                                {f.phone}
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5" />
              Student Enrollment
            </CardTitle>
            <CardDescription>
              {enrolledStudents.length} of {course.maxStudents || '∞'} students enrolled
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="enrolled" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="enrolled" data-testid="tab-enrolled">
                  Enrolled ({enrolledStudents.length})
                </TabsTrigger>
                <TabsTrigger value="available" data-testid="tab-available">
                  Available ({availableStudents.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="enrolled" className="mt-4">
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search enrolled students..."
                      value={enrolledSearch}
                      onChange={(e) => setEnrolledSearch(e.target.value)}
                      className="pl-9"
                      data-testid="input-search-enrolled"
                    />
                  </div>
                  <ScrollArea className="h-80">
                    {filteredEnrolled.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <GraduationCap className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p className="text-sm">No students enrolled yet</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {filteredEnrolled.map(student => (
                          <div
                            key={student.id}
                            className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                            data-testid={`enrolled-student-${student.id}`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                                <span className="text-sm font-medium text-primary">
                                  {student.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                                </span>
                              </div>
                              <div>
                                <p className="text-sm font-medium">{student.name}</p>
                                <p className="text-xs text-muted-foreground">{student.email}</p>
                              </div>
                            </div>
                            {isDeptAdmin && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => unenrollMutation.mutate(student.id)}
                                disabled={unenrollMutation.isPending}
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                data-testid={`button-unenroll-${student.id}`}
                              >
                                <UserMinus className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </div>
              </TabsContent>

              <TabsContent value="available" className="mt-4">
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search available students..."
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      className="pl-9"
                      data-testid="input-search-available"
                    />
                  </div>
                  <ScrollArea className="h-80">
                    {filteredAvailable.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <Users className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p className="text-sm">
                          {departmentStudents.length === 0 
                            ? "No students in department" 
                            : "All students are enrolled"}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {filteredAvailable.map(student => (
                          <div
                            key={student.id}
                            className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                            data-testid={`available-student-${student.id}`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center">
                                <span className="text-sm font-medium text-muted-foreground">
                                  {student.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                                </span>
                              </div>
                              <div>
                                <p className="text-sm font-medium">{student.name}</p>
                                <p className="text-xs text-muted-foreground">{student.email}</p>
                              </div>
                            </div>
                            {isDeptAdmin && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => enrollMutation.mutate(student.id)}
                                disabled={enrollMutation.isPending}
                                className="text-primary hover:text-primary hover:bg-primary/10"
                                data-testid={`button-enroll-${student.id}`}
                              >
                                <UserPlus className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
