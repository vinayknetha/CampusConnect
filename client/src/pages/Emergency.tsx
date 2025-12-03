import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  AlertTriangle, 
  Send, 
  CheckCircle2, 
  Plus, 
  Clock, 
  Users, 
  XCircle,
  Flame,
  CloudRain,
  Shield,
  Stethoscope,
  Bell,
  RefreshCw
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import type { EmergencyAlert } from '@shared/schema';

const alertTypeConfig: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  fire: { label: 'Fire Emergency', icon: <Flame className="w-4 h-4" />, color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30' },
  weather: { label: 'Severe Weather', icon: <CloudRain className="w-4 h-4" />, color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30' },
  security: { label: 'Security Lockdown', icon: <Shield className="w-4 h-4" />, color: 'text-red-600 bg-red-100 dark:bg-red-900/30' },
  medical: { label: 'Medical Emergency', icon: <Stethoscope className="w-4 h-4" />, color: 'text-pink-600 bg-pink-100 dark:bg-pink-900/30' },
  drill: { label: 'Drill / Test', icon: <Bell className="w-4 h-4" />, color: 'text-gray-600 bg-gray-100 dark:bg-gray-800' },
};

const targetAudienceLabels: Record<string, string> = {
  all: 'All Campus',
  students: 'Students Only',
  faculty: 'Faculty & Staff Only',
  building_a: 'Building A Only',
};

export default function Emergency() {
  const { currentUser } = useStore();
  const queryClient = useQueryClient();
  const [showComposeDialog, setShowComposeDialog] = useState(false);
  const [formData, setFormData] = useState({
    type: 'fire',
    targetAudience: 'all',
    subject: '',
    message: '',
  });

  const { data: alerts = [], isLoading } = useQuery<EmergencyAlert[]>({
    queryKey: ['emergency-alerts'],
    queryFn: async () => {
      const res = await fetch('/api/alerts');
      if (!res.ok) throw new Error('Failed to fetch alerts');
      return res.json();
    },
  });

  const createAlertMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          broadcastBy: currentUser?.id,
          createdBy: currentUser?.id,
        }),
      });
      if (!res.ok) throw new Error('Failed to create alert');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emergency-alerts'] });
      setShowComposeDialog(false);
      setFormData({ type: 'fire', targetAudience: 'all', subject: '', message: '' });
    },
  });

  const resolveAlertMutation = useMutation({
    mutationFn: async (alertId: string) => {
      const res = await fetch(`/api/alerts/${alertId}/resolve`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error('Failed to resolve alert');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emergency-alerts'] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.subject.trim() || !formData.message.trim()) return;
    createAlertMutation.mutate(formData);
  };

  const activeAlerts = alerts.filter(a => a.status === 'active');
  const inactiveAlerts = alerts.filter(a => a.status !== 'active');

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-destructive" />
            </div>
            <div>
              <h1 className="text-3xl font-heading font-bold text-foreground">Emergency Alerts</h1>
              <p className="text-muted-foreground">
                Manage and broadcast emergency alerts across campus
              </p>
            </div>
          </div>
        </div>
        
        <Button 
          className="gap-2 bg-destructive hover:bg-destructive/90"
          onClick={() => setShowComposeDialog(true)}
          data-testid="button-add-new-alert"
        >
          <Plus className="w-4 h-4" />
          Add New Alert
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-900/50">
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-red-700 dark:text-red-400">{activeAlerts.length}</div>
            <div className="text-sm text-red-600 dark:text-red-500">Active Alerts</div>
          </CardContent>
        </Card>
        <Card className="bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700">
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-gray-700 dark:text-gray-300">{inactiveAlerts.length}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Resolved</div>
          </CardContent>
        </Card>
        <Card className="bg-card border">
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold text-foreground">{alerts.length}</div>
            <div className="text-sm text-muted-foreground">Total Alerts</div>
          </CardContent>
        </Card>
      </div>

      {activeAlerts.length > 0 && (
        <Card className="border-destructive/50 shadow-lg shadow-destructive/5">
          <CardHeader className="bg-destructive/5 border-b border-destructive/10">
            <CardTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Active Alerts ({activeAlerts.length})
            </CardTitle>
            <CardDescription>
              These alerts are currently being broadcast to the campus
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Broadcast Time</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activeAlerts.map((alert) => {
                  const typeConfig = alertTypeConfig[alert.type] || alertTypeConfig.drill;
                  return (
                    <TableRow key={alert.id} data-testid={`row-alert-${alert.id}`}>
                      <TableCell>
                        <Badge variant="outline" className={cn("gap-1", typeConfig.color)}>
                          {typeConfig.icon}
                          {typeConfig.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{alert.subject}</p>
                          <p className="text-xs text-muted-foreground line-clamp-1">{alert.message}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-1 text-sm">
                          <Users className="w-3 h-3" />
                          {targetAudienceLabels[alert.targetAudience] || alert.targetAudience}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          {new Date(alert.createdAt).toLocaleString()}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1 text-destructive border-destructive/50 hover:bg-destructive/10"
                          onClick={() => resolveAlertMutation.mutate(alert.id)}
                          disabled={resolveAlertMutation.isPending}
                          data-testid={`button-deactivate-${alert.id}`}
                        >
                          <XCircle className="w-4 h-4" />
                          Deactivate
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-muted-foreground" />
            All Alerts History
          </CardTitle>
          <CardDescription>
            Complete history of all emergency alerts
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : alerts.length === 0 ? (
            <div className="text-center py-12">
              <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
              <h3 className="text-lg font-semibold mb-2">No Emergency Alerts</h3>
              <p className="text-muted-foreground mb-4">No alerts have been broadcast yet.</p>
              <Button 
                variant="outline" 
                className="gap-2"
                onClick={() => setShowComposeDialog(true)}
              >
                <Plus className="w-4 h-4" />
                Create First Alert
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alerts.map((alert) => {
                  const typeConfig = alertTypeConfig[alert.type] || alertTypeConfig.drill;
                  const isActive = alert.status === 'active';
                  return (
                    <TableRow key={alert.id} className={!isActive ? "opacity-60" : ""} data-testid={`row-alert-history-${alert.id}`}>
                      <TableCell>
                        <Badge variant={isActive ? "default" : "secondary"} className={isActive ? "bg-red-600" : ""}>
                          {isActive ? 'Active' : 'Resolved'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("gap-1", typeConfig.color)}>
                          {typeConfig.icon}
                          {typeConfig.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{alert.subject}</p>
                          <p className="text-xs text-muted-foreground line-clamp-1">{alert.message}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">
                          {targetAudienceLabels[alert.targetAudience] || alert.targetAudience}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {new Date(alert.createdAt).toLocaleString()}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        {isActive && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="gap-1 text-destructive hover:bg-destructive/10"
                            onClick={() => resolveAlertMutation.mutate(alert.id)}
                            disabled={resolveAlertMutation.isPending}
                          >
                            <XCircle className="w-4 h-4" />
                            Deactivate
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={showComposeDialog} onOpenChange={setShowComposeDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Send className="w-5 h-5" />
              Compose Emergency Alert
            </DialogTitle>
            <DialogDescription>
              This alert will be broadcast to all selected recipients immediately.
              <span className="block font-bold text-destructive mt-1">Use only in case of genuine emergency.</span>
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Alert Type</Label>
                <Select 
                  value={formData.type} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, type: value }))}
                >
                  <SelectTrigger data-testid="select-alert-type">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fire">Fire Emergency</SelectItem>
                    <SelectItem value="weather">Severe Weather</SelectItem>
                    <SelectItem value="security">Security Lockdown</SelectItem>
                    <SelectItem value="medical">Medical Emergency</SelectItem>
                    <SelectItem value="drill">Drill / Test</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Target Audience</Label>
                <Select 
                  value={formData.targetAudience} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, targetAudience: value }))}
                >
                  <SelectTrigger data-testid="select-target-audience">
                    <SelectValue placeholder="Select audience" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Campus</SelectItem>
                    <SelectItem value="students">Students Only</SelectItem>
                    <SelectItem value="faculty">Faculty & Staff Only</SelectItem>
                    <SelectItem value="building_a">Building A Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Subject</Label>
              <Input 
                placeholder="URGENT: FIRE ALARM IN BUILDING A" 
                className="font-bold"
                value={formData.subject}
                onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                data-testid="input-alert-subject"
              />
            </div>

            <div className="space-y-2">
              <Label>Message Body</Label>
              <Textarea 
                placeholder="Please evacuate immediately via the nearest exit. Do not use elevators." 
                className="min-h-[100px]"
                value={formData.message}
                onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                data-testid="input-alert-message"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setShowComposeDialog(false)}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                className="bg-destructive hover:bg-destructive/90 text-white font-bold"
                disabled={createAlertMutation.isPending || !formData.subject.trim() || !formData.message.trim()}
                data-testid="button-broadcast-alert"
              >
                {createAlertMutation.isPending ? (
                  <><RefreshCw className="w-4 h-4 animate-spin mr-2" /> Broadcasting...</>
                ) : (
                  <><Send className="w-4 h-4 mr-2" /> BROADCAST ALERT</>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
