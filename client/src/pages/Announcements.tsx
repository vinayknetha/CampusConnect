import { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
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
  Megaphone, 
  Info, 
  AlertTriangle, 
  AlertOctagon, 
  CheckCircle2, 
  Plus, 
  Clock, 
  User,
  Users,
  Building2,
  BookOpen,
  Filter,
  Search,
  Loader2,
  Target
} from 'lucide-react';
import { format } from 'date-fns';

type Severity = 'info' | 'urgent' | 'emergency' | 'action_required';
type TargetType = 'all' | 'role' | 'department' | 'course' | 'user';

interface AnnouncementTarget {
  id: string;
  announcementId: string;
  targetType: TargetType;
  targetRole?: string | null;
  targetDepartmentId?: string | null;
  targetCourseId?: string | null;
  targetUserId?: string | null;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  severity: Severity;
  createdBy: string;
  creatorName?: string;
  isActive: boolean;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
  targets: AnnouncementTarget[];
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
}

interface UserData {
  id: string;
  name: string;
  email: string;
  roles: string[];
}

const severityConfig: Record<Severity, { 
  label: string; 
  icon: typeof Info; 
  color: string;
  bgColor: string;
  borderColor: string;
}> = {
  info: { 
    label: 'Information', 
    icon: Info, 
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200'
  },
  urgent: { 
    label: 'Urgent', 
    icon: AlertTriangle, 
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200'
  },
  emergency: { 
    label: 'Emergency', 
    icon: AlertOctagon, 
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200'
  },
  action_required: { 
    label: 'Action Required', 
    icon: CheckCircle2, 
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200'
  },
};

const roleLabels: Record<string, string> = {
  student: 'Students',
  faculty: 'Faculty',
  dept_admin: 'Dept Admins',
  super_admin: 'Super Admins',
};

