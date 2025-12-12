import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  Filter, 
  MoreHorizontal, 
  Plus, 
  ChevronRight, 
  ChevronDown, 
  User as UserIcon, 
  Briefcase,
  GraduationCap,
  Building2,
  Users,
  BookOpen,
  Loader2,
  AlertCircle,
  Clipboard,
  Mail,
  Shield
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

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

async function fetchUsers(): Promise<User[]> {
  const response = await fetch('/api/users');
  if (!response.ok) throw new Error('Failed to fetch users');
  return response.json();
}

const roleConfig = {
  super_admin: { 
    label: 'Super Admin', 
    color: 'bg-purple-100 text-purple-700 border-purple-200',
    bgGradient: 'from-purple-500 to-purple-700',
    icon: Building2,
    priority: 0
  },
  dept_admin: { 
    label: 'Dept Admin', 
    color: 'bg-blue-100 text-blue-700 border-blue-200',
    bgGradient: 'from-blue-500 to-blue-700',
    icon: Users,
    priority: 1
  },
  staff: { 
    label: 'Staff', 
    color: 'bg-teal-100 text-teal-700 border-teal-200',
    bgGradient: 'from-teal-500 to-teal-700',
    icon: Clipboard,
    priority: 2
  },
  faculty: { 
    label: 'Faculty', 
    color: 'bg-amber-100 text-amber-700 border-amber-200',
    bgGradient: 'from-amber-500 to-amber-700',
    icon: BookOpen,
    priority: 3
  },
  student: { 
    label: 'Student', 
    color: 'bg-green-100 text-green-700 border-green-200',
    bgGradient: 'from-green-500 to-green-700',
    icon: GraduationCap,
    priority: 4
  },
};

function getPrimaryRole(roles: string[]): string {
  const priorities = roles.map(r => ({
    role: r,
    priority: roleConfig[r as keyof typeof roleConfig]?.priority ?? 99
  }));
  priorities.sort((a, b) => a.priority - b.priority);
  return priorities[0]?.role || 'student';
}

function getRoleColor(role: string): string {
  return roleConfig[role as keyof typeof roleConfig]?.color || 'bg-gray-100 text-gray-700';
}

interface UserCardProps {
  user: User;
  isExpanded?: boolean;
  onToggle?: () => void;
  hasChildren?: boolean;
  childCount?: string;
  compact?: boolean;
  onViewProfile?: (user: User, e?: React.MouseEvent) => void;
  onEditPermissions?: (user: User, e?: React.MouseEvent) => void;
}

