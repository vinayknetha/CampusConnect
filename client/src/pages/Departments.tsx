import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Building2, 
  Plus, 
  Users, 
  BookOpen, 
  GraduationCap, 
  Loader2,
  AlertCircle,
  UserPlus,
  Edit,
  MoreHorizontal,
  Search,
  GitBranch,
  ChevronRight,
  ChevronDown,
  Mail,
  Briefcase,
  User
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Department {
  id: string;
  name: string;
  code: string;
  headId?: string | null;
  description?: string | null;
  createdAt: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  roles: string[];
  avatar?: string | null;
  title?: string | null;
  dept?: string | null;
  reportsTo?: string | null;
  isActive?: boolean;
}

async function fetchDepartments(): Promise<Department[]> {
  const response = await fetch('/api/departments');
  if (!response.ok) throw new Error('Failed to fetch departments');
  return response.json();
}

async function fetchUsers(): Promise<User[]> {
  const response = await fetch('/api/users');
  if (!response.ok) throw new Error('Failed to fetch users');
  return response.json();
}

async function createDepartment(data: { name: string; code: string; description?: string; headId?: string }): Promise<Department> {
  const response = await fetch('/api/departments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to create department');
  return response.json();
}

async function updateDepartment(id: string, data: Partial<Department>): Promise<Department> {
  const response = await fetch(`/api/departments/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to update department');
  return response.json();
}

async function createUser(data: Partial<User> & { password: string }): Promise<User> {
  const response = await fetch('/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to create user');
  return response.json();
}

async function updateUser(id: string, data: Partial<User>): Promise<User> {
  const response = await fetch(`/api/users/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to update user');
  return response.json();
}

export default function DepartmentsPage() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewDeptDialog, setShowNewDeptDialog] = useState(false);
  const [showAssignAdminDialog, setShowAssignAdminDialog] = useState(false);
  const [showEditDeptDialog, setShowEditDeptDialog] = useState(false);
  const [showHierarchyDialog, setShowHierarchyDialog] = useState(false);
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [showUserProfileDialog, setShowUserProfileDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [assignMode, setAssignMode] = useState<'existing' | 'new'>('existing');

  // Form states
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptCode, setNewDeptCode] = useState('');
  const [newDeptDescription, setNewDeptDescription] = useState('');
  
  // Edit form states
  const [editDeptName, setEditDeptName] = useState('');
  const [editDeptCode, setEditDeptCode] = useState('');
  const [editDeptDescription, setEditDeptDescription] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  
  // New user form
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserTitle, setNewUserTitle] = useState('');
  const [newUserRole, setNewUserRole] = useState('dept_admin');

  const { data: departments = [], isLoading: deptsLoading } = useQuery({
    queryKey: ['departments'],
    queryFn: fetchDepartments,
  });

  const { data: users = [], isLoading: usersLoading } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
  });

  const createDeptMutation = useMutation({
    mutationFn: createDepartment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      setShowNewDeptDialog(false);
      resetDeptForm();
    },
  });

  const updateDeptMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Department> }) => updateDepartment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      setShowAssignAdminDialog(false);
      resetAssignForm();
    },
  });

  const createUserMutation = useMutation({
    mutationFn: createUser,
    onSuccess: (newUser) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      if (selectedDept) {
        updateDeptMutation.mutate({ 
          id: selectedDept.id, 
          data: { headId: newUser.id } 
        });
      }
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<User> }) => updateUser(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  const resetDeptForm = () => {
    setNewDeptName('');
    setNewDeptCode('');
    setNewDeptDescription('');
  };

  const resetAssignForm = () => {
    setSelectedUserId('');
    setNewUserName('');
    setNewUserEmail('');
    setNewUserTitle('');
    setNewUserRole('dept_admin');
    setAssignMode('existing');
    setSelectedDept(null);
  };

  const handleCreateDepartment = () => {
    if (!newDeptName || !newDeptCode) return;
    createDeptMutation.mutate({
      name: newDeptName,
      code: newDeptCode.toUpperCase(),
      description: newDeptDescription || undefined,
    });
  };

  const handleEditDepartment = () => {
    if (!selectedDept || !editDeptName || !editDeptCode) return;
    updateDeptMutation.mutate({
      id: selectedDept.id,
      data: {
        name: editDeptName,
        code: editDeptCode.toUpperCase(),
        description: editDeptDescription || undefined,
      }
    });
    setShowEditDeptDialog(false);
  };

  const openEditDialog = (dept: Department) => {
    setSelectedDept(dept);
    setEditDeptName(dept.name);
    setEditDeptCode(dept.code);
    setEditDeptDescription(dept.description || '');
    setShowEditDeptDialog(true);
  };

  const handleAssignAdmin = () => {
    if (!selectedDept) return;

    if (assignMode === 'existing' && selectedUserId) {
      // Assign existing user as dept admin
      const user = users.find(u => u.id === selectedUserId);
      if (user) {
        // Add dept_admin role if not present
        const newRoles = user.roles.includes('dept_admin') 
          ? user.roles 
          : [...user.roles, 'dept_admin'];
        
        updateUserMutation.mutate({
          id: selectedUserId,
          data: { 
            roles: newRoles,
            dept: selectedDept.name,
          }
        });
        
        updateDeptMutation.mutate({
          id: selectedDept.id,
          data: { headId: selectedUserId }
        });
      }
    } else if (assignMode === 'new' && newUserName && newUserEmail) {
      // Create new user as dept admin
      createUserMutation.mutate({
        name: newUserName,
        email: newUserEmail,
        password: 'password123', // Default password
        roles: [newUserRole],
        title: newUserTitle || 'Department Admin',
        dept: selectedDept.name,
        isActive: true,
      });
    }
  };

  const getDeptStats = (dept: Department) => {
    const deptUsers = users.filter(u => u.dept === dept.name);
    const deptAdmins = deptUsers.filter(u => u.roles.includes('dept_admin')).length;
    const faculty = deptUsers.filter(u => u.roles.includes('faculty')).length;
    const staff = deptUsers.filter(u => u.roles.includes('staff')).length;
    const students = deptUsers.filter(u => u.roles.includes('student')).length;
    return { deptAdmins, faculty, staff, students, total: deptUsers.length };
  };

  const getDeptHead = (dept: Department) => {
    if (!dept.headId) return null;
    return users.find(u => u.id === dept.headId);
  };

  // Build hierarchy tree for a department
  const getDeptHierarchy = (dept: Department) => {
    const deptUsers = users.filter(u => u.dept === dept.name);
    
    // Find root users (those who don't report to anyone in this dept, or report to dept head)
    const findChildren = (parentId: string | null): User[] => {
      return deptUsers.filter(u => u.reportsTo === parentId);
    };

    // Build tree structure
    interface HierarchyNode {
      user: User;
      children: HierarchyNode[];
    }

    const buildTree = (user: User): HierarchyNode => {
      const children = findChildren(user.id);
      return {
        user,
        children: children.map(child => buildTree(child))
      };
    };

    // Find top-level users (dept head or those without a manager in dept)
    const topLevel = deptUsers.filter(u => {
      if (dept.headId && u.id === dept.headId) return true;
      if (!u.reportsTo) return true;
      // Check if their manager is outside this department
      const manager = users.find(m => m.id === u.reportsTo);
      return !manager || manager.dept !== dept.name;
    });

    return topLevel.map(u => buildTree(u));
  };

  const openHierarchyDialog = (dept: Department) => {
    setSelectedDept(dept);
    setExpandedNodes(new Set()); // Reset expanded state
    setShowHierarchyDialog(true);
  };

  const toggleNodeExpanded = (nodeId: string) => {
    setExpandedNodes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(nodeId)) {
        newSet.delete(nodeId);
      } else {
        newSet.add(nodeId);
      }
      return newSet;
    });
  };

  const expandAllNodes = (nodes: { user: User; children: any[] }[]) => {
    const getAllIds = (nodeList: { user: User; children: any[] }[]): string[] => {
      return nodeList.flatMap(n => [n.user.id, ...getAllIds(n.children)]);
    };
    setExpandedNodes(new Set(getAllIds(nodes)));
  };

  const collapseAllNodes = () => {
    setExpandedNodes(new Set());
  };

  const openUserProfile = (user: User, e?: React.MouseEvent) => {
    e?.stopPropagation(); // Prevent triggering parent click handlers
    setSelectedUser(user);
    setShowUserProfileDialog(true);
  };

  const eligibleUsers = users.filter(u => 
    u.roles.includes('dept_admin') || 
    u.roles.includes('faculty') || 
    u.roles.includes('staff')
  );

  const filteredDepartments = departments.filter(d =>
    d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (deptsLoading || usersLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground">Departments</h1>
          <p className="text-muted-foreground">
            Manage academic departments and assign administrators
          </p>
        </div>
        <Dialog open={showNewDeptDialog} onOpenChange={setShowNewDeptDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="add-department-btn">
              <Plus className="w-4 h-4" /> Add Department
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Department</DialogTitle>
              <DialogDescription>
                Add a new academic department to the system.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="dept-name">Department Name</Label>
                <Input 
                  id="dept-name"
                  placeholder="e.g., Computer Science"
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  data-testid="input-dept-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dept-code">Department Code</Label>
                <Input 
                  id="dept-code"
                  placeholder="e.g., CS"
                  value={newDeptCode}
                  onChange={(e) => setNewDeptCode(e.target.value.toUpperCase())}
                  maxLength={10}
                  data-testid="input-dept-code"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dept-desc">Description (Optional)</Label>
                <Textarea 
                  id="dept-desc"
                  placeholder="Brief description of the department..."
                  value={newDeptDescription}
                  onChange={(e) => setNewDeptDescription(e.target.value)}
                  data-testid="input-dept-description"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNewDeptDialog(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleCreateDepartment}
                disabled={!newDeptName || !newDeptCode || createDeptMutation.isPending}
                data-testid="submit-department-btn"
              >
                {createDeptMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Create Department
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Departments</p>
                <p className="text-2xl font-bold">{departments.length}</p>
              </div>
              <Building2 className="w-8 h-8 text-primary/60" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Faculty</p>
                <p className="text-2xl font-bold">
                  {users.filter(u => u.roles.includes('faculty')).length}
                </p>
              </div>
              <BookOpen className="w-8 h-8 text-amber-500/60" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Staff</p>
                <p className="text-2xl font-bold">
                  {users.filter(u => u.roles.includes('staff')).length}
                </p>
              </div>
              <Users className="w-8 h-8 text-teal-500/60" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Students</p>
                <p className="text-2xl font-bold">
                  {users.filter(u => u.roles.includes('student')).length}
                </p>
              </div>
              <GraduationCap className="w-8 h-8 text-green-500/60" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Search departments..." 
          className="pl-9"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          data-testid="search-departments"
        />
      </div>

      {/* Departments Grid */}
      <div className="grid gap-6 grid-cols-1">
        {filteredDepartments.map(dept => {
          const stats = getDeptStats(dept);
          const head = getDeptHead(dept);

          return (
            <Card key={dept.id} className="hover:shadow-lg transition-shadow" data-testid={`dept-card-${dept.id}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <Badge variant="outline" className="mb-2 text-sm px-3 py-1">{dept.code}</Badge>
                    <CardTitle className="text-xl mt-2">{dept.name}</CardTitle>
                    {dept.description && (
                      <CardDescription className="mt-2 line-clamp-3 text-sm">
                        {dept.description}
                      </CardDescription>
                    )}
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => {
                        setSelectedDept(dept);
                        setShowAssignAdminDialog(true);
                      }}>
                        <UserPlus className="w-4 h-4 mr-2" />
                        Assign Admin
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => openEditDialog(dept)}>
                        <Edit className="w-4 h-4 mr-2" />
                        Edit Department
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                {/* Department Admin */}
                <div className="mb-5 p-4 bg-muted/50 rounded-lg">
                  <p className="text-sm font-medium text-muted-foreground mb-3">Department Admin</p>
                  {(() => {
                    const deptAdmins = users.filter(u => u.dept === dept.name && u.roles.includes('dept_admin'));
                    return (
                      <>
                        {deptAdmins.length > 0 && (
                          <div className="space-y-2 mb-3">
                            {deptAdmins.map(admin => (
                              <div key={admin.id} className="flex items-center gap-3 p-2 bg-background rounded-lg">
                                <div 
                                  className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center text-white text-sm font-bold flex-shrink-0 cursor-pointer hover:ring-2 hover:ring-primary hover:ring-offset-2 transition-all"
                                  onClick={() => openUserProfile(admin)}
                                  title={`View ${admin.name}'s profile`}
                                >
                                  {admin.avatar ? (
                                    <img src={admin.avatar} alt={admin.name} className="w-full h-full rounded-full object-cover" />
                                  ) : (
                                    admin.name.charAt(0)
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium text-sm truncate">{admin.name}</p>
                                  <p className="text-xs text-muted-foreground truncate">{admin.title}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        <Button 
                          variant="outline" 
                          size="default" 
                          className="w-full gap-2"
                          onClick={() => {
                            setSelectedDept(dept);
                            setShowAssignAdminDialog(true);
                          }}
                          data-testid={`assign-admin-${dept.id}`}
                        >
                          <UserPlus className="w-4 h-4" />
                          Assign Admin
                        </Button>
                      </>
                    );
                  })()}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-4 gap-3 text-center">
                  <div className="p-4 bg-purple-50 dark:bg-purple-950/20 rounded-lg">
                    <p className="text-2xl font-bold text-purple-600">{stats.deptAdmins}</p>
                    <p className="text-sm text-muted-foreground">Dept Admin</p>
                  </div>
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/20 rounded-lg">
                    <p className="text-2xl font-bold text-amber-600">{stats.faculty}</p>
                    <p className="text-sm text-muted-foreground">Faculty</p>
                  </div>
                  <div className="p-4 bg-teal-50 dark:bg-teal-950/20 rounded-lg">
                    <p className="text-2xl font-bold text-teal-600">{stats.staff}</p>
                    <p className="text-sm text-muted-foreground">Staff</p>
                  </div>
                  <div className="p-4 bg-green-50 dark:bg-green-950/20 rounded-lg">
                    <p className="text-2xl font-bold text-green-600">{stats.students}</p>
                    <p className="text-sm text-muted-foreground">Students</p>
                  </div>
                </div>

                {/* Hierarchy Button */}
                <Button 
                  variant="outline" 
                  className="w-full mt-4 gap-2"
                  onClick={() => openHierarchyDialog(dept)}
                  data-testid={`hierarchy-btn-${dept.id}`}
                >
                  <GitBranch className="w-4 h-4" />
                  View Hierarchy
                </Button>
              </CardContent>
            </Card>
          );
        })}

        {filteredDepartments.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
            <Building2 className="w-12 h-12 text-muted-foreground/40 mb-4" />
            <h3 className="font-semibold text-lg mb-1">No Departments Found</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {searchQuery ? "Try adjusting your search" : "Get started by adding your first department"}
            </p>
            {!searchQuery && (
              <Button onClick={() => setShowNewDeptDialog(true)} className="gap-2">
                <Plus className="w-4 h-4" /> Add Department
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Assign Admin Dialog */}
      <Dialog open={showAssignAdminDialog} onOpenChange={(open) => {
        setShowAssignAdminDialog(open);
        if (!open) resetAssignForm();
      }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Assign Department Admin</DialogTitle>
            <DialogDescription>
              Assign an administrator for {selectedDept?.name}
            </DialogDescription>
          </DialogHeader>

          <Tabs value={assignMode} onValueChange={(v) => setAssignMode(v as 'existing' | 'new')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="existing">Existing User</TabsTrigger>
              <TabsTrigger value="new">Create New User</TabsTrigger>
            </TabsList>

            <TabsContent value="existing" className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Select User</Label>
                <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                  <SelectTrigger data-testid="select-existing-user">
                    <SelectValue placeholder="Choose a user..." />
                  </SelectTrigger>
                  <SelectContent>
                    {eligibleUsers.map(user => (
                      <SelectItem key={user.id} value={user.id}>
                        <div className="flex items-center gap-2">
                          <span>{user.name}</span>
                          <span className="text-xs text-muted-foreground">
                            ({user.roles.join(', ')})
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Only users with Dept Admin, Faculty, or Staff roles are shown. 
                  The dept_admin role will be added if not present.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="new" className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="new-user-name">Full Name</Label>
                <Input 
                  id="new-user-name"
                  placeholder="e.g., Dr. John Smith"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  data-testid="input-new-user-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-user-email">Email Address</Label>
                <Input 
                  id="new-user-email"
                  type="email"
                  placeholder="e.g., john.smith@campus.one"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  data-testid="input-new-user-email"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-user-title">Title</Label>
                <Input 
                  id="new-user-title"
                  placeholder="e.g., Department Head"
                  value={newUserTitle}
                  onChange={(e) => setNewUserTitle(e.target.value)}
                  data-testid="input-new-user-title"
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={newUserRole} onValueChange={setNewUserRole}>
                  <SelectTrigger data-testid="select-new-user-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dept_admin">Dept Admin</SelectItem>
                    <SelectItem value="faculty">Faculty</SelectItem>
                    <SelectItem value="staff">Staff</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-muted-foreground">
                A default password will be set. The user should change it on first login.
              </p>
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAssignAdminDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleAssignAdmin}
              disabled={
                (assignMode === 'existing' && !selectedUserId) ||
                (assignMode === 'new' && (!newUserName || !newUserEmail)) ||
                updateDeptMutation.isPending ||
                createUserMutation.isPending
              }
              data-testid="submit-assign-admin"
            >
              {(updateDeptMutation.isPending || createUserMutation.isPending) && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              Assign Admin
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Department Dialog */}
      <Dialog open={showEditDeptDialog} onOpenChange={setShowEditDeptDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Department</DialogTitle>
            <DialogDescription>
              Update the department information.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-dept-name">Department Name</Label>
              <Input 
                id="edit-dept-name"
                placeholder="e.g., Computer Science"
                value={editDeptName}
                onChange={(e) => setEditDeptName(e.target.value)}
                data-testid="input-edit-dept-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-dept-code">Department Code</Label>
              <Input 
                id="edit-dept-code"
                placeholder="e.g., CS"
                value={editDeptCode}
                onChange={(e) => setEditDeptCode(e.target.value.toUpperCase())}
                maxLength={10}
                data-testid="input-edit-dept-code"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-dept-desc">Description (Optional)</Label>
              <Textarea 
                id="edit-dept-desc"
                placeholder="Brief description of the department..."
                value={editDeptDescription}
                onChange={(e) => setEditDeptDescription(e.target.value)}
                data-testid="input-edit-dept-description"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDeptDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleEditDepartment}
              disabled={!editDeptName || !editDeptCode || updateDeptMutation.isPending}
              data-testid="submit-edit-department-btn"
            >
              {updateDeptMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Hierarchy Dialog */}
      <Dialog open={showHierarchyDialog} onOpenChange={setShowHierarchyDialog}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <GitBranch className="w-5 h-5" />
              {selectedDept?.name} - Organization Hierarchy
            </DialogTitle>
            <DialogDescription>
              Click on any person with subordinates to expand or collapse their team
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedDept && (() => {
              const hierarchy = getDeptHierarchy(selectedDept);
              
              interface HierarchyNode {
                user: User;
                children: HierarchyNode[];
              }

              const countAllChildren = (node: HierarchyNode): number => {
                return node.children.length + node.children.reduce((sum, child) => sum + countAllChildren(child), 0);
              };

              const renderNode = (node: HierarchyNode, level: number = 0): JSX.Element => {
                const hasChildren = node.children.length > 0;
                const isExpanded = expandedNodes.has(node.user.id);
                const totalSubordinates = countAllChildren(node);

                return (
                  <div key={node.user.id} className="relative">
                    <div 
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-lg border bg-card transition-colors",
                        level === 0 && "border-primary/30 bg-primary/5",
                        hasChildren && "cursor-pointer hover:bg-muted/50"
                      )}
                      style={{ marginLeft: `${level * 28}px` }}
                      onClick={hasChildren ? () => toggleNodeExpanded(node.user.id) : undefined}
                    >
                      {/* Expand/Collapse Icon */}
                      <div className="w-6 h-6 flex items-center justify-center flex-shrink-0">
                        {hasChildren ? (
                          isExpanded ? (
                            <ChevronDown className="w-5 h-5 text-primary" />
                          ) : (
                            <ChevronRight className="w-5 h-5 text-muted-foreground" />
                          )
                        ) : (
                          <div className="w-2 h-2 rounded-full bg-muted-foreground/30" />
                        )}
                      </div>
                      
                      {/* Avatar */}
                      <div 
                        className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-sm font-bold flex-shrink-0 cursor-pointer hover:ring-2 hover:ring-primary hover:ring-offset-2 transition-all"
                        onClick={(e) => openUserProfile(node.user, e)}
                        title={`View ${node.user.name}'s profile`}
                      >
                        {node.user.avatar ? (
                          <img src={node.user.avatar} alt={node.user.name} className="w-full h-full rounded-full object-cover" />
                        ) : (
                          node.user.name.charAt(0)
                        )}
                      </div>
                      
                      {/* Name and Title */}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{node.user.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{node.user.title || 'No title'}</p>
                      </div>
                      
                      {/* Subordinate Count Badge */}
                      {hasChildren && (
                        <Badge variant="outline" className="text-xs flex-shrink-0">
                          {totalSubordinates} {totalSubordinates === 1 ? 'person' : 'people'}
                        </Badge>
                      )}
                      
                      {/* Role Badges */}
                      <div className="flex gap-1 flex-shrink-0">
                        {node.user.roles.map(role => (
                          <Badge 
                            key={role} 
                            variant="secondary" 
                            className={cn(
                              "text-xs",
                              role === 'dept_admin' && "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
                              role === 'faculty' && "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
                              role === 'staff' && "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300",
                              role === 'student' && "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                            )}
                          >
                            {role.replace('_', ' ')}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    
                    {/* Children (only show if expanded) */}
                    {hasChildren && isExpanded && (
                      <div className="mt-2 space-y-2 relative">
                        <div 
                          className="absolute left-0 top-0 bottom-4 w-px bg-border" 
                          style={{ marginLeft: `${level * 28 + 14}px` }} 
                        />
                        {node.children.map(child => renderNode(child, level + 1))}
                      </div>
                    )}
                  </div>
                );
              };

              if (hierarchy.length === 0) {
                return (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="w-12 h-12 mx-auto mb-4 opacity-40" />
                    <p>No users found in this department</p>
                  </div>
                );
              }

              return (
                <>
                  {/* Expand/Collapse All Buttons */}
                  <div className="flex gap-2 mb-4">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => expandAllNodes(hierarchy)}
                      className="gap-1"
                    >
                      <ChevronDown className="w-4 h-4" />
                      Expand All
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={collapseAllNodes}
                      className="gap-1"
                    >
                      <ChevronRight className="w-4 h-4" />
                      Collapse All
                    </Button>
                  </div>
                  <div className="space-y-3">
                    {hierarchy.map(node => renderNode(node, 0))}
                  </div>
                </>
              );
            })()}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowHierarchyDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* User Profile Dialog */}
      <Dialog open={showUserProfileDialog} onOpenChange={setShowUserProfileDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              User Profile
            </DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="py-4">
              {/* Profile Header */}
              <div className="flex flex-col items-center text-center mb-6">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-3xl font-bold mb-4">
                  {selectedUser.avatar ? (
                    <img src={selectedUser.avatar} alt={selectedUser.name} className="w-full h-full rounded-full object-cover" />
                  ) : (
                    selectedUser.name.charAt(0)
                  )}
                </div>
                <h3 className="text-xl font-semibold">{selectedUser.name}</h3>
                <p className="text-muted-foreground">{selectedUser.title || 'No title'}</p>
                <div className="flex gap-2 mt-3 flex-wrap justify-center">
                  {selectedUser.roles.map(role => (
                    <Badge 
                      key={role} 
                      variant="secondary" 
                      className={cn(
                        "text-xs",
                        role === 'super_admin' && "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
                        role === 'dept_admin' && "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
                        role === 'faculty' && "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
                        role === 'staff' && "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300",
                        role === 'student' && "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                      )}
                    >
                      {role.replace('_', ' ')}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Profile Details */}
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <Mail className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Email</p>
                    <p className="text-sm font-medium truncate">{selectedUser.email}</p>
                  </div>
                </div>
                
                {selectedUser.dept && (
                  <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                    <Building2 className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">Department</p>
                      <p className="text-sm font-medium truncate">{selectedUser.dept}</p>
                    </div>
                  </div>
                )}

                {selectedUser.title && (
                  <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                    <Briefcase className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">Position</p>
                      <p className="text-sm font-medium truncate">{selectedUser.title}</p>
                    </div>
                  </div>
                )}

                {selectedUser.reportsTo && (() => {
                  const manager = users.find(u => u.id === selectedUser.reportsTo);
                  return manager ? (
                    <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                      <Users className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-muted-foreground">Reports To</p>
                        <p className="text-sm font-medium truncate">{manager.name}</p>
                      </div>
                      <div 
                        className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xs font-bold cursor-pointer hover:ring-2 hover:ring-primary hover:ring-offset-2 transition-all"
                        onClick={() => openUserProfile(manager)}
                        title={`View ${manager.name}'s profile`}
                      >
                        {manager.avatar ? (
                          <img src={manager.avatar} alt={manager.name} className="w-full h-full rounded-full object-cover" />
                        ) : (
                          manager.name.charAt(0)
                        )}
                      </div>
                    </div>
                  ) : null;
                })()}

                {/* Status */}
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <div className={cn(
                    "w-3 h-3 rounded-full flex-shrink-0",
                    selectedUser.isActive ? "bg-green-500" : "bg-red-500"
                  )} />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Status</p>
                    <p className="text-sm font-medium">{selectedUser.isActive ? 'Active' : 'Inactive'}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUserProfileDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
