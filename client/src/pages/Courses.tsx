import { useState, useMemo } from 'react';
import { useLocation } from 'wouter';
import { useStore } from '@/lib/store';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter,
  DialogClose
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { 
  BookOpen, 
  Plus, 
  Clock, 
  User,
  Users,
  Building2,
  MapPin,
  Calendar,
  Search,
  Loader2,
  Edit,
  Trash2,
  GraduationCap,
  AlertCircle,
  X,
  Check,
  ExternalLink
} from 'lucide-react';

interface CourseFaculty {
  id: string;
  facultyId: string;
  name: string;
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
  createdAt: string;
  updatedAt: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  roles: string[];
  dept?: string | null;
}

interface Department {
  id: string;
  name: string;
  code: string;
}

const SEMESTERS = [
  'Spring 2024',
  'Summer 2024', 
  'Fall 2024',
  'Spring 2025',
  'Summer 2025',
  'Fall 2025',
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
  if (!schedule) return { days: [], startTime: '9:00 AM', endTime: '10:00 AM' };
  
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

const getCurrentSemester = () => {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  
  if (month >= 0 && month <= 4) return `Spring ${year}`;
  if (month >= 5 && month <= 7) return `Summer ${year}`;
  return `Fall ${year}`;
};

export default function CoursesPage() {
  const [, navigate] = useLocation();
  const { currentUser, currentRole } = useStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [semesterFilter, setSemesterFilter] = useState<string>('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Course | null>(null);
  
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    facultyIds: [] as string[],
    selectedDays: [] as string[],
    startTime: '9:00 AM',
    endTime: '10:00 AM',
    room: '',
    building: '',
    semester: getCurrentSemester(),
    maxStudents: 30,
  });

  const isDeptAdmin = currentRole === 'dept_admin';
  const isFaculty = currentRole === 'faculty';
  const isStudent = currentRole === 'student';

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

  const { data: courses = [], isLoading: coursesLoading } = useQuery<Course[]>({
    queryKey: ['courses', currentRole, userDepartment?.id, isFaculty ? currentUser?.id : null],
    queryFn: async () => {
      let url = '/api/courses';
      if (isDeptAdmin && userDepartment) {
        url = `/api/courses?departmentId=${userDepartment.id}`;
      } else if (isFaculty && currentUser) {
        url = `/api/courses?facultyId=${currentUser.id}`;
      }
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch courses');
      return res.json();
    },
    enabled: !!currentRole && (isDeptAdmin ? !!userDepartment : true),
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

  const { data: allUsers = [] } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await fetch('/api/users');
      if (!res.ok) throw new Error('Failed to fetch users');
      return res.json();
    },
  });

  const createCourseMutation = useMutation({
    mutationFn: async (data: Partial<Course>) => {
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          departmentId: userDepartment?.id,
        }),
      });
      if (!res.ok) throw new Error('Failed to create course');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      setIsCreateOpen(false);
      resetForm();
      toast({
        title: "Course Created",
        description: "The course has been created successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create course. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateCourseMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Course> }) => {
      const res = await fetch(`/api/courses/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to update course');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      setEditingCourse(null);
      resetForm();
      toast({
        title: "Course Updated",
        description: "The course has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update course. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteCourseMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/courses/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete course');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      setDeleteConfirm(null);
      toast({
        title: "Course Deleted",
        description: "The course has been deleted successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete course. Please try again.",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      code: '',
      name: '',
      facultyIds: [],
      selectedDays: [],
      startTime: '9:00 AM',
      endTime: '10:00 AM',
      room: '',
      building: '',
      semester: getCurrentSemester(),
      maxStudents: 30,
    });
  };

  const openEditDialog = (course: Course) => {
    setEditingCourse(course);
    const parsed = parseSchedule(course.schedule);
    setFormData({
      code: course.code,
      name: course.name,
      facultyIds: (course.faculty || []).map(f => f.facultyId),
      selectedDays: parsed.days,
      startTime: parsed.startTime,
      endTime: parsed.endTime,
      room: course.room || '',
      building: course.building || '',
      semester: course.semester || getCurrentSemester(),
      maxStudents: course.maxStudents || 30,
    });
  };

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

  const handleSubmit = () => {
    const facultyIds = formData.facultyIds || [];
    if (!formData.code || !formData.name || facultyIds.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields and select at least one faculty member.",
        variant: "destructive",
      });
      return;
    }

    const schedule = formatSchedule(formData.selectedDays, formData.startTime, formData.endTime);

    const courseData = {
      code: formData.code,
      name: formData.name,
      facultyIds: facultyIds,
      schedule: schedule || null,
      room: formData.room || null,
      building: formData.building || null,
      semester: formData.semester,
      maxStudents: formData.maxStudents,
    };

    if (editingCourse) {
      updateCourseMutation.mutate({ id: editingCourse.id, data: courseData });
    } else {
      createCourseMutation.mutate(courseData);
    }
  };

  const getFacultyName = (facultyId: string) => {
    const faculty = allUsers.find(u => u.id === facultyId);
    return faculty?.name || 'Unknown Faculty';
  };

  const filteredCourses = useMemo(() => {
    return courses.filter(course => {
      const matchesSearch = 
        course.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.code.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesSemester = semesterFilter === 'all' || course.semester === semesterFilter;
      return matchesSearch && matchesSemester;
    });
  }, [courses, searchQuery, semesterFilter]);

  const uniqueSemesters = useMemo(() => {
    const semesters = new Set(courses.map(c => c.semester).filter(Boolean));
    return Array.from(semesters) as string[];
  }, [courses]);

  const coursesBySemester = useMemo(() => {
    const grouped: Record<string, Course[]> = {};
    filteredCourses.forEach(course => {
      const sem = course.semester || 'Unassigned';
      if (!grouped[sem]) grouped[sem] = [];
      grouped[sem].push(course);
    });
    return grouped;
  }, [filteredCourses]);

  if (coursesLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const isFormDialogOpen = isCreateOpen || !!editingCourse;
  const isEditMode = !!editingCourse;

  const handleDialogClose = (open: boolean) => {
    if (!open) {
      if (editingCourse) {
        setEditingCourse(null);
      } else {
        setIsCreateOpen(false);
      }
      resetForm();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-heading font-bold">Courses</h1>
          <p className="text-muted-foreground">
            {isDeptAdmin 
              ? `Manage courses for ${userDepartment?.name || 'your department'}`
              : isFaculty 
                ? 'View and manage your assigned courses'
                : 'Browse available courses'
            }
          </p>
        </div>
        
        {isDeptAdmin && (
          <Button onClick={() => setIsCreateOpen(true)} data-testid="button-create-course">
            <Plus className="w-4 h-4 mr-2" />
            Create Course
          </Button>
        )}
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row gap-4 justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search courses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-courses"
              />
            </div>
            <Select value={semesterFilter} onValueChange={setSemesterFilter}>
              <SelectTrigger className="w-[180px]" data-testid="select-semester-filter">
                <SelectValue placeholder="Filter by semester" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Semesters</SelectItem>
                {uniqueSemesters.map(sem => (
                  <SelectItem key={sem} value={sem}>{sem}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {filteredCourses.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <BookOpen className="w-12 h-12 text-muted-foreground/40 mb-4" />
              <h3 className="font-semibold text-lg mb-1">No Courses Found</h3>
              <p className="text-sm text-muted-foreground">
                {searchQuery || semesterFilter !== 'all'
                  ? 'No courses match your search criteria'
                  : isDeptAdmin 
                    ? 'Create your first course to get started'
                    : 'No courses available at the moment'
                }
              </p>
              {isDeptAdmin && !searchQuery && semesterFilter === 'all' && (
                <Button 
                  className="mt-4" 
                  onClick={() => setIsCreateOpen(true)}
                  data-testid="button-create-first-course"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create Course
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-8">
              {Object.entries(coursesBySemester).map(([semester, semesterCourses]) => (
                <div key={semester}>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    {semester} ({semesterCourses.length} course{semesterCourses.length !== 1 ? 's' : ''})
                  </h3>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {semesterCourses.map(course => (
                      <Card 
                        key={course.id} 
                        className="hover:shadow-md transition-shadow"
                        data-testid={`card-course-${course.id}`}
                      >
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <Badge variant="secondary" className="mb-2">
                                {course.code}
                              </Badge>
                              <h4 className="font-semibold text-base">{course.name}</h4>
                            </div>
                            {isDeptAdmin && (
                              <div className="flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => openEditDialog(course)}
                                  data-testid={`button-edit-course-${course.id}`}
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-destructive hover:text-destructive"
                                  onClick={() => setDeleteConfirm(course)}
                                  data-testid={`button-delete-course-${course.id}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            )}
                          </div>
                          
                          <div className="space-y-2 text-sm text-muted-foreground">
                            <div className="flex items-start gap-2">
                              <Users className="w-4 h-4 mt-0.5 flex-shrink-0" />
                              <div className="flex flex-wrap gap-1">
                                {course.faculty.length === 0 ? (
                                  <span className="text-muted-foreground/50">No faculty assigned</span>
                                ) : (
                                  course.faculty.map((f, idx) => (
                                    <Badge 
                                      key={f.id} 
                                      variant={f.isPrimary ? "default" : "outline"}
                                      className="text-xs"
                                    >
                                      {f.name}
                                    </Badge>
                                  ))
                                )}
                              </div>
                            </div>
                            {course.schedule && (
                              <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4" />
                                <span>{course.schedule}</span>
                              </div>
                            )}
                            {(course.room || course.building) && (
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4" />
                                <span>
                                  {[course.room, course.building].filter(Boolean).join(', ')}
                                </span>
                              </div>
                            )}
                            {course.maxStudents && (
                              <div className="flex items-center gap-2">
                                <Users className="w-4 h-4" />
                                <span>Max {course.maxStudents} students</span>
                              </div>
                            )}
                          </div>
                          
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full mt-4"
                            onClick={() => navigate(`/courses/${course.id}`)}
                            data-testid={`button-view-course-${course.id}`}
                          >
                            <ExternalLink className="w-4 h-4 mr-2" />
                            {isDeptAdmin ? 'Manage Course' : 'View Details'}
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isFormDialogOpen} onOpenChange={handleDialogClose}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{isEditMode ? 'Edit Course' : 'Create New Course'}</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="code">Course Code *</Label>
                <Input
                  id="code"
                  value={formData.code}
                  onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value }))}
                  placeholder="CS101"
                  data-testid="input-course-code"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="semester">Semester *</Label>
                <Select
                  value={formData.semester}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, semester: value }))}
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
                placeholder="Introduction to Computer Science"
                data-testid="input-course-name"
              />
            </div>

            <div className="space-y-2">
              <Label>Assigned Faculty * <span className="text-xs text-muted-foreground">(Select one or more)</span></Label>
              {(formData.facultyIds?.length || 0) > 0 && (
                <div className="flex flex-wrap gap-1 mb-2">
                  {(formData.facultyIds || []).map(fId => {
                    const faculty = facultyList.find(f => f.id === fId);
                    return faculty ? (
                      <Badge key={fId} variant="secondary" className="flex items-center gap-1">
                        {faculty.name}
                        <button 
                          type="button"
                          onClick={() => toggleFaculty(fId)}
                          className="ml-1 hover:text-destructive"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ) : null;
                  })}
                </div>
              )}
              <div className="border rounded-md max-h-40 overflow-y-auto" data-testid="faculty-list">
                {facultyList.length === 0 ? (
                  <div className="p-3 text-sm text-muted-foreground text-center">
                    No faculty members in this department
                  </div>
                ) : (
                  facultyList.map(faculty => (
                    <div 
                      key={faculty.id}
                      className={cn(
                        "flex items-center gap-3 p-2 hover:bg-accent cursor-pointer transition-colors",
                        (formData.facultyIds || []).includes(faculty.id) && "bg-accent"
                      )}
                      onClick={() => toggleFaculty(faculty.id)}
                      data-testid={`faculty-option-${faculty.id}`}
                    >
                      <Checkbox 
                        checked={(formData.facultyIds || []).includes(faculty.id)}
                        onCheckedChange={() => toggleFaculty(faculty.id)}
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{faculty.name}</p>
                        <p className="text-xs text-muted-foreground">{faculty.email}</p>
                      </div>
                      {(formData.facultyIds || [])[0] === faculty.id && (
                        <Badge variant="outline" className="text-xs">Primary</Badge>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-3">
              <Label>Schedule</Label>
              <div className="space-y-3">
                <div className="flex gap-2">
                  {DAYS.map(day => (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => toggleDay(day.id)}
                      className={cn(
                        "flex-1 py-2 px-3 text-sm font-medium rounded-md border transition-colors",
                        formData.selectedDays.includes(day.id)
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background hover:bg-accent border-input"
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

            <div className="space-y-2">
              <Label htmlFor="maxStudents">Max Students</Label>
              <Input
                id="maxStudents"
                type="number"
                value={formData.maxStudents}
                onChange={(e) => setFormData(prev => ({ ...prev, maxStudents: parseInt(e.target.value) || 30 }))}
                data-testid="input-max-students"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="room">Room</Label>
                <Input
                  id="room"
                  value={formData.room}
                  onChange={(e) => setFormData(prev => ({ ...prev, room: e.target.value }))}
                  placeholder="Room 101"
                  data-testid="input-room"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="building">Building</Label>
                <Input
                  id="building"
                  value={formData.building}
                  onChange={(e) => setFormData(prev => ({ ...prev, building: e.target.value }))}
                  placeholder="Science Building"
                  data-testid="input-building"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" data-testid="button-cancel">Cancel</Button>
            </DialogClose>
            <Button 
              onClick={handleSubmit}
              disabled={createCourseMutation.isPending || updateCourseMutation.isPending}
              data-testid="button-submit-course"
            >
              {(createCourseMutation.isPending || updateCourseMutation.isPending) && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              {isEditMode ? 'Update Course' : 'Create Course'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-destructive" />
              Delete Course
            </DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            Are you sure you want to delete <strong>{deleteConfirm?.name}</strong> ({deleteConfirm?.code})?
            This action cannot be undone.
          </p>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" data-testid="button-cancel-delete">Cancel</Button>
            </DialogClose>
            <Button 
              variant="destructive"
              onClick={() => deleteConfirm && deleteCourseMutation.mutate(deleteConfirm.id)}
              disabled={deleteCourseMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteCourseMutation.isPending && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              Delete Course
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