async function fetchAnnouncements(userId?: string, userRoles?: string[], userDept?: string): Promise<Announcement[]> {
  const params = new URLSearchParams();
  if (userId) params.append('userId', userId);
  if (userRoles) params.append('userRoles', userRoles.join(','));
  if (userDept) params.append('userDept', userDept);
  
  const url = `/api/announcements${params.toString() ? '?' + params.toString() : ''}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch announcements');
  }
  return response.json();
}

async function fetchDepartments(): Promise<Department[]> {
  const response = await fetch('/api/departments');
  if (!response.ok) return [];
  return response.json();
}

async function fetchCourses(): Promise<Course[]> {
  const response = await fetch('/api/courses');
  if (!response.ok) return [];
  return response.json();
}

async function fetchUsers(): Promise<UserData[]> {
  const response = await fetch('/api/users');
  if (!response.ok) return [];
  return response.json();
}

function getTargetDescription(targets: AnnouncementTarget[], departments: Department[], courses: Course[], users: UserData[]): string {
  if (targets.length === 0 || targets.some(t => t.targetType === 'all')) {
    return 'Everyone';
  }
  
  const descriptions: string[] = [];
  
  for (const target of targets) {
    switch (target.targetType) {
      case 'role':
        if (target.targetRole) {
          descriptions.push(roleLabels[target.targetRole] || target.targetRole);
        }
        break;
      case 'department':
        if (target.targetDepartmentId) {
          const dept = departments.find(d => d.id === target.targetDepartmentId);
          descriptions.push(dept?.name || 'Department');
        }
        break;
      case 'course':
        if (target.targetCourseId) {
          const course = courses.find(c => c.id === target.targetCourseId);
          descriptions.push(course?.code || 'Course');
        }
        break;
      case 'user':
        if (target.targetUserId) {
          const user = users.find(u => u.id === target.targetUserId);
          descriptions.push(user?.name || 'User');
        }
        break;
    }
  }
  
  return descriptions.length > 0 ? descriptions.join(', ') : 'Everyone';
}

function AnnouncementCard({ 
  announcement, 
  departments, 
  courses, 
  users 
}: { 
  announcement: Announcement;
  departments: Department[];
  courses: Course[];
  users: UserData[];
}) {
  const config = severityConfig[announcement.severity as Severity] || severityConfig.info;
  const Icon = config.icon;
  const targetDesc = getTargetDescription(announcement.targets, departments, courses, users);

  return (
    <Card 
      className={cn(
        "transition-all hover:shadow-md border-l-4",
        config.borderColor
      )}
      data-testid={`announcement-card-${announcement.id}`}
    >
      <CardContent className="pt-4">
        <div className="flex items-start gap-4">
          <div className={cn("p-2 rounded-lg", config.bgColor)}>
            <Icon className={cn("w-5 h-5", config.color)} />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h3 className="font-semibold text-foreground">{announcement.title}</h3>
              <Badge 
                variant="outline" 
                className={cn("text-xs", config.color, config.bgColor)}
              >
                {config.label}
              </Badge>
              <Badge variant="secondary" className="text-xs flex items-center gap-1">
                <Target className="w-3 h-3" />
                {targetDesc}
              </Badge>
            </div>
            
            <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
              {announcement.content}
            </p>
            
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <User className="w-3 h-3" />
                {announcement.creatorName || 'Unknown'}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {format(new Date(announcement.createdAt), 'MMM d, yyyy h:mm a')}
              </span>
              {announcement.expiresAt && (
                <span className="flex items-center gap-1 text-amber-600">
                  <AlertTriangle className="w-3 h-3" />
                  Expires {format(new Date(announcement.expiresAt), 'MMM d')}
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AnnouncementsPage() {
  const { currentRole, currentUser } = useStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    severity: 'info' as Severity,
  });
  
  // Targeting state
  const [targetAll, setTargetAll] = useState(true);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

  const canCreate = currentRole === 'super_admin' || currentRole === 'dept_admin' || currentRole === 'faculty';
  const isDeptAdmin = currentRole === 'dept_admin';
  const isSuperAdmin = currentRole === 'super_admin';

  // Fetch announcements scoped to user
  const { data: announcements = [], isLoading, error } = useQuery({
    queryKey: ['announcements', currentUser?.id, currentUser?.roles, currentUser?.dept],
    queryFn: () => fetchAnnouncements(currentUser?.id, currentUser?.roles, currentUser?.dept),
  });

  // Fetch departments, courses, and users for targeting
  const { data: departments = [] } = useQuery({
    queryKey: ['departments'],
    queryFn: fetchDepartments,
  });

  const { data: courses = [] } = useQuery({
    queryKey: ['courses'],
    queryFn: fetchCourses,
  });

  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
  });

  const createMutation = useMutation({
    mutationFn: async (data: {
      announcement: {
        title: string;
        content: string;
        severity: Severity;
        createdBy: string;
      };
      targets: {
        targetType: TargetType;
        targetRole?: string | null;
        targetDepartmentId?: string | null;
        targetCourseId?: string | null;
        targetUserId?: string | null;
      }[];
    }) => {
      const response = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error('Failed to create announcement');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
      setIsDialogOpen(false);
      resetForm();
      toast({
        title: "Announcement Published",
        description: "Your announcement has been published successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to publish announcement. Please try again.",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({ title: '', content: '', severity: 'info' });
    setTargetAll(true);
    setSelectedRoles([]);
    setSelectedDepartments([]);
    setSelectedCourses([]);
    setSelectedUsers([]);
  };

  // Get the current user's department ID for Dept Admin targeting
  const userDepartmentId = useMemo(() => {
    if (!currentUser?.dept) return null;
    const dept = departments.find((d: Department) => d.name === currentUser.dept);
    return dept?.id || null;
  }, [departments, currentUser?.dept]);

  const handleSubmit = () => {
    if (!formData.title || !formData.content) {
      toast({
        title: "Validation Error",
        description: "Please fill in both title and content.",
        variant: "destructive",
      });
      return;
    }

    // Build targets array
    const targets: {
      targetType: TargetType;
      targetRole?: string | null;
      targetDepartmentId?: string | null;
      targetCourseId?: string | null;
      targetUserId?: string | null;
    }[] = [];

    // For Dept Admin, always target their department
    if (isDeptAdmin && userDepartmentId) {
      targets.push({ targetType: 'department', targetDepartmentId: userDepartmentId });
    } else if (targetAll) {
      targets.push({ targetType: 'all' });
    } else {
      // Add role targets
      selectedRoles.forEach(role => {
        targets.push({ targetType: 'role', targetRole: role });
      });
      
      // Add department targets
      selectedDepartments.forEach(deptId => {
        targets.push({ targetType: 'department', targetDepartmentId: deptId });
      });
      
      // Add course targets
      selectedCourses.forEach(courseId => {
        targets.push({ targetType: 'course', targetCourseId: courseId });
      });
      
      // Add user targets
      selectedUsers.forEach(userId => {
        targets.push({ targetType: 'user', targetUserId: userId });
      });
      
      // If no specific targets, default to all
      if (targets.length === 0) {
        targets.push({ targetType: 'all' });
      }
    }

    createMutation.mutate({
      announcement: {
        ...formData,
        createdBy: currentUser?.id || 'system',
      },
      targets,
    });
  };

  const filteredAnnouncements = announcements
    .filter((a: Announcement) => {
      if (activeTab !== 'all' && a.severity !== activeTab) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          a.title.toLowerCase().includes(query) ||
          a.content.toLowerCase().includes(query)
        );
      }
      return true;
    })
    .sort((a: Announcement, b: Announcement) => {
      const severityOrder: Record<string, number> = { emergency: 0, action_required: 1, urgent: 2, info: 3 };
      if (severityOrder[a.severity] !== severityOrder[b.severity]) {
        return severityOrder[a.severity] - severityOrder[b.severity];
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const countBySeverity = (severity: Severity) => 
    announcements.filter((a: Announcement) => a.severity === severity).length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
        <AlertOctagon className="w-12 h-12 text-destructive mb-4" />
        <h3 className="font-semibold text-lg mb-1">Failed to Load Announcements</h3>
        <p className="text-sm text-muted-foreground">Please try refreshing the page.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground flex items-center gap-3">
            <Megaphone className="w-8 h-8 text-primary" />
            Announcements
          </h1>
          <p className="text-muted-foreground">
            Stay updated with the latest campus announcements and notices
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search announcements..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-64"
              data-testid="search-announcements"
            />
          </div>

          {canCreate && (
            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger asChild>
                <Button data-testid="create-announcement-btn">
                  <Plus className="w-4 h-4 mr-2" />
                  New Announcement
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create Announcement</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title</Label>
                    <Input
                      id="title"
                      placeholder="Enter announcement title"
                      value={formData.title}
                      onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                      data-testid="input-announcement-title"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="content">Content</Label>
                    <Textarea
                      id="content"
                      placeholder="Enter announcement content..."
                      rows={4}
                      value={formData.content}
                      onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                      data-testid="input-announcement-content"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Severity</Label>
                    <Select 
                      value={formData.severity}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, severity: value as Severity }))}
                    >
                      <SelectTrigger data-testid="select-severity">
                        <SelectValue placeholder="Select severity" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="info">Information</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                        <SelectItem value="emergency">Emergency</SelectItem>
                        <SelectItem value="action_required">Action Required</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-3 border-t pt-4">
                    <Label className="flex items-center gap-2">
                      <Target className="w-4 h-4" />
                      Target Audience
                    </Label>
                    
                    {isDeptAdmin ? (
                      <div className="bg-muted/50 rounded-lg p-3 flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-primary" />
                        <span className="text-sm">
                          This announcement will be sent to all members of <strong>{currentUser?.dept}</strong> department.
                        </span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="target-all"
                            checked={targetAll}
                            onCheckedChange={(checked) => setTargetAll(checked === true)}
                          />
                          <label htmlFor="target-all" className="text-sm font-medium cursor-pointer">
                            Send to Everyone
                          </label>
                        </div>

                        {!targetAll && (
                          <div className="space-y-4 pl-6 border-l-2 border-muted">
                            {/* Role Selection */}
                            <div className="space-y-2">
                              <Label className="text-sm flex items-center gap-2">
                                <Users className="w-4 h-4" />
                                By Role
                              </Label>
                              <div className="flex flex-wrap gap-2">
                                {['student', 'faculty', 'dept_admin', 'super_admin'].map(role => (
                                  <div key={role} className="flex items-center space-x-2">
                                    <Checkbox 
                                      id={`role-${role}`}
                                      checked={selectedRoles.includes(role)}
                                      onCheckedChange={(checked) => {
                                        setSelectedRoles(prev => 
                                          checked 
                                            ? [...prev, role]
                                            : prev.filter(r => r !== role)
                                        );
                                      }}
                                    />
                                    <label htmlFor={`role-${role}`} className="text-sm cursor-pointer capitalize">
                                      {roleLabels[role] || role}
                                    </label>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Department Selection */}
                            {departments.length > 0 && (
                              <div className="space-y-2">
                                <Label className="text-sm flex items-center gap-2">
                                  <Building2 className="w-4 h-4" />
                                  By Department
                                </Label>
                                <div className="flex flex-wrap gap-2">
                                  {departments.map((dept: Department) => (
                                    <div key={dept.id} className="flex items-center space-x-2">
                                      <Checkbox 
                                        id={`dept-${dept.id}`}
                                        checked={selectedDepartments.includes(dept.id)}
                                        onCheckedChange={(checked) => {
                                          setSelectedDepartments(prev => 
                                            checked 
                                              ? [...prev, dept.id]
                                              : prev.filter(d => d !== dept.id)
                                          );
                                        }}
                                      />
                                      <label htmlFor={`dept-${dept.id}`} className="text-sm cursor-pointer">
                                        {dept.name}
                                      </label>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Course Selection */}
                            {courses.length > 0 && (
                              <div className="space-y-2">
                                <Label className="text-sm flex items-center gap-2">
                                  <BookOpen className="w-4 h-4" />
                                  By Course
                                </Label>
                                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                                  {courses.map((course: Course) => (
                                    <div key={course.id} className="flex items-center space-x-2">
                                      <Checkbox 
                                        id={`course-${course.id}`}
                                        checked={selectedCourses.includes(course.id)}
                                        onCheckedChange={(checked) => {
                                          setSelectedCourses(prev => 
                                            checked 
                                              ? [...prev, course.id]
                                              : prev.filter(c => c !== course.id)
                                          );
                                        }}
                                      />
                                      <label htmlFor={`course-${course.id}`} className="text-sm cursor-pointer">
                                        {course.code} - {course.name}
                                      </label>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Individual User Selection */}
                            {users.length > 0 && (
                              <div className="space-y-2">
                                <Label className="text-sm flex items-center gap-2">
                                  <User className="w-4 h-4" />
                                  Specific Users
                                </Label>
                                <Select
                                  value=""
                                  onValueChange={(value) => {
                                    if (value && !selectedUsers.includes(value)) {
                                      setSelectedUsers(prev => [...prev, value]);
                                    }
                                  }}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Add individual user..." />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {users
                                      .filter((u: UserData) => !selectedUsers.includes(u.id))
                                      .map((user: UserData) => (
                                        <SelectItem key={user.id} value={user.id}>
                                          {user.name} ({user.email})
                                        </SelectItem>
                                      ))}
                                  </SelectContent>
                                </Select>
                                {selectedUsers.length > 0 && (
                                  <div className="flex flex-wrap gap-2">
                                    {selectedUsers.map(userId => {
                                      const user = users.find((u: UserData) => u.id === userId);
                                      return (
                                        <Badge 
                                          key={userId} 
                                          variant="secondary"
                                          className="cursor-pointer hover:bg-destructive/20"
                                          onClick={() => setSelectedUsers(prev => prev.filter(id => id !== userId))}
                                        >
                                          {user?.name || userId} ×
                                        </Badge>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">Cancel</Button>
                  </DialogClose>
                  <Button 
                    onClick={handleSubmit}
                    disabled={createMutation.isPending}
                    data-testid="submit-announcement"
                  >
                    {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Publish Announcement
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:inline-grid">
          <TabsTrigger value="all" className="gap-2" data-testid="tab-all">
            <Filter className="w-4 h-4" />
            All
            <Badge variant="secondary" className="ml-1">{announcements.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="emergency" className="gap-2" data-testid="tab-emergency">
            <AlertOctagon className="w-4 h-4 text-red-500" />
            Emergency
            <Badge variant="destructive" className="ml-1">{countBySeverity('emergency')}</Badge>
          </TabsTrigger>
          <TabsTrigger value="action_required" className="gap-2" data-testid="tab-action">
            <CheckCircle2 className="w-4 h-4 text-purple-500" />
            Action
            <Badge className="ml-1 bg-purple-100 text-purple-700">{countBySeverity('action_required')}</Badge>
          </TabsTrigger>
          <TabsTrigger value="urgent" className="gap-2" data-testid="tab-urgent">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            Urgent
            <Badge className="ml-1 bg-amber-100 text-amber-700">{countBySeverity('urgent')}</Badge>
          </TabsTrigger>
          <TabsTrigger value="info" className="gap-2" data-testid="tab-info">
            <Info className="w-4 h-4 text-blue-500" />
            Info
            <Badge className="ml-1 bg-blue-100 text-blue-700">{countBySeverity('info')}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          {filteredAnnouncements.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Megaphone className="w-12 h-12 text-muted-foreground/40 mb-4" />
                <h3 className="font-semibold text-lg mb-1">No Announcements Found</h3>
                <p className="text-sm text-muted-foreground">
                  {searchQuery 
                    ? "Try adjusting your search query"
                    : "There are no announcements in this category"
                  }
                </p>
                {canCreate && !searchQuery && (
                  <Button className="mt-4" onClick={() => setIsDialogOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create First Announcement
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredAnnouncements.map((announcement: Announcement) => (
                <AnnouncementCard 
                  key={announcement.id} 
                  announcement={announcement}
                  departments={departments}
                  courses={courses}
                  users={users}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {(Object.entries(severityConfig) as [Severity, typeof severityConfig[Severity]][]).map(([severity, config]) => {
          const Icon = config.icon;
          const count = countBySeverity(severity);
          
          return (
            <Card 
              key={severity} 
              className={cn("cursor-pointer hover:shadow-md transition-shadow", config.borderColor, "border-l-4")}
              onClick={() => setActiveTab(severity)}
              data-testid={`stat-card-${severity}`}
            >
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{config.label}</p>
                    <p className="text-2xl font-bold">{count}</p>
                  </div>
                  <div className={cn("p-2 rounded-lg", config.bgColor)}>
                    <Icon className={cn("w-5 h-5", config.color)} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