const UserCard = ({ user, isExpanded, onToggle, hasChildren, childCount, compact, onViewProfile, onEditPermissions }: UserCardProps) => {
  const primaryRole = getPrimaryRole(user.roles);
  const config = roleConfig[primaryRole as keyof typeof roleConfig];
  const RoleIcon = config?.icon || UserIcon;

  return (
    <div 
      className={cn(
        "flex items-center gap-3 p-3 rounded-lg border bg-card hover:shadow-md transition-all group",
        compact ? "p-2" : "p-3",
        hasChildren && "cursor-pointer"
      )}
      onClick={hasChildren ? onToggle : undefined}
      data-testid={`user-card-${user.id}`}
    >
      {hasChildren ? (
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-6 w-6 p-0 hover:bg-muted shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            onToggle?.();
          }}
          data-testid={`expand-${user.id}`}
        >
          {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </Button>
      ) : (
        <div className="w-6 shrink-0" />
      )}

      <div 
        className={cn(
          "rounded-full flex items-center justify-center text-white font-bold shrink-0 cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all",
          compact ? "w-8 h-8 text-sm" : "w-10 h-10",
          `bg-gradient-to-br ${config?.bgGradient || 'from-gray-500 to-gray-700'}`
        )}
        onClick={(e) => {
          e.stopPropagation();
          onViewProfile?.(user, e);
        }}
        data-testid={`avatar-${user.id}`}
      >
        {user.avatar ? (
          <img src={user.avatar} alt={user.name} className="w-full h-full rounded-full object-cover" />
        ) : (
          <RoleIcon className={compact ? "w-4 h-4" : "w-5 h-5"} />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h4 className={cn("font-bold truncate", compact ? "text-xs" : "text-sm")}>{user.name}</h4>
          {user.roles.map(role => (
            <Badge key={role} variant="outline" className={cn("text-[9px] px-1 py-0 h-4 uppercase", getRoleColor(role))}>
              {role.replace('_', ' ')}
            </Badge>
          ))}
        </div>
        <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
          <Briefcase className="w-3 h-3 shrink-0" /> 
          <span className="truncate">{user.title || 'Member'}</span>
          {user.dept && (
            <span className="flex items-center gap-1 ml-1 shrink-0">
              <Building2 className="w-3 h-3" /> {user.dept}
            </span>
          )}
        </p>
      </div>

      {childCount && (
        <div className="hidden sm:block text-right text-xs text-muted-foreground mr-2">
          <div className="font-medium text-foreground">{childCount}</div>
        </div>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
            <MoreHorizontal className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          <DropdownMenuItem onClick={(e) => onViewProfile?.(user, e)} data-testid={`view-profile-${user.id}`}>
            View Profile
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e) => onEditPermissions?.(user, e)} data-testid={`edit-permissions-${user.id}`}>
            Edit Permissions
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive">Deactivate User</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export default function UsersPage() {
  const { currentRole, currentUser } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [showUserProfileDialog, setShowUserProfileDialog] = useState(false);
  const [showEditPermissionsDialog, setShowEditPermissionsDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [editedRoles, setEditedRoles] = useState<string[]>([]);
  
  const isSuperAdmin = currentRole === 'super_admin';
  const isDeptAdmin = currentRole === 'dept_admin';

  const { data: users = [], isLoading, error } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
  });

  const toggleNode = (id: string) => {
    setExpandedNodes(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const expandAll = () => {
    const allIds = users.map(u => u.id);
    setExpandedNodes(new Set(allIds));
  };

  const collapseAll = () => {
    setExpandedNodes(new Set());
  };

  const openUserProfile = (user: User, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedUser(user);
    setShowUserProfileDialog(true);
  };

  const openEditPermissions = (user: User, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedUser(user);
    setEditedRoles([...user.roles]);
    setShowEditPermissionsDialog(true);
  };

  const handleRoleToggle = (role: string) => {
    setEditedRoles(prev => 
      prev.includes(role) 
        ? prev.filter(r => r !== role) 
        : [...prev, role]
    );
  };

  const hierarchy = useMemo(() => {
    const superAdmins = users.filter(u => u.roles.includes('super_admin'));
    const deptAdmins = users.filter(u => u.roles.includes('dept_admin') && !u.roles.includes('super_admin'));
    
    const getDeptAdminChildren = (deptAdminId: string) => {
      const children = users.filter(u => u.reportsTo === deptAdminId);
      const staff = children.filter(u => u.roles.includes('staff'));
      const faculty = children.filter(u => u.roles.includes('faculty') && !u.roles.includes('staff'));
      return { staff, faculty };
    };

    const getFacultyStudents = (facultyId: string) => {
      return users.filter(u => u.reportsTo === facultyId && u.roles.includes('student'));
    };

    // For Dept Admin view - get all staff, faculty, and students in the same department
    const getMyTeam = () => {
      if (!currentUser?.id || !currentUser?.dept) return { staff: [], faculty: [], allStudents: [] };
      
      // Get all users in the same department (excluding the current user)
      const departmentUsers = users.filter(u => 
        u.id !== currentUser.id && 
        u.dept === currentUser.dept
      );
      
      const staff = departmentUsers.filter(u => 
        u.roles.includes('staff') && !u.roles.includes('faculty') && !u.roles.includes('dept_admin')
      );
      const faculty = departmentUsers.filter(u => 
        u.roles.includes('faculty') && !u.roles.includes('dept_admin')
      );
      const allStudents = departmentUsers.filter(u => u.roles.includes('student'));
      
      return { staff, faculty, allStudents };
    };

    return { superAdmins, deptAdmins, getDeptAdminChildren, getFacultyStudents, getMyTeam };
  }, [users, currentUser?.id, currentUser?.dept]);

  const filteredUsers = useMemo(() => {
    if (!searchQuery && !roleFilter) return users;
    
    return users.filter(u => {
      const matchesSearch = !searchQuery || 
        u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.dept?.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesRole = !roleFilter || u.roles.includes(roleFilter);
      
      return matchesSearch && matchesRole;
    });
  }, [users, searchQuery, roleFilter]);

  const getRoleCounts = () => {
    if (isDeptAdmin) {
      const myTeam = hierarchy.getMyTeam();
      return {
        total: myTeam.staff.length + myTeam.faculty.length + myTeam.allStudents.length,
        superAdmin: 0,
        deptAdmin: 0,
        staff: myTeam.staff.length,
        faculty: myTeam.faculty.length,
        student: myTeam.allStudents.length,
      };
    }
    return {
      total: users.length,
      superAdmin: users.filter(u => u.roles.includes('super_admin')).length,
      deptAdmin: users.filter(u => u.roles.includes('dept_admin')).length,
      staff: users.filter(u => u.roles.includes('staff')).length,
      faculty: users.filter(u => u.roles.includes('faculty')).length,
      student: users.filter(u => u.roles.includes('student')).length,
    };
  };

  const counts = getRoleCounts();
  
  // Roles to show in filter based on current user's role
  const visibleRoleFilters = isDeptAdmin 
    ? ['staff', 'faculty', 'student'] 
    : Object.keys(roleConfig);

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
        <AlertCircle className="w-12 h-12 text-destructive mb-4" />
        <h3 className="font-semibold text-lg mb-1">Failed to Load Users</h3>
        <p className="text-sm text-muted-foreground">Please try refreshing the page.</p>
      </div>
    );
  }

  const showFilteredList = searchQuery || roleFilter;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground">
            {isSuperAdmin ? 'Organization Chart' : 'My Team'}
          </h1>
          <p className="text-muted-foreground">
            {isSuperAdmin 
              ? 'View and manage the organizational hierarchy'
              : 'View staff, faculty, and students assigned to you'
            }
          </p>
        </div>
        <div className="flex gap-2">
          {isSuperAdmin && (
            <>
              <Button variant="outline" size="sm" onClick={expandAll}>
                Expand All
              </Button>
              <Button variant="outline" size="sm" onClick={collapseAll}>
                Collapse All
              </Button>
            </>
          )}
          <Button className="gap-2">
            <Plus className="w-4 h-4" /> Add User
          </Button>
        </div>
      </div>

      <div className={cn("grid gap-3", isDeptAdmin ? "grid-cols-2 md:grid-cols-4" : "grid-cols-2 md:grid-cols-6")}>
        <Card 
          className={cn("cursor-pointer hover:shadow-md transition-shadow", !roleFilter && "ring-2 ring-primary")}
          onClick={() => setRoleFilter(null)}
          data-testid="filter-all"
        >
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{isDeptAdmin ? 'My Team' : 'All Users'}</p>
                <p className="text-xl font-bold">{counts.total}</p>
              </div>
              <Users className="w-6 h-6 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        
        {visibleRoleFilters.map((role) => {
          const config = roleConfig[role as keyof typeof roleConfig];
          if (!config) return null;
          const count = counts[role === 'super_admin' ? 'superAdmin' : role === 'dept_admin' ? 'deptAdmin' : role as keyof typeof counts] || 0;
          const Icon = config.icon;
          
          return (
            <Card 
              key={role}
              className={cn(
                "cursor-pointer hover:shadow-md transition-shadow",
                roleFilter === role && "ring-2 ring-primary"
              )}
              onClick={() => setRoleFilter(roleFilter === role ? null : role)}
              data-testid={`filter-${role}`}
            >
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">{config.label}</p>
                    <p className="text-xl font-bold">{count}</p>
                  </div>
                  <div className={cn("p-1.5 rounded-lg", config.color.split(' ')[0])}>
                    <Icon className={cn("w-4 h-4", config.color.split(' ')[1])} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle>{isDeptAdmin ? 'Team Members' : 'Hierarchy View'}</CardTitle>
            <div className="relative w-64">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search users..." 
                className="pl-8" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="search-users"
              />
            </div>
          </div>
          <CardDescription>
            {isDeptAdmin 
              ? 'Staff & Faculty (side by side) → Students (under Faculty)'
              : 'Super Admins → Dept Admins → Staff & Faculty → Students'
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-8">
          {showFilteredList ? (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground mb-3">
                Showing {filteredUsers.length} results
                {roleFilter && ` for ${roleConfig[roleFilter as keyof typeof roleConfig]?.label}`}
                {searchQuery && ` matching "${searchQuery}"`}
              </p>
              {filteredUsers.map(user => (
                <UserCard key={user.id} user={user} onViewProfile={openUserProfile} onEditPermissions={openEditPermissions} />
              ))}
            </div>
          ) : isDeptAdmin ? (
            /* Dept Admin View - Staff & Faculty side by side, Students under Faculty */
            <div className="space-y-6">
              {(() => {
                const myTeam = hierarchy.getMyTeam();
                const hasTeam = myTeam.staff.length > 0 || myTeam.faculty.length > 0;
                
                if (!hasTeam) {
                  return (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <Users className="w-12 h-12 text-muted-foreground/40 mb-4" />
                      <h3 className="font-semibold text-lg mb-1">No Team Members</h3>
                      <p className="text-sm text-muted-foreground">No staff or faculty assigned to you yet</p>
                    </div>
                  );
                }
                
                return (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Staff Column */}
                    {myTeam.staff.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
                          <Clipboard className="w-4 h-4 text-teal-600" />
                          Staff ({myTeam.staff.length})
                        </h3>
                        <div className="space-y-2">
                          {myTeam.staff.map(s => (
                            <UserCard key={s.id} user={s} onViewProfile={openUserProfile} onEditPermissions={openEditPermissions} />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Faculty Column with Students */}
                    {myTeam.faculty.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-amber-600" />
                          Faculty ({myTeam.faculty.length})
                        </h3>
                        <div className="space-y-3">
                          {myTeam.faculty.map(f => {
                            const students = hierarchy.getFacultyStudents(f.id);
                            const hasFacultyStudents = students.length > 0;
                            const isFacultyExpanded = expandedNodes.has(f.id);

                            return (
                              <div key={f.id}>
                                <UserCard 
                                  user={f}
                                  hasChildren={hasFacultyStudents}
                                  isExpanded={isFacultyExpanded}
                                  onToggle={() => toggleNode(f.id)}
                                  childCount={hasFacultyStudents ? `${students.length} Students` : undefined}
                                  onViewProfile={openUserProfile}
                                  onEditPermissions={openEditPermissions}
                                />

                                {/* Students under Faculty */}
                                {isFacultyExpanded && hasFacultyStudents && (
                                  <div className="ml-6 mt-2 border-l-2 border-amber-200 pl-4 space-y-2">
                                    <h4 className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                                      <GraduationCap className="w-3 h-3 text-green-600" />
                                      Students ({students.length})
                                    </h4>
                                    {students.map(student => (
                                      <UserCard key={student.id} user={student} compact onViewProfile={openUserProfile} onEditPermissions={openEditPermissions} />
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          ) : (
            /* Super Admin View - Full Organization Hierarchy */
            <div className="space-y-6">
              {/* Level 1: Super Admins - Side by Side */}
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-purple-600" />
                  Super Administrators
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {hierarchy.superAdmins.map(admin => (
                    <UserCard 
                      key={admin.id} 
                      user={admin}
                      hasChildren={hierarchy.deptAdmins.length > 0}
                      isExpanded={expandedNodes.has('super_admins')}
                      onToggle={() => toggleNode('super_admins')}
                      childCount={`${hierarchy.deptAdmins.length} Dept Admins`}
                      onViewProfile={openUserProfile}
                      onEditPermissions={openEditPermissions}
                    />
                  ))}
                </div>
              </div>

              {/* Level 2: Dept Admins */}
              {(expandedNodes.has('super_admins') || hierarchy.superAdmins.length === 0) && hierarchy.deptAdmins.length > 0 && (
                <div className="ml-6 border-l-2 border-purple-200 pl-6">
                  <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-600" />
                    Department Administrators
                  </h3>
                  <div className="space-y-4">
                    {hierarchy.deptAdmins.map(deptAdmin => {
                      const { staff, faculty } = hierarchy.getDeptAdminChildren(deptAdmin.id);
                      const hasChildren = staff.length > 0 || faculty.length > 0;
                      const isExpanded = expandedNodes.has(deptAdmin.id);

                      return (
                        <div key={deptAdmin.id}>
                          <UserCard 
                            user={deptAdmin}
                            hasChildren={hasChildren}
                            isExpanded={isExpanded}
                            onToggle={() => toggleNode(deptAdmin.id)}
                            childCount={hasChildren ? `${staff.length} Staff, ${faculty.length} Faculty` : undefined}
                            onViewProfile={openUserProfile}
                            onEditPermissions={openEditPermissions}
                          />

                          {/* Level 3: Staff and Faculty side by side */}
                          {isExpanded && hasChildren && (
                            <div className="ml-6 mt-3 border-l-2 border-blue-200 pl-6">
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                {/* Staff Column */}
                                {staff.length > 0 && (
                                  <div>
                                    <h4 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                                      <Clipboard className="w-3 h-3 text-teal-600" />
                                      Staff ({staff.length})
                                    </h4>
                                    <div className="space-y-2">
                                      {staff.map(s => (
                                        <UserCard key={s.id} user={s} compact onViewProfile={openUserProfile} onEditPermissions={openEditPermissions} />
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Faculty Column */}
                                {faculty.length > 0 && (
                                  <div>
                                    <h4 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                                      <BookOpen className="w-3 h-3 text-amber-600" />
                                      Faculty ({faculty.length})
                                    </h4>
                                    <div className="space-y-2">
                                      {faculty.map(f => {
                                        const students = hierarchy.getFacultyStudents(f.id);
                                        const hasFacultyStudents = students.length > 0;
                                        const isFacultyExpanded = expandedNodes.has(f.id);

                                        return (
                                          <div key={f.id}>
                                            <UserCard 
                                              user={f} 
                                              compact
                                              hasChildren={hasFacultyStudents}
                                              isExpanded={isFacultyExpanded}
                                              onToggle={() => toggleNode(f.id)}
                                              childCount={hasFacultyStudents ? `${students.length} Students` : undefined}
                                              onViewProfile={openUserProfile}
                                              onEditPermissions={openEditPermissions}
                                            />

                                            {/* Level 4: Students under Faculty */}
                                            {isFacultyExpanded && hasFacultyStudents && (
                                              <div className="ml-4 mt-2 border-l-2 border-amber-200 pl-4 space-y-2">
                                                <h5 className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1">
                                                  <GraduationCap className="w-3 h-3 text-green-600" />
                                                  Students ({students.length})
                                                </h5>
                                                {students.map(student => (
                                                  <UserCard key={student.id} user={student} compact onViewProfile={openUserProfile} onEditPermissions={openEditPermissions} />
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {hierarchy.superAdmins.length === 0 && hierarchy.deptAdmins.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Users className="w-12 h-12 text-muted-foreground/40 mb-4" />
                  <h3 className="font-semibold text-lg mb-1">No Users Found</h3>
                  <p className="text-sm text-muted-foreground">No users in the system yet</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showUserProfileDialog} onOpenChange={setShowUserProfileDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserIcon className="w-5 h-5" />
              User Profile
            </DialogTitle>
            <DialogDescription>View user details and information</DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="py-4">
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
                      <p className="text-sm font-medium">{selectedUser.dept}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <div className={cn(
                    "w-2 h-2 rounded-full",
                    selectedUser.isActive !== false ? "bg-green-500" : "bg-gray-400"
                  )} />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Status</p>
                    <p className="text-sm font-medium">{selectedUser.isActive !== false ? 'Active' : 'Inactive'}</p>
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

      <Dialog open={showEditPermissionsDialog} onOpenChange={setShowEditPermissionsDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Edit Permissions
            </DialogTitle>
            <DialogDescription>Manage user roles and permissions</DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="py-4">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-lg font-bold">
                  {selectedUser.avatar ? (
                    <img src={selectedUser.avatar} alt={selectedUser.name} className="w-full h-full rounded-full object-cover" />
                  ) : (
                    selectedUser.name.charAt(0)
                  )}
                </div>
                <div>
                  <h3 className="font-semibold">{selectedUser.name}</h3>
                  <p className="text-sm text-muted-foreground">{selectedUser.email}</p>
                </div>
              </div>

              <div className="space-y-4">
                <p className="text-sm font-medium">Assign Roles</p>
                <div className="space-y-3">
                  {Object.entries(roleConfig).map(([role, config]) => (
                    <div key={role} className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                      <Checkbox 
                        id={`role-${role}`}
                        checked={editedRoles.includes(role)}
                        onCheckedChange={() => handleRoleToggle(role)}
                        data-testid={`checkbox-${role}`}
                      />
                      <div className="flex items-center gap-2 flex-1">
                        <div className={cn("p-1.5 rounded", config.color.split(' ')[0])}>
                          <config.icon className={cn("w-4 h-4", config.color.split(' ')[1])} />
                        </div>
                        <Label htmlFor={`role-${role}`} className="cursor-pointer font-medium">
                          {config.label}
                        </Label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowEditPermissionsDialog(false)}>
              Cancel
            </Button>
            <Button onClick={() => {
              console.log('Saving permissions:', editedRoles);
              setShowEditPermissionsDialog(false);
            }}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
