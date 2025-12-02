import { useStore } from '@/lib/store';
import { Link, useLocation } from 'wouter';
import { cn } from '@/lib/utils';
import { 
  LayoutDashboard, 
  Users, 
  Building2, 
  CalendarCheck, 
  AlertTriangle, 
  Settings, 
  BookOpen, 
  LogOut, 
  ShieldAlert,
  ChevronsUpDown,
  Check,
  Megaphone,
  ClipboardList,
  Calendar,
  UserCircle
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function Sidebar() {
  const { currentUser, currentRole, logout, switchRole } = useStore();
  const [location] = useLocation();

  const links = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['super_admin', 'dept_admin', 'faculty', 'student', 'staff'] },
    { href: '/attendance', label: 'Attendance', icon: CalendarCheck, roles: ['faculty', 'dept_admin'] },
    { href: '/courses', label: 'Courses', icon: BookOpen, roles: ['dept_admin', 'faculty', 'student'] },
    { href: '/calendar', label: 'Calendar', icon: Calendar, roles: ['faculty', 'student'] },
    { href: '/announcements', label: 'Announcements', icon: Megaphone, roles: ['super_admin', 'dept_admin', 'faculty', 'student', 'staff'] },
    { href: '/departments', label: 'Departments', icon: Building2, roles: ['super_admin'] },
    { href: '/users', label: currentRole === 'super_admin' ? 'Organization Chart' : 'My Team', icon: Users, roles: ['super_admin', 'dept_admin'] },
    { href: '/emergency', label: 'Emergency Alerts', icon: ShieldAlert, roles: ['super_admin'] },
    { href: '/surveys', label: 'Surveys', icon: ClipboardList, roles: ['super_admin', 'dept_admin', 'faculty', 'student', 'staff'] },
    { href: '/settings', label: 'Settings', icon: Settings, roles: ['super_admin'] },
  ];

  const filteredLinks = links.filter(link => link.roles.includes(currentRole || ''));

  return (
    <aside className="w-64 bg-sidebar text-sidebar-foreground flex flex-col border-r border-sidebar-border h-screen sticky top-0">
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-2 font-heading font-bold text-xl text-sidebar-primary-foreground">
          <div className="w-8 h-8 rounded bg-sidebar-primary flex items-center justify-center">
            C1
          </div>
          Campus One
        </div>
      </div>

      <div className="px-3 py-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md hover:bg-sidebar-accent transition-colors text-left">
              <div className="flex flex-col">
                <span className="text-xs font-medium text-sidebar-foreground/60 uppercase tracking-wider">Viewing as</span>
                <span className="text-sm font-bold capitalize text-sidebar-foreground">{currentRole?.replace('_', ' ')}</span>
              </div>
              <ChevronsUpDown className="w-4 h-4 text-sidebar-foreground/50" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="start">
            <DropdownMenuLabel>Switch Role</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {currentUser?.roles.map((role) => (
              <DropdownMenuItem 
                key={role}
                onClick={() => switchRole(role)}
                className="capitalize cursor-pointer"
              >
                {role.replace('_', ' ')}
                {currentRole === role && <Check className="ml-auto h-4 w-4" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {filteredLinks.map((link) => {
          const Icon = link.icon;
          const isActive = location === link.href;
          
          return (
            <Link 
              key={link.href} 
              href={link.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                isActive 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              )}
            >
              <Icon className="w-4 h-4" />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border">
        <Link 
          href="/profile"
          className="flex items-center gap-3 mb-4 px-2 py-2 -mx-2 rounded-md hover:bg-sidebar-accent/50 transition-colors cursor-pointer"
          data-testid="link-profile"
        >
          {currentUser?.avatar ? (
            <img 
              src={currentUser?.avatar} 
              alt={currentUser?.name} 
              className="w-8 h-8 rounded-full bg-sidebar-accent"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-sidebar-accent flex items-center justify-center">
              <UserCircle className="w-5 h-5 text-sidebar-foreground/60" />
            </div>
          )}
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-medium truncate">{currentUser?.name}</p>
            <p className="text-xs text-sidebar-foreground/60 truncate">{currentUser?.email}</p>
          </div>
        </Link>
        <button 
          onClick={() => logout()}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-destructive-foreground bg-destructive/10 hover:bg-destructive/20 rounded-md transition-colors"
          data-testid="button-logout"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
