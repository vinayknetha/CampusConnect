import { useState } from 'react';
import { USERS } from '@/lib/store';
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
  User, 
  Briefcase,
  GraduationCap,
  Building2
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

// Recursive component to render the tree
const OrgNode = ({ user, allUsers, level = 0 }: { user: typeof USERS[0], allUsers: typeof USERS, level?: number }) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const directReports = allUsers.filter(u => u.reportsTo === user.id);
  const hasReports = directReports.length > 0;

  const roleColor = (roles: string[]) => {
    if (roles.includes('super_admin')) return 'bg-purple-100 text-purple-700 border-purple-200';
    if (roles.includes('dept_admin')) return 'bg-blue-100 text-blue-700 border-blue-200';
    if (roles.includes('faculty')) return 'bg-amber-100 text-amber-700 border-amber-200';
    return 'bg-green-100 text-green-700 border-green-200';
  };

  return (
    <div className="relative">
      <div 
        className={cn(
          "flex items-center gap-4 p-4 rounded-lg border bg-card hover:shadow-md transition-all mb-3 relative z-10 group",
          level > 0 && "ml-8"
        )}
      >
        {/* Connector Lines for Tree Structure */}
        {level > 0 && (
          <div className="absolute -left-8 top-1/2 w-8 h-px bg-border -z-10" />
        )}
        {level > 0 && (
          <div className="absolute -left-8 -top-4 bottom-1/2 w-px bg-border -z-10" />
        )}

        <div className="flex items-center gap-2">
          {hasReports ? (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-6 w-6 p-0 hover:bg-muted"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </Button>
          ) : (
            <div className="w-6" /> 
          )}
          
          <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full border-2 border-background shadow-sm" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
             <h4 className="font-bold text-sm truncate">{user.name}</h4>
             {user.roles.map(role => (
               <Badge key={role} variant="outline" className={cn("text-[10px] px-1.5 py-0 h-5 uppercase", roleColor([role]))}>
                 {role.replace('_', ' ')}
               </Badge>
             ))}
          </div>
          <p className="text-xs text-muted-foreground flex items-center gap-2">
            <Briefcase className="w-3 h-3" /> {user.title || 'Member'} 
            {user.dept && <span className="flex items-center gap-1 ml-2"><Building2 className="w-3 h-3" /> {user.dept}</span>}
          </p>
        </div>

        <div className="hidden md:flex items-center gap-4 text-sm text-muted-foreground mr-4">
           <div className="text-right">
              <div className="text-xs">Direct Reports</div>
              <div className="font-bold text-foreground">{directReports.length}</div>
           </div>
           <div className="text-right w-24">
              <div className="text-xs">Status</div>
              <div className="font-bold text-green-600 flex items-center justify-end gap-1">
                 <div className="w-2 h-2 bg-green-500 rounded-full" /> Active
              </div>
           </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity">
              <MoreHorizontal className="w-4 h-4" />
            </DropdownMenuTrigger>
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

      {/* Recursively render children */}
      {isExpanded && hasReports && (
        <div className="relative">
           {/* Vertical line connecting children */}
           <div className="absolute left-4 top-0 bottom-4 w-px bg-border -z-10 ml-8" />
           
           {directReports.map(report => (
             <OrgNode key={report.id} user={report} allUsers={allUsers} level={level + 1} />
           ))}
        </div>
      )}
    </div>
  );
};

export default function UsersPage() {
  // Find root users (those who don't report to anyone visible in this list, or top level)
  // In this mock data, u1 is top level.
  const rootUsers = USERS.filter(u => !u.reportsTo);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground">Organization Structure</h1>
          <p className="text-muted-foreground">
            Manage users, roles, and reporting hierarchies.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2">
             <Filter className="w-4 h-4" /> Filter
          </Button>
          <Button className="gap-2">
             <Plus className="w-4 h-4" /> Add User
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
           <div className="flex items-center justify-between">
              <CardTitle>Hierarchy Map</CardTitle>
              <div className="relative w-64">
                 <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                 <Input placeholder="Search users..." className="pl-8" />
              </div>
           </div>
           <CardDescription>Interactive organization chart showing reporting lines.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto pb-8">
           <div className="min-w-[600px]">
              {rootUsers.map(user => (
                 <OrgNode key={user.id} user={user} allUsers={USERS} />
              ))}
           </div>
        </CardContent>
      </Card>
    </div>
  );
}
