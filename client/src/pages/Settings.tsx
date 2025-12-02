import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { 
  Settings as SettingsIcon, Building2, Calendar, Globe, ChevronDown, 
  Plus, Trash2, Edit2, Save, X, Loader2, GraduationCap
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface Holiday {
  id: string;
  name: string;
  date: string;
  isRecurring: boolean;
  createdAt: string;
  createdBy?: string;
}

interface Building {
  id: string;
  name: string;
  code: string;
  address?: string;
  floors?: number;
  isActive: boolean;
  createdAt: string;
}

const TIMEZONES = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Phoenix', label: 'Arizona Time (MST)' },
  { value: 'America/Anchorage', label: 'Alaska Time (AKT)' },
  { value: 'Pacific/Honolulu', label: 'Hawaii Time (HST)' },
  { value: 'UTC', label: 'Coordinated Universal Time (UTC)' },
  { value: 'Europe/London', label: 'British Time (GMT/BST)' },
  { value: 'Europe/Paris', label: 'Central European Time (CET)' },
  { value: 'Asia/Tokyo', label: 'Japan Standard Time (JST)' },
  { value: 'Asia/Shanghai', label: 'China Standard Time (CST)' },
  { value: 'Asia/Kolkata', label: 'India Standard Time (IST)' },
  { value: 'Australia/Sydney', label: 'Australian Eastern Time (AET)' },
];

const SEMESTERS = ['Fall', 'Spring', 'Summer', 'Winter'];

