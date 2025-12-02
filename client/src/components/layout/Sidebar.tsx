import { useState } from 'react';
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
  UserCircle,
  Menu,
  ChevronLeft
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

export function Sidebar() {
  const { currentUser, currentRole, logout, switchRole } = useStore();
  const [location] = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const links = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['super_admin', 'dept_admin', 'faculty', 'student', 'staff'] },
    { href: '/attendance', label: 'Attendance', icon: CalendarCheck, roles: ['faculty', 'dept_admin', 'student'] },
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
    <TooltipProvider delayDuration={0}>
      <aside className={cn(
        "bg-sidebar text-sidebar-foreground flex flex-col border-r border-sidebar-border h-screen sticky top-0 transition-all duration-300",
        isCollapsed ? "w-16" : "w-64"
      )}>
        <div className={cn(
          "border-b border-sidebar-border flex items-center",
          isCollapsed ? "p-3 justify-center" : "p-6 justify-between"
        )}>
          <div className={cn(
            "flex items-center gap-2 font-heading font-bold text-xl text-sidebar-primary-foreground",
            isCollapsed && "hidden"
          )}>
            <div className="w-8 h-8 rounded bg-sidebar-primary flex items-center justify-center shrink-0">
              C1
            </div>
            <span className="whitespace-nowrap">Campus One</span>
          </div>
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-2 rounded-md hover:bg-sidebar-accent transition-colors text-sidebar-foreground/70 hover:text-sidebar-foreground"
            data-testid="button-toggle-sidebar"
          >
            {isCollapsed ? <Menu className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>
        </div>

        {!isCollapsed && (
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
        )}

        <nav className={cn("flex-1 space-y-1", isCollapsed ? "px-2" : "px-3")}>
          {filteredLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location === link.href;
            
            const linkContent = (
              <Link 
                key={link.href} 
                href={link.href}
                className={cn(
                  "flex items-center rounded-md text-sm font-medium transition-colors",
                  isCollapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2.5",
                  isActive 
                    ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!isCollapsed && link.label}
              </Link>
            );

            if (isCollapsed) {
              return (
                <Tooltip key={link.href}>
                  <TooltipTrigger asChild>
                    {linkContent}
                  </TooltipTrigger>
                  <TooltipContent side="right" className="font-medium">
                    {link.label}
                  </TooltipContent>
                </Tooltip>
              );
            }

            return linkContent;
          })}
        </nav>

        <div className={cn("border-t border-sidebar-border", isCollapsed ? "p-2" : "p-4")}>
          {isCollapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Link 
                  href="/profile"
                  className="flex items-center justify-center p-2 rounded-md hover:bg-sidebar-accent/50 transition-colors cursor-pointer"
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
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p className="font-medium">{currentUser?.name}</p>
                <p className="text-xs text-muted-foreground">{currentUser?.email}</p>
              </TooltipContent>
            </Tooltip>
          ) : (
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
          )}
          
          {isCollapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button 
                  onClick={() => logout()}
                  className="w-full flex items-center justify-center p-2 text-sm text-destructive-foreground bg-destructive/10 hover:bg-destructive/20 rounded-md transition-colors"
                  data-testid="button-logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Sign Out</TooltipContent>
            </Tooltip>
          ) : (
            <button 
              onClick={() => logout()}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-destructive-foreground bg-destructive/10 hover:bg-destructive/20 rounded-md transition-colors"
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          )}
        </div>
      </aside>
    </TooltipProvider>
  );
}
