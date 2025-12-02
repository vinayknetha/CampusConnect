import { useStore, COURSES, RECENT_ATTENDANCE, ALERTS } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line 
} from 'recharts';
import { Users, GraduationCap, CalendarCheck, AlertTriangle, MapPin, Clock } from 'lucide-react';

const data = [
  { name: 'Mon', attendance: 92 },
  { name: 'Tue', attendance: 88 },
  { name: 'Wed', attendance: 95 },
  { name: 'Thu', attendance: 85 },
  { name: 'Fri', attendance: 78 },
];

const studentAttendanceData = [
  { course: 'CS101', status: 'Present', date: 'Today, 10:00 AM', location: 'Bld-A 101' },
  { course: 'HIS202', status: 'Present', date: 'Yesterday, 2:00 PM', location: 'Bld-B 204' },
  { course: 'ENG301', status: 'Absent', date: 'Mon, 9:00 AM', location: '-' },
  { course: 'CS101', status: 'Present', date: 'Last Week', location: 'Bld-A 101' },
];

export default function Dashboard() {
  const { currentUser, currentRole } = useStore();
  const isFaculty = currentRole === 'faculty';
  const isStudent = currentRole === 'student';

  if (isStudent) {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-foreground">My Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome back, {currentUser?.name}. You have 2 classes today.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-l-4 border-l-green-500">
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Overall Attendance</CardTitle>
              <CalendarCheck className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">94%</div>
              <p className="text-xs text-muted-foreground">You are doing great!</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-blue-500">
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Courses Enrolled</CardTitle>
              <GraduationCap className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">6</div>
              <p className="text-xs text-muted-foreground">Computer Science Major</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-amber-500">
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Next Class</CardTitle>
              <Clock className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">10:00 AM</div>
              <p className="text-xs text-muted-foreground">CS101 - Bld-A 101</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Card className="col-span-2">
            <CardHeader>
              <CardTitle>Recent Attendance History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {studentAttendanceData.map((record, i) => (
                  <div key={i} className="flex items-center justify-between p-3 border rounded-lg bg-card hover:bg-accent/5 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className={`w-2 h-12 rounded-full ${
                        record.status === 'Present' ? 'bg-green-500' : 'bg-red-500'
                      }`} />
                      <div>
                        <p className="font-bold text-foreground">{record.course}</p>
                        <p className="text-sm text-muted-foreground">{record.date} • {record.location}</p>
                      </div>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                      record.status === 'Present' 
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
                        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                    }`}>
                      {record.status}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {ALERTS.map(alert => (
                <div key={alert.id} className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                  <div className="flex items-center gap-2 text-destructive font-bold mb-1">
                    <AlertTriangle className="w-4 h-4" />
                    {alert.type} Alert
                  </div>
                  <p className="text-sm text-destructive/80">{alert.location} • {alert.time}</p>
                </div>
              ))}
              <div className="p-3 bg-muted rounded-md">
                 <p className="text-sm font-medium">Assignment Due</p>
                 <p className="text-xs text-muted-foreground">CS101 Project due tomorrow</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {currentUser?.name}. Here's what's happening today.
          </p>
        </div>
        <div className="flex gap-2">
          {currentUser?.role === 'super_admin' && (
            <Button variant="destructive" className="shadow-lg shadow-destructive/20">
              <AlertTriangle className="mr-2 h-4 w-4" />
              Broadcast Emergency
            </Button>
          )}
          <Button>View Reports</Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-primary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">2,850</div>
            <p className="text-xs text-muted-foreground">+180 from last semester</p>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-chart-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Attendance</CardTitle>
            <CalendarCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">92%</div>
            <p className="text-xs text-muted-foreground">+2.5% from last week</p>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-chart-4">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Courses</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">124</div>
            <p className="text-xs text-muted-foreground">12 classes active now</p>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-chart-5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{ALERTS.length}</div>
            <p className="text-xs text-muted-foreground">Active emergency alerts</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        {/* Main Chart */}
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Attendance Trends</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="name" 
                  stroke="hsl(var(--muted-foreground))" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                  tickFormatter={(value) => `${value}%`} 
                />
                <Tooltip 
                  cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Bar 
                  dataKey="attendance" 
                  fill="hsl(var(--primary))" 
                  radius={[4, 4, 0, 0]} 
                  barSize={40}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Recent Activity / Schedule */}
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>{isFaculty ? "Today's Schedule" : "Recent Activity"}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {COURSES.map((course, i) => (
                <div key={course.id} className="flex items-center">
                  <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                    {course.code.substring(0, 2)}
                  </div>
                  <div className="ml-4 space-y-1">
                    <p className="text-sm font-medium leading-none">{course.name}</p>
                    <p className="text-xs text-muted-foreground">{course.schedule} • {course.room}</p>
                  </div>
                  <div className="ml-auto font-medium text-sm">
                    {i === 0 ? <span className="text-green-600">Live</span> : <span className="text-muted-foreground">Upcoming</span>}
                  </div>
                </div>
              ))}
              
              <div className="border-t pt-4 mt-4">
                <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-3">Alerts</h4>
                {ALERTS.map((alert) => (
                  <div key={alert.id} className="flex items-center p-3 bg-destructive/10 rounded-md border border-destructive/20">
                    <AlertTriangle className="h-4 w-4 text-destructive mr-2" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-destructive">{alert.type} Alert</p>
                      <p className="text-xs text-destructive/80">{alert.location} • {alert.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