export default function Settings() {
  const { currentUser, currentRole } = useStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [orgSettingsOpen, setOrgSettingsOpen] = useState(true);
  const [academicSettingsOpen, setAcademicSettingsOpen] = useState(true);
  const [timezoneSettingsOpen, setTimezoneSettingsOpen] = useState(true);
  const [holidaysOpen, setHolidaysOpen] = useState(true);
  const [buildingsOpen, setBuildingsOpen] = useState(true);
  
  const [orgName, setOrgName] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [currentSemester, setCurrentSemester] = useState('');
  const [semesterStartDate, setSemesterStartDate] = useState('');
  const [semesterEndDate, setSemesterEndDate] = useState('');
  const [timezone, setTimezone] = useState('');
  
  const [newHolidayOpen, setNewHolidayOpen] = useState(false);
  const [newHolidayName, setNewHolidayName] = useState('');
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayRecurring, setNewHolidayRecurring] = useState(false);
  
  const [newBuildingOpen, setNewBuildingOpen] = useState(false);
  const [newBuildingName, setNewBuildingName] = useState('');
  const [newBuildingCode, setNewBuildingCode] = useState('');
  const [newBuildingAddress, setNewBuildingAddress] = useState('');
  const [newBuildingFloors, setNewBuildingFloors] = useState('');
  const [newBuildingClassrooms, setNewBuildingClassrooms] = useState('');
  
  const [editingBuilding, setEditingBuilding] = useState<Building | null>(null);
  
  const isSuperAdmin = currentRole === 'super_admin';

  const getAuthHeaders = () => ({
    'Content-Type': 'application/json',
    'X-User-Id': currentUser?.id || '',
    'X-User-Role': currentRole || '',
  });

  const { data: settings = {}, isLoading: settingsLoading } = useQuery({
    queryKey: ['/api/settings'],
    queryFn: async () => {
      const res = await fetch('/api/settings', { headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Failed to fetch settings');
      return res.json();
    },
    enabled: isSuperAdmin,
  });

  const { data: holidays = [], isLoading: holidaysLoading } = useQuery({
    queryKey: ['/api/holidays'],
    queryFn: async () => {
      const res = await fetch('/api/holidays', { headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Failed to fetch holidays');
      return res.json();
    },
    enabled: isSuperAdmin,
  });

  const { data: buildings = [], isLoading: buildingsLoading } = useQuery({
    queryKey: ['/api/buildings'],
    queryFn: async () => {
      const res = await fetch('/api/buildings', { headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Failed to fetch buildings');
      return res.json();
    },
    enabled: isSuperAdmin,
  });

  useEffect(() => {
    if (settings) {
      setOrgName(settings.organization_name || '');
      setAcademicYear(settings.academic_year || new Date().getFullYear().toString());
      setCurrentSemester(settings.current_semester || 'Fall');
      setSemesterStartDate(settings.semester_start_date || '');
      setSemesterEndDate(settings.semester_end_date || '');
      setTimezone(settings.timezone || 'America/New_York');
    }
  }, [settings]);

  const saveSettingsMutation = useMutation({
    mutationFn: async (settingsToSave: Record<string, string>) => {
      const res = await fetch('/api/settings/batch', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ settings: settingsToSave, updatedBy: currentUser?.id }),
      });
      if (!res.ok) throw new Error('Failed to save settings');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/settings'] });
      toast({ title: 'Settings saved', description: 'Your changes have been saved successfully.' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to save settings', variant: 'destructive' });
    },
  });

  const createHolidayMutation = useMutation({
    mutationFn: async (holiday: { name: string; date: string; isRecurring: boolean }) => {
      const res = await fetch('/api/holidays', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ ...holiday, createdBy: currentUser?.id }),
      });
      if (!res.ok) throw new Error('Failed to create holiday');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/holidays'] });
      setNewHolidayOpen(false);
      setNewHolidayName('');
      setNewHolidayDate('');
      setNewHolidayRecurring(false);
      toast({ title: 'Holiday added', description: 'The holiday has been added successfully.' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to add holiday', variant: 'destructive' });
    },
  });

  const deleteHolidayMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/holidays/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Failed to delete holiday');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/holidays'] });
      toast({ title: 'Holiday removed', description: 'The holiday has been removed successfully.' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to remove holiday', variant: 'destructive' });
    },
  });

  const createBuildingMutation = useMutation({
    mutationFn: async (building: { name: string; code: string; address?: string; floors?: number }) => {
      const res = await fetch('/api/buildings', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(building),
      });
      if (!res.ok) throw new Error('Failed to create building');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/buildings'] });
      setNewBuildingOpen(false);
      setNewBuildingName('');
      setNewBuildingCode('');
      setNewBuildingAddress('');
      setNewBuildingFloors('');
      setNewBuildingClassrooms('');
      toast({ title: 'Building added', description: 'The building has been added successfully.' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to add building', variant: 'destructive' });
    },
  });

  const updateBuildingMutation = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Building> & { id: string }) => {
      const res = await fetch(`/api/buildings/${id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error('Failed to update building');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/buildings'] });
      setEditingBuilding(null);
      toast({ title: 'Building updated', description: 'The building has been updated successfully.' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to update building', variant: 'destructive' });
    },
  });

  const deleteBuildingMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/buildings/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Failed to delete building');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/buildings'] });
      toast({ title: 'Building removed', description: 'The building has been removed successfully.' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to remove building', variant: 'destructive' });
    },
  });

  const handleSaveOrgSettings = () => {
    saveSettingsMutation.mutate({ organization_name: orgName });
  };

  const handleSaveAcademicSettings = () => {
    const settingsToSave: Record<string, string> = { 
      academic_year: academicYear, 
      current_semester: currentSemester 
    };
    if (semesterStartDate) settingsToSave.semester_start_date = semesterStartDate;
    if (semesterEndDate) settingsToSave.semester_end_date = semesterEndDate;
    saveSettingsMutation.mutate(settingsToSave);
  };

  const handleSaveTimezone = () => {
    saveSettingsMutation.mutate({ timezone });
  };

  const handleAddHoliday = () => {
    if (!newHolidayName.trim() || !newHolidayDate) {
      toast({ title: 'Validation Error', description: 'Please enter holiday name and date', variant: 'destructive' });
      return;
    }
    createHolidayMutation.mutate({
      name: newHolidayName.trim(),
      date: newHolidayDate,
      isRecurring: newHolidayRecurring,
    });
  };

  const handleAddBuilding = () => {
    if (!newBuildingName.trim() || !newBuildingCode.trim()) {
      toast({ title: 'Validation Error', description: 'Please enter building name and code', variant: 'destructive' });
      return;
    }
    createBuildingMutation.mutate({
      name: newBuildingName.trim(),
      code: newBuildingCode.trim(),
      address: newBuildingAddress.trim() || undefined,
      floors: newBuildingFloors ? parseInt(newBuildingFloors) : undefined,
      classrooms: newBuildingClassrooms ? parseInt(newBuildingClassrooms) : undefined,
    });
  };

  if (!isSuperAdmin) {
    return (
      <div className="flex items-center justify-center h-96">
        <Card className="p-8 text-center">
          <SettingsIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-xl font-semibold mb-2">Access Restricted</h2>
          <p className="text-muted-foreground">Only Super Admins can access system settings.</p>
        </Card>
      </div>
    );
  }

  const isLoading = settingsLoading || holidaysLoading || buildingsLoading;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground" data-testid="text-settings-title">System Settings</h1>
          <p className="text-muted-foreground mt-1">Manage organization configuration, academic settings, and more</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Organization Settings */}
          <Collapsible open={orgSettingsOpen} onOpenChange={setOrgSettingsOpen}>
            <Card>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">Organization</CardTitle>
                        <CardDescription>Configure your institution's basic information</CardDescription>
                      </div>
                    </div>
                    <ChevronDown className={cn("h-5 w-5 text-muted-foreground transition-transform", orgSettingsOpen && "rotate-180")} />
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent className="pt-0 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="org-name">Organization Name</Label>
                    <Input
                      id="org-name"
                      data-testid="input-org-name"
                      placeholder="Enter organization name"
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                    />
                  </div>
                  <Button 
                    onClick={handleSaveOrgSettings}
                    disabled={saveSettingsMutation.isPending}
                    data-testid="button-save-org"
                  >
                    {saveSettingsMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Changes
                  </Button>
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>

          {/* Academic Settings */}
          <Collapsible open={academicSettingsOpen} onOpenChange={setAcademicSettingsOpen}>
            <Card>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <GraduationCap className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">Academic Year & Semester</CardTitle>
                        <CardDescription>Set the current academic year and semester</CardDescription>
                      </div>
                    </div>
                    <ChevronDown className={cn("h-5 w-5 text-muted-foreground transition-transform", academicSettingsOpen && "rotate-180")} />
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent className="pt-0 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="academic-year">Academic Year</Label>
                      <Select value={academicYear} onValueChange={setAcademicYear}>
                        <SelectTrigger id="academic-year" data-testid="select-academic-year">
                          <SelectValue placeholder="Select year" />
                        </SelectTrigger>
                        <SelectContent>
                          {[...Array(5)].map((_, i) => {
                            const year = new Date().getFullYear() - 2 + i;
                            return (
                              <SelectItem key={year} value={year.toString()}>
                                {year} - {year + 1}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="semester">Current Semester</Label>
                      <Select value={currentSemester} onValueChange={setCurrentSemester}>
                        <SelectTrigger id="semester" data-testid="select-semester">
                          <SelectValue placeholder="Select semester" />
                        </SelectTrigger>
                        <SelectContent>
                          {SEMESTERS.map((sem) => (
                            <SelectItem key={sem} value={sem}>{sem}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="semester-start">Semester Start Date</Label>
                      <Input
                        id="semester-start"
                        type="date"
                        data-testid="input-semester-start"
                        value={semesterStartDate}
                        onChange={(e) => setSemesterStartDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="semester-end">Semester End Date</Label>
                      <Input
                        id="semester-end"
                        type="date"
                        data-testid="input-semester-end"
                        value={semesterEndDate}
                        onChange={(e) => setSemesterEndDate(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button 
                    onClick={handleSaveAcademicSettings}
                    disabled={saveSettingsMutation.isPending}
                    data-testid="button-save-academic"
                  >
                    {saveSettingsMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Changes
                  </Button>
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>

          {/* Timezone Settings */}
          <Collapsible open={timezoneSettingsOpen} onOpenChange={setTimezoneSettingsOpen}>
            <Card>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Globe className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">Timezone</CardTitle>
                        <CardDescription>Set the system timezone for attendance tracking</CardDescription>
                      </div>
                    </div>
                    <ChevronDown className={cn("h-5 w-5 text-muted-foreground transition-transform", timezoneSettingsOpen && "rotate-180")} />
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent className="pt-0 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="timezone">System Timezone</Label>
                    <Select value={timezone} onValueChange={setTimezone}>
                      <SelectTrigger id="timezone" data-testid="select-timezone">
                        <SelectValue placeholder="Select timezone" />
                      </SelectTrigger>
                      <SelectContent>
                        {TIMEZONES.map((tz) => (
                          <SelectItem key={tz.value} value={tz.value}>{tz.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button 
                    onClick={handleSaveTimezone}
                    disabled={saveSettingsMutation.isPending}
                    data-testid="button-save-timezone"
                  >
                    {saveSettingsMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Changes
                  </Button>
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>

          {/* Holidays */}
          <Collapsible open={holidaysOpen} onOpenChange={setHolidaysOpen}>
            <Card>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Calendar className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">Holidays</CardTitle>
                        <CardDescription>Manage holidays when attendance will not be captured</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{holidays.length} holidays</Badge>
                      <ChevronDown className={cn("h-5 w-5 text-muted-foreground transition-transform", holidaysOpen && "rotate-180")} />
                    </div>
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent className="pt-0 space-y-4">
                  <div className="flex justify-end">
                    <Dialog open={newHolidayOpen} onOpenChange={setNewHolidayOpen}>
                      <DialogTrigger asChild>
                        <Button data-testid="button-add-holiday">
                          <Plus className="h-4 w-4 mr-2" />
                          Add Holiday
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Add New Holiday</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label htmlFor="holiday-name">Holiday Name</Label>
                            <Input
                              id="holiday-name"
                              data-testid="input-holiday-name"
                              placeholder="e.g., Thanksgiving Day"
                              value={newHolidayName}
                              onChange={(e) => setNewHolidayName(e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="holiday-date">Date</Label>
                            <Input
                              id="holiday-date"
                              type="date"
                              data-testid="input-holiday-date"
                              value={newHolidayDate}
                              onChange={(e) => setNewHolidayDate(e.target.value)}
                            />
                          </div>
                          <div className="flex items-center space-x-2">
                            <Switch
                              id="holiday-recurring"
                              data-testid="switch-holiday-recurring"
                              checked={newHolidayRecurring}
                              onCheckedChange={setNewHolidayRecurring}
                            />
                            <Label htmlFor="holiday-recurring">Recurring yearly</Label>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setNewHolidayOpen(false)}>Cancel</Button>
                          <Button 
                            onClick={handleAddHoliday}
                            disabled={createHolidayMutation.isPending}
                            data-testid="button-save-holiday"
                          >
                            {createHolidayMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                            Add Holiday
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                  
                  {holidays.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Calendar className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p>No holidays configured</p>
                      <p className="text-sm">Add holidays to prevent attendance tracking on those days</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {holidays.map((holiday: Holiday) => (
                        <div 
                          key={holiday.id}
                          className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                          data-testid={`holiday-item-${holiday.id}`}
                        >
                          <div className="flex items-center gap-3">
                            <Calendar className="h-5 w-5 text-primary" />
                            <div>
                              <p className="font-medium">{holiday.name}</p>
                              <p className="text-sm text-muted-foreground">
                                {format(new Date(holiday.date), 'MMMM d, yyyy')}
                                {holiday.isRecurring && (
                                  <Badge variant="outline" className="ml-2 text-xs">Recurring</Badge>
                                )}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteHolidayMutation.mutate(holiday.id)}
                            disabled={deleteHolidayMutation.isPending}
                            data-testid={`button-delete-holiday-${holiday.id}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>

          {/* Buildings */}
          <Collapsible open={buildingsOpen} onOpenChange={setBuildingsOpen}>
            <Card>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">Buildings</CardTitle>
                        <CardDescription>Manage campus buildings and locations</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{buildings.length} buildings</Badge>
                      <ChevronDown className={cn("h-5 w-5 text-muted-foreground transition-transform", buildingsOpen && "rotate-180")} />
                    </div>
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent className="pt-0 space-y-4">
                  <div className="flex justify-end">
                    <Dialog open={newBuildingOpen} onOpenChange={setNewBuildingOpen}>
                      <DialogTrigger asChild>
                        <Button data-testid="button-add-building">
                          <Plus className="h-4 w-4 mr-2" />
                          Add Building
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Add New Building</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="building-name">Building Name</Label>
                              <Input
                                id="building-name"
                                data-testid="input-building-name"
                                placeholder="e.g., Science Hall"
                                value={newBuildingName}
                                onChange={(e) => setNewBuildingName(e.target.value)}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="building-code">Building Code</Label>
                              <Input
                                id="building-code"
                                data-testid="input-building-code"
                                placeholder="e.g., SCI-A"
                                value={newBuildingCode}
                                onChange={(e) => setNewBuildingCode(e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="building-address">Address (Optional)</Label>
                            <Input
                              id="building-address"
                              data-testid="input-building-address"
                              placeholder="Building address"
                              value={newBuildingAddress}
                              onChange={(e) => setNewBuildingAddress(e.target.value)}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="building-floors">Number of Floors</Label>
                              <Input
                                id="building-floors"
                                type="number"
                                data-testid="input-building-floors"
                                placeholder="e.g., 5"
                                value={newBuildingFloors}
                                onChange={(e) => setNewBuildingFloors(e.target.value)}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="building-classrooms">Teaching Classrooms</Label>
                              <Input
                                id="building-classrooms"
                                type="number"
                                data-testid="input-building-classrooms"
                                placeholder="e.g., 20"
                                value={newBuildingClassrooms}
                                onChange={(e) => setNewBuildingClassrooms(e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setNewBuildingOpen(false)}>Cancel</Button>
                          <Button 
                            onClick={handleAddBuilding}
                            disabled={createBuildingMutation.isPending}
                            data-testid="button-save-building"
                          >
                            {createBuildingMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                            Add Building
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>

                  {buildings.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Building2 className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p>No buildings configured</p>
                      <p className="text-sm">Add buildings for location tracking and room management</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {buildings.map((building: Building) => (
                        <Card 
                          key={building.id} 
                          className={cn("transition-colors", !building.isActive && "opacity-60")}
                          data-testid={`building-card-${building.id}`}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                                  <Building2 className="h-5 w-5 text-primary" />
                                </div>
                                <div>
                                  <p className="font-semibold">{building.name}</p>
                                  <p className="text-sm text-muted-foreground">{building.code}</p>
                                </div>
                              </div>
                              <div className="flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setEditingBuilding(building)}
                                  data-testid={`button-edit-building-${building.id}`}
                                >
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => deleteBuildingMutation.mutate(building.id)}
                                  disabled={deleteBuildingMutation.isPending}
                                  data-testid={`button-delete-building-${building.id}`}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </div>
                            {(building.address || building.floors || building.classrooms) && (
                              <div className="mt-3 pt-3 border-t space-y-1">
                                {building.address && (
                                  <p className="text-sm text-muted-foreground">{building.address}</p>
                                )}
                                <div className="flex gap-4 text-sm text-muted-foreground">
                                  {building.floors && (
                                    <span>{building.floors} floors</span>
                                  )}
                                  {building.classrooms && (
                                    <span>{building.classrooms} classrooms</span>
                                  )}
                                </div>
                              </div>
                            )}
                            <div className="mt-2 flex items-center gap-2">
                              <Badge variant={building.isActive ? "default" : "secondary"}>
                                {building.isActive ? 'Active' : 'Inactive'}
                              </Badge>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>

          {/* Edit Building Dialog */}
          <Dialog open={!!editingBuilding} onOpenChange={() => setEditingBuilding(null)}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Building</DialogTitle>
              </DialogHeader>
              {editingBuilding && (
                <div className="space-y-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit-building-name">Building Name</Label>
                      <Input
                        id="edit-building-name"
                        data-testid="input-edit-building-name"
                        value={editingBuilding.name}
                        onChange={(e) => setEditingBuilding({ ...editingBuilding, name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="edit-building-code">Building Code</Label>
                      <Input
                        id="edit-building-code"
                        data-testid="input-edit-building-code"
                        value={editingBuilding.code}
                        onChange={(e) => setEditingBuilding({ ...editingBuilding, code: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-building-address">Address</Label>
                    <Input
                      id="edit-building-address"
                      data-testid="input-edit-building-address"
                      value={editingBuilding.address || ''}
                      onChange={(e) => setEditingBuilding({ ...editingBuilding, address: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit-building-floors">Number of Floors</Label>
                      <Input
                        id="edit-building-floors"
                        type="number"
                        data-testid="input-edit-building-floors"
                        value={editingBuilding.floors || ''}
                        onChange={(e) => setEditingBuilding({ ...editingBuilding, floors: parseInt(e.target.value) || undefined })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="edit-building-classrooms">Teaching Classrooms</Label>
                      <Input
                        id="edit-building-classrooms"
                        type="number"
                        data-testid="input-edit-building-classrooms"
                        value={editingBuilding.classrooms || ''}
                        onChange={(e) => setEditingBuilding({ ...editingBuilding, classrooms: parseInt(e.target.value) || undefined })}
                      />
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="edit-building-active"
                      data-testid="switch-edit-building-active"
                      checked={editingBuilding.isActive}
                      onCheckedChange={(checked) => setEditingBuilding({ ...editingBuilding, isActive: checked })}
                    />
                    <Label htmlFor="edit-building-active">Active</Label>
                  </div>
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setEditingBuilding(null)}>Cancel</Button>
                <Button 
                  onClick={() => {
                    if (editingBuilding) {
                      updateBuildingMutation.mutate({
                        id: editingBuilding.id,
                        name: editingBuilding.name,
                        code: editingBuilding.code,
                        address: editingBuilding.address,
                        floors: editingBuilding.floors,
                        classrooms: editingBuilding.classrooms,
                        isActive: editingBuilding.isActive,
                      });
                    }
                  }}
                  disabled={updateBuildingMutation.isPending}
                  data-testid="button-update-building"
                >
                  {updateBuildingMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Save Changes
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      )}
    </div>
  );
}
