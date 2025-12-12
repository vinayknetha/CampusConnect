import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRoute, Link } from 'wouter';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { 
  GitBranch,
  ChevronRight,
  ChevronDown,
  Users,
  Loader2,
  Home,
  Building2,
  Mail,
  Briefcase,
  User
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Department {
  id: string;
  name: string;
  code: string;
  headId?: string | null;
  description?: string | null;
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

interface HierarchyNode {
  user: User;
  children: HierarchyNode[];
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

export default function DepartmentHierarchy() {
  const [, params] = useRoute('/departments/:id/hierarchy');
  const departmentId = params?.id;

  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [showUserProfileDialog, setShowUserProfileDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const { data: departments = [], isLoading: loadingDepts } = useQuery({
    queryKey: ['departments'],
    queryFn: fetchDepartments,
  });

  const { data: users = [], isLoading: loadingUsers } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
  });

  const department = departments.find(d => d.id === departmentId);
  const isLoading = loadingDepts || loadingUsers;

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

  const getDeptHierarchy = (dept: Department): HierarchyNode[] => {
    const deptUsers = users.filter(u => u.dept === dept.name);
    
    const findChildren = (parentId: string | null): User[] => {
      return deptUsers.filter(u => u.reportsTo === parentId);
    };

    const buildTree = (user: User): HierarchyNode => {
      const children = findChildren(user.id);
      return {
        user,
        children: children.map(child => buildTree(child))
      };
    };

    const topLevel = deptUsers.filter(u => {
      if (dept.headId && u.id === dept.headId) return true;
      if (!u.reportsTo) return true;
      const manager = users.find(m => m.id === u.reportsTo);
      return !manager || manager.dept !== dept.name;
    });

    return topLevel.map(u => buildTree(u));
  };

  const expandAllNodes = (nodes: HierarchyNode[]) => {
    const getAllIds = (nodeList: HierarchyNode[]): string[] => {
      return nodeList.flatMap(n => [n.user.id, ...getAllIds(n.children)]);
    };
    setExpandedNodes(new Set(getAllIds(nodes)));
  };

  const collapseAllNodes = () => {
    setExpandedNodes(new Set());
  };

  const openUserProfile = (user: User, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedUser(user);
    setShowUserProfileDialog(true);
  };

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
            "flex items-center gap-3 p-4 rounded-lg border bg-card transition-colors",
            level === 0 && "border-primary/30 bg-primary/5",
            hasChildren && "cursor-pointer hover:bg-muted/50"
          )}
          style={{ marginLeft: `${level * 32}px` }}
          onClick={hasChildren ? () => toggleNodeExpanded(node.user.id) : undefined}
        >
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
          
          <div 
            className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-sm font-bold flex-shrink-0 cursor-pointer hover:ring-2 hover:ring-primary hover:ring-offset-2 transition-all"
            onClick={(e) => openUserProfile(node.user, e)}
            title={`View ${node.user.name}'s profile`}
          >
            {node.user.avatar ? (
              <img src={node.user.avatar} alt={node.user.name} className="w-full h-full rounded-full object-cover" />
            ) : (
              node.user.name.charAt(0)
            )}
          </div>
          
          <div className="flex-1 min-w-0">
            <p className="font-medium text-base truncate">{node.user.name}</p>
            <p className="text-sm text-muted-foreground truncate">{node.user.title || 'No title'}</p>
          </div>
          
          {hasChildren && (
            <Badge variant="outline" className="text-sm flex-shrink-0">
              {totalSubordinates} {totalSubordinates === 1 ? 'person' : 'people'}
            </Badge>
          )}
          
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
        
        {hasChildren && isExpanded && (
          <div className="mt-2 space-y-2 relative">
            <div 
              className="absolute left-0 top-0 bottom-4 w-px bg-border" 
              style={{ marginLeft: `${level * 32 + 16}px` }} 
            />
            {node.children.map(child => renderNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!department) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <Building2 className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-40" />
          <h2 className="text-xl font-semibold mb-2">Department Not Found</h2>
          <p className="text-muted-foreground mb-4">The department you're looking for doesn't exist.</p>
          <Link href="/departments">
            <Button variant="outline">Back to Departments</Button>
          </Link>
        </div>
      </div>
    );
  }

  const hierarchy = getDeptHierarchy(department);
  const totalMembers = users.filter(u => u.dept === department.name).length;

  return (
    <div className="p-6 space-y-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/dashboard" className="flex items-center gap-1">
                <Home className="w-4 h-4" />
                Home
              </Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/departments">Departments</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{department.name}</BreadcrumbPage>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Hierarchy</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <GitBranch className="w-8 h-8 text-primary" />
            {department.name} - Organization Hierarchy
          </h1>
          <p className="text-muted-foreground mt-1">
            {totalMembers} {totalMembers === 1 ? 'member' : 'members'} in this department
          </p>
        </div>
        <Link href="/departments">
          <Button variant="outline">Back to Departments</Button>
        </Link>
      </div>

      <Card>
        <CardContent className="pt-6">
          {hierarchy.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="w-16 h-16 mx-auto mb-4 opacity-40" />
              <p className="text-lg">No users found in this department</p>
            </div>
          ) : (
            <>
              <div className="flex gap-2 mb-6">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => expandAllNodes(hierarchy)}
                  className="gap-1"
                  data-testid="expand-all-btn"
                >
                  <ChevronDown className="w-4 h-4" />
                  Expand All
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={collapseAllNodes}
                  className="gap-1"
                  data-testid="collapse-all-btn"
                >
                  <ChevronRight className="w-4 h-4" />
                  Collapse All
                </Button>
              </div>
              <div className="space-y-3">
                {hierarchy.map(node => renderNode(node, 0))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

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
