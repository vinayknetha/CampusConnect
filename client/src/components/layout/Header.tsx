import { useState, useEffect, useRef, useMemo } from 'react';
import { Bell, Search, BookOpen, Users, Building2, X, Check, CheckCheck, CalendarCheck, AlertTriangle, Info, CheckCircle } from 'lucide-react';
import { useStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLocation } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

interface SearchResult {
  id: string;
  type: 'course' | 'user' | 'department';
  title: string;
  subtitle?: string;
}

interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export function Header() {
  const { currentUser, currentRole } = useStore();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);

  const { data: notifications = [], isLoading: loadingNotifications } = useQuery<Notification[]>({
    queryKey: ['notifications', currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return [];
      const res = await fetch(`/api/notifications?userId=${currentUser.id}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!currentUser?.id,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const res = await fetch(`/api/notifications/${notificationId}/read`, {
        method: 'PATCH',
      });
      if (!res.ok) throw new Error('Failed to mark notification as read');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', currentUser?.id] });
    },
  });

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const { data: courses = [] } = useQuery<any[]>({
    queryKey: ['courses-search'],
    queryFn: async () => {
      const res = await fetch('/api/courses');
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 60000,
  });

  const { data: users = [] } = useQuery<any[]>({
    queryKey: ['users-search'],
    queryFn: async () => {
      const res = await fetch('/api/users');
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 60000,
  });

  const { data: departments = [] } = useQuery<any[]>({
    queryKey: ['departments-search'],
    queryFn: async () => {
      const res = await fetch('/api/departments');
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 60000,
  });

  const results = useMemo(() => {
    if (searchQuery.length < 2) {
      return [];
    }

    const query = searchQuery.toLowerCase();
    const searchResults: SearchResult[] = [];

    courses.forEach((course: any) => {
      if (course.code?.toLowerCase().includes(query) || course.name?.toLowerCase().includes(query)) {
        searchResults.push({
          id: course.id,
          type: 'course',
          title: `${course.code} - ${course.name}`,
          subtitle: 'Course',
        });
      }
    });

    users.forEach((user: any) => {
      if (user.name?.toLowerCase().includes(query) || user.email?.toLowerCase().includes(query)) {
        searchResults.push({
          id: user.id,
          type: 'user',
          title: user.name,
          subtitle: user.title || user.roles?.join(', '),
        });
      }
    });

    departments.forEach((dept: any) => {
      if (dept.name?.toLowerCase().includes(query) || dept.code?.toLowerCase().includes(query)) {
        searchResults.push({
          id: dept.id,
          type: 'department',
          title: dept.name,
          subtitle: 'Department',
        });
      }
    });

    return searchResults.slice(0, 8);
  }, [searchQuery, courses, users, departments]);

  useEffect(() => {
    setIsSearchOpen(results.length > 0 && searchQuery.length >= 2);
  }, [results.length, searchQuery.length]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleResultClick = (result: SearchResult) => {
    setSearchQuery('');
    setIsSearchOpen(false);
    
    switch (result.type) {
      case 'course':
        setLocation(`/courses/${result.id}`);
        break;
      case 'user':
        setLocation('/users');
        break;
      case 'department':
        setLocation('/departments');
        break;
    }
  };

  const getSearchIcon = (type: string) => {
    switch (type) {
      case 'course':
        return <BookOpen className="h-4 w-4 text-primary" />;
      case 'user':
        return <Users className="h-4 w-4 text-green-600" />;
      case 'department':
        return <Building2 className="h-4 w-4 text-purple-600" />;
      default:
        return null;
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-amber-600" />;
      case 'alert':
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case 'info':
      default:
        return <Info className="h-4 w-4 text-blue-600" />;
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.isRead) {
      markAsReadMutation.mutate(notification.id);
    }
  };

  return (
    <header className="h-16 border-b border-border bg-card px-6 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-4 w-1/3" ref={searchRef}>
        <div className="relative w-full max-w-md">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            type="search" 
            placeholder="Search courses, users, or departments..." 
            className="pl-9 pr-8 bg-muted/50 border-none focus-visible:ring-1"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => results.length > 0 && setIsSearchOpen(true)}
            data-testid="input-search"
          />
          {searchQuery && (
            <button
              onClick={() => { setSearchQuery(''); setIsSearchOpen(false); }}
              className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          
          {isSearchOpen && results.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-card border rounded-md shadow-lg max-h-80 overflow-y-auto z-50">
              {results.map((result) => (
                <button
                  key={`${result.type}-${result.id}`}
                  onClick={() => handleResultClick(result)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 text-left transition-colors"
                  data-testid={`search-result-${result.type}-${result.id}`}
                >
                  {getSearchIcon(result.type)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{result.title}</p>
                    {result.subtitle && (
                      <p className="text-xs text-muted-foreground truncate">{result.subtitle}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4" ref={notificationRef}>
        <div className="relative">
          <Button 
            variant="ghost" 
            size="icon" 
            className="relative"
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            data-testid="button-notifications"
          >
            <Bell className="h-5 w-5 text-muted-foreground" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-destructive text-destructive-foreground text-xs font-bold rounded-full flex items-center justify-center px-1">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Button>

          {isNotificationsOpen && (
            <div className="absolute top-full right-0 mt-2 w-80 bg-card border rounded-lg shadow-xl z-50 overflow-hidden">
              <div className="px-4 py-3 border-b bg-muted/50 flex items-center justify-between">
                <h3 className="font-semibold text-sm">Notifications</h3>
                {unreadCount > 0 && (
                  <span className="text-xs text-muted-foreground">{unreadCount} unread</span>
                )}
              </div>
              
              <ScrollArea className="max-h-96">
                {loadingNotifications ? (
                  <div className="p-4 text-center text-muted-foreground text-sm">
                    Loading...
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="p-8 text-center">
                    <Bell className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" />
                    <p className="text-muted-foreground text-sm">No notifications yet</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {notifications.slice(0, 10).map((notification) => (
                      <div
                        key={notification.id}
                        onClick={() => handleNotificationClick(notification)}
                        className={cn(
                          "px-4 py-3 cursor-pointer transition-colors hover:bg-muted/50",
                          !notification.isRead && "bg-primary/5"
                        )}
                        data-testid={`notification-${notification.id}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5">
                            {getNotificationIcon(notification.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className={cn(
                                "text-sm truncate",
                                !notification.isRead && "font-semibold"
                              )}>
                                {notification.title}
                              </p>
                              {!notification.isRead && (
                                <span className="w-2 h-2 bg-primary rounded-full flex-shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                              {notification.message}
                            </p>
                            <p className="text-xs text-muted-foreground/70 mt-1">
                              {formatTimeAgo(notification.createdAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
              
              <div className="px-4 py-2 border-t bg-muted/30 text-center">
                <button 
                  className="text-xs text-primary hover:underline"
                  onClick={() => {
                    setIsNotificationsOpen(false);
                    setLocation('/notifications');
                  }}
                  data-testid="button-view-all-notifications"
                >
                  View all notifications
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
