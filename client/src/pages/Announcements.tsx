import { useState } from 'react';
import { useStore } from '@/lib/store';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  Building2,
  Filter,
  Search,
  Loader2
} from 'lucide-react';
import { format } from 'date-fns';

type Severity = 'info' | 'urgent' | 'emergency' | 'action_required';

interface Announcement {
  id: string;
  title: string;
  content: string;
  severity: Severity;
  targetAudience: string;
  departmentId?: string | null;
  createdBy: string;
  isActive: boolean;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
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

async function fetchAnnouncements(): Promise<Announcement[]> {
  const response = await fetch('/api/announcements');
  if (!response.ok) {
    throw new Error('Failed to fetch announcements');
  }
  return response.json();
}

async function createAnnouncement(data: {
  title: string;
  content: string;
  severity: Severity;
  targetAudience: string;
  createdBy: string;
}): Promise<Announcement> {
  const response = await fetch('/api/announcements', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error('Failed to create announcement');
  }
  return response.json();
}

function AnnouncementCard({ announcement }: { announcement: Announcement }) {
  const config = severityConfig[announcement.severity as Severity] || severityConfig.info;
  const Icon = config.icon;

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
              {announcement.targetAudience !== 'all' && (
                <Badge variant="secondary" className="text-xs capitalize">
                  {announcement.targetAudience}
                </Badge>
              )}
            </div>
            
            <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
              {announcement.content}
            </p>
            
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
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
  const [newAnnouncement, setNewAnnouncement] = useState({
    title: '',
    content: '',
    severity: 'info' as Severity,
    targetAudience: 'all',
  });

  const canCreate = currentRole === 'super_admin' || currentRole === 'dept_admin';

  const { data: announcements = [], isLoading, error } = useQuery({
    queryKey: ['announcements'],
    queryFn: fetchAnnouncements,
  });

  const createMutation = useMutation({
    mutationFn: createAnnouncement,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
      setIsDialogOpen(false);
      setNewAnnouncement({ title: '', content: '', severity: 'info', targetAudience: 'all' });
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

  const handleSubmit = () => {
    if (!newAnnouncement.title || !newAnnouncement.content) {
      toast({
        title: "Validation Error",
        description: "Please fill in both title and content.",
        variant: "destructive",
      });
      return;
    }

    createMutation.mutate({
      ...newAnnouncement,
      createdBy: currentUser?.id || 'system',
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
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="create-announcement-btn">
                  <Plus className="w-4 h-4 mr-2" />
                  New Announcement
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Create Announcement</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title</Label>
                    <Input
                      id="title"
                      placeholder="Enter announcement title"
                      value={newAnnouncement.title}
                      onChange={(e) => setNewAnnouncement(prev => ({ ...prev, title: e.target.value }))}
                      data-testid="input-announcement-title"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="content">Content</Label>
                    <Textarea
                      id="content"
                      placeholder="Enter announcement content..."
                      rows={4}
                      value={newAnnouncement.content}
                      onChange={(e) => setNewAnnouncement(prev => ({ ...prev, content: e.target.value }))}
                      data-testid="input-announcement-content"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Severity</Label>
                      <Select 
                        value={newAnnouncement.severity}
                        onValueChange={(value) => setNewAnnouncement(prev => ({ ...prev, severity: value as Severity }))}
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

                    <div className="space-y-2">
                      <Label>Target Audience</Label>
                      <Select 
                        value={newAnnouncement.targetAudience}
                        onValueChange={(value) => setNewAnnouncement(prev => ({ ...prev, targetAudience: value }))}
                      >
                        <SelectTrigger data-testid="select-audience">
                          <SelectValue placeholder="Select audience" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Everyone</SelectItem>
                          <SelectItem value="students">Students Only</SelectItem>
                          <SelectItem value="faculty">Faculty Only</SelectItem>
                          <SelectItem value="dept_admin">Department Admins</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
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
                <AnnouncementCard key={announcement.id} announcement={announcement} />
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
