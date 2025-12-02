import { useState } from 'react';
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
  Clipboard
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
    icon: Building2,
    priority: 0
  },
  dept_admin: { 
    label: 'Dept Admin', 
    color: 'bg-blue-100 text-blue-700 border-blue-200',
    icon: Users,
    priority: 1
  },
  staff: { 
    label: 'Staff', 
    color: 'bg-teal-100 text-teal-700 border-teal-200',
    icon: Clipboard,
    priority: 2
  },
  faculty: { 
    label: 'Faculty', 
    color: 'bg-amber-100 text-amber-700 border-amber-200',
    icon: BookOpen,
    priority: 3
  },
  student: { 
    label: 'Student', 
    color: 'bg-green-100 text-green-700 border-green-200',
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

interface OrgNodeProps {
  user: User;
  childrenByParent: Map<string, User[]>;
  level?: number;
  roleFilter?: string;
}

const OrgNode = ({ user, childrenByParent, level = 0, roleFilter }: OrgNodeProps) => {
  const [isExpanded, setIsExpanded] = useState(level < 2);
  const children = childrenByParent.get(user.id) || [];
  
  const filteredChildren = roleFilter 
    ? children.filter(c => c.roles.includes(roleFilter))
    : children;
  
  const hasChildren = filteredChildren.length > 0;
  const primaryRole = getPrimaryRole(user.roles);
  const RoleIcon = roleConfig[primaryRole as keyof typeof roleConfig]?.icon || UserIcon;

  const getChildRoleLabel = () => {
    const staffCount = children.filter(c => c.roles.includes('staff')).length;
    const facultyCount = children.filter(c => c.roles.includes('faculty')).length;
    const studentCount = children.filter(c => c.roles.includes('student')).length;
    
    if (primaryRole === 'super_admin') {
      const deptAdminCount = children.filter(c => c.roles.includes('dept_admin')).length;
      if (deptAdminCount > 0) return `${deptAdminCount} Dept Admins`;
      return `${children.length} Reports`;
    }
    
    if (primaryRole === 'dept_admin') {
      const parts = [];
      if (staffCount > 0) parts.push(`${staffCount} Staff`);
      if (facultyCount > 0) parts.push(`${facultyCount} Faculty`);
      return parts.length > 0 ? parts.join(', ') : `${children.length} Reports`;
    }
    
    if (primaryRole === 'faculty') {
      return studentCount > 0 ? `${studentCount} Students` : `${children.length} Reports`;
    }
    
    return `${children.length} Reports`;
  };

  return (
    <div className="relative" data-testid={`org-node-${user.id}`}>
      <div 
        className={cn(
          "flex items-center gap-4 p-4 rounded-lg border bg-card hover:shadow-md transition-all mb-3 relative z-10 group cursor-pointer",
          level > 0 && "ml-10",
          isExpanded && hasChildren && "border-primary/30"
        )}
        onClick={() => hasChildren && setIsExpanded(!isExpanded)}
      >
        {level > 0 && (
          <>
            <div className="absolute -left-10 top-1/2 w-10 h-px bg-border" />
            <div className="absolute -left-10 -top-3 bottom-1/2 w-px bg-border" />
          </>
        )}

        <div className="flex items-center gap-3">
          {hasChildren ? (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-7 w-7 p-0 hover:bg-muted shrink-0"
              onClick={(e) => {
                e.stopPropagation();
                setIsExpanded(!isExpanded);
              }}
              data-testid={`expand-${user.id}`}
            >
              {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </Button>
          ) : (
            <div className="w-7 shrink-0" /> 
          )}
          
          <div className={cn(
            "w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg shrink-0",
            primaryRole === 'super_admin' && "bg-gradient-to-br from-purple-500 to-purple-700",
            primaryRole === 'dept_admin' && "bg-gradient-to-br from-blue-500 to-blue-700",
            primaryRole === 'faculty' && "bg-gradient-to-br from-amber-500 to-amber-700",
            primaryRole === 'student' && "bg-gradient-to-br from-green-500 to-green-700",
          )}>
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-full h-full rounded-full object-cover" />
            ) : (
              <RoleIcon className="w-6 h-6" />
            )}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-bold text-sm truncate">{user.name}</h4>
            {user.roles.map(role => (
              <Badge key={role} variant="outline" className={cn("text-[10px] px-1.5 py-0 h-5 uppercase", getRoleColor(role))}>
                {role.replace('_', ' ')}
              </Badge>
            ))}
          </div>
          <p className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
            <Briefcase className="w-3 h-3" /> {user.title || 'Member'} 
            {user.dept && (
              <span className="flex items-center gap-1 ml-2">
                <Building2 className="w-3 h-3" /> {user.dept}
              </span>
            )}
          </p>
        </div>

        <div className="hidden md:flex items-center gap-4 text-sm text-muted-foreground mr-4">
          {hasChildren && (
            <div className="text-right">
              <div className="text-xs">Reports</div>
              <div className="font-bold text-foreground flex items-center gap-1">
                <Users className="w-3 h-3" />
                {getChildRoleLabel()}
              </div>
            </div>
          )}
          <div className="text-right w-20">
            <div className="text-xs">Status</div>
            <div className="font-bold text-green-600 flex items-center justify-end gap-1">
              <div className="w-2 h-2 bg-green-500 rounded-full" /> Active
            </div>
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem>View Profile</DropdownMenuItem>
            <DropdownMenuItem>Edit Permissions</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive">Deactivate User</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {isExpanded && hasChildren && (
        <div className="relative">
          <div className="absolute left-[1.125rem] top-0 bottom-3 w-px bg-border ml-10" />
          {filteredChildren.map(child => (
            <OrgNode 
              key={child.id} 
              user={child} 
              childrenByParent={childrenByParent} 
              level={level + 1}
              roleFilter={roleFilter}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default function UsersPage() {
  const { currentRole } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string | null>(null);

  const { data: users = [], isLoading, error } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
  });

  const buildHierarchy = (users: User[]) => {
    const childrenByParent = new Map<string, User[]>();
    
    users.forEach(user => {
      if (user.reportsTo) {
        const siblings = childrenByParent.get(user.reportsTo) || [];
        siblings.push(user);
        childrenByParent.set(user.reportsTo, siblings);
      }
    });

    childrenByParent.forEach((children, parentId) => {
      children.sort((a, b) => {
        const aPriority = Math.min(...a.roles.map(r => roleConfig[r as keyof typeof roleConfig]?.priority ?? 99));
        const bPriority = Math.min(...b.roles.map(r => roleConfig[r as keyof typeof roleConfig]?.priority ?? 99));
        return aPriority - bPriority;
      });
    });

    return childrenByParent;
  };

  const filteredUsers = users.filter(u => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return u.name.toLowerCase().includes(query) || 
             u.email.toLowerCase().includes(query) ||
             u.dept?.toLowerCase().includes(query);
    }
    return true;
  });

  const rootUsers = filteredUsers.filter(u => {
    if (!u.reportsTo) return true;
    const parent = users.find(p => p.id === u.reportsTo);
    return !parent;
  });

  const deptAdmins = filteredUsers.filter(u => u.roles.includes('dept_admin'));
  const childrenByParent = buildHierarchy(filteredUsers);

  const getRoleCounts = () => {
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

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground">Organization Chart</h1>
          <p className="text-muted-foreground">
            View and manage the organizational hierarchy
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => setRoleFilter(null)}>
            <Filter className="w-4 h-4" /> Clear Filter
          </Button>
          <Button className="gap-2">
            <Plus className="w-4 h-4" /> Add User
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <Card 
          className={cn("cursor-pointer hover:shadow-md transition-shadow", !roleFilter && "ring-2 ring-primary")}
          onClick={() => setRoleFilter(null)}
          data-testid="filter-all"
        >
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">All Users</p>
                <p className="text-2xl font-bold">{counts.total}</p>
              </div>
              <Users className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        
        {Object.entries(roleConfig).map(([role, config]) => {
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
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{config.label}</p>
                    <p className="text-2xl font-bold">{count}</p>
                  </div>
                  <div className={cn("p-2 rounded-lg", config.color.split(' ')[0])}>
                    <Icon className={cn("w-5 h-5", config.color.split(' ')[1])} />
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
            <CardTitle>Hierarchy View</CardTitle>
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
            Click on any user to expand and see their direct reports. 
            {currentRole === 'super_admin' && ' Dept Admins → Faculty → Students'}
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto pb-8">
          <div className="min-w-[600px]">
            {filteredUsers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Users className="w-12 h-12 text-muted-foreground/40 mb-4" />
                <h3 className="font-semibold text-lg mb-1">No Users Found</h3>
                <p className="text-sm text-muted-foreground">
                  {searchQuery ? "Try adjusting your search query" : "No users in the system yet"}
                </p>
              </div>
            ) : currentRole === 'super_admin' ? (
              <>
                {rootUsers.filter(u => u.roles.includes('super_admin')).map(user => (
                  <OrgNode 
                    key={user.id} 
                    user={user} 
                    childrenByParent={childrenByParent}
                    roleFilter={roleFilter || undefined}
                  />
                ))}
                
                {deptAdmins.length > 0 && rootUsers.filter(u => u.roles.includes('super_admin')).length === 0 && (
                  <>
                    <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                      <Building2 className="w-4 h-4" /> Department Heads
                    </h3>
                    {deptAdmins.map(user => (
                      <OrgNode 
                        key={user.id} 
                        user={user} 
                        childrenByParent={childrenByParent}
                        roleFilter={roleFilter || undefined}
                      />
                    ))}
                  </>
                )}
              </>
            ) : (
              rootUsers.map(user => (
                <OrgNode 
                  key={user.id} 
                  user={user} 
                  childrenByParent={childrenByParent}
                  roleFilter={roleFilter || undefined}
                />
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
