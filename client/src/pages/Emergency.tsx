import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, Send, CheckCircle2 } from 'lucide-react';

export default function Emergency() {
  const [sent, setSent] = useState(false);

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    setTimeout(() => setSent(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 duration-500">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-destructive/10 text-destructive mb-2">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-heading font-bold text-foreground">Emergency Broadcast System</h1>
        <p className="text-muted-foreground max-w-lg mx-auto">
          Send urgent alerts to all students, faculty, and staff devices. 
          <br/>
          <span className="font-bold text-destructive">Use only in case of genuine emergency.</span>
        </p>
      </div>

      <Card className="border-destructive/50 shadow-lg shadow-destructive/5">
        <CardHeader className="bg-destructive/5 border-b border-destructive/10">
          <CardTitle className="text-destructive flex items-center gap-2">
            <Send className="w-5 h-5" />
            Compose Alert
          </CardTitle>
          <CardDescription>
            This message will override all active screens and send push notifications.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {sent ? (
            <div className="flex flex-col items-center justify-center py-12 text-center space-y-4">
              <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold text-green-700">Alert Broadcasted</h3>
              <p className="text-muted-foreground">All users have been notified. Emergency protocols initiated.</p>
              <Button onClick={() => setSent(false)} variant="outline">Send Another</Button>
            </div>
          ) : (
            <form onSubmit={handleBroadcast} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Alert Type</Label>
                  <Select defaultValue="fire">
                    <SelectTrigger>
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
                  <Select defaultValue="all">
                    <SelectTrigger>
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
                <Input placeholder="URGENT: FIRE ALARM IN BUILDING A" className="font-bold" />
              </div>

              <div className="space-y-2">
                <Label>Message Body</Label>
                <Textarea 
                  placeholder="Please evacuate immediately via the nearest exit. Do not use elevators." 
                  className="min-h-[120px]"
                />
              </div>

              <div className="pt-4">
                <Button type="submit" size="lg" className="w-full bg-destructive hover:bg-destructive/90 text-white font-bold text-lg h-14">
                  BROADCAST ALERT
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
