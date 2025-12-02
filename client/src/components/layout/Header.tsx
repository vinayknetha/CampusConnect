import { useState, useEffect, useRef, useMemo } from 'react';
import { Bell, Search, BookOpen, Users, Building2, X } from 'lucide-react';
import { useStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';

interface SearchResult {
  id: string;
  type: 'course' | 'user' | 'department';
  title: string;
  subtitle?: string;
}

export function Header() {
  const { currentUser, currentRole } = useStore();
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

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
    setIsOpen(results.length > 0 && searchQuery.length >= 2);
  }, [results.length, searchQuery.length]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleResultClick = (result: SearchResult) => {
    setSearchQuery('');
    setIsOpen(false);
    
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

  const getIcon = (type: string) => {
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
            onFocus={() => results.length > 0 && setIsOpen(true)}
            data-testid="input-search"
          />
          {searchQuery && (
            <button
              onClick={() => { setSearchQuery(''); setIsOpen(false); }}
              className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          
          {isOpen && results.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-card border rounded-md shadow-lg max-h-80 overflow-y-auto z-50">
              {results.map((result) => (
                <button
                  key={`${result.type}-${result.id}`}
                  onClick={() => handleResultClick(result)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 text-left transition-colors"
                  data-testid={`search-result-${result.type}-${result.id}`}
                >
                  {getIcon(result.type)}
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

      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5 text-muted-foreground" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-destructive rounded-full border-2 border-card" />
        </Button>
      </div>
    </header>
  );
}
