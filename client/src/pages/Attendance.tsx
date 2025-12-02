import { useState } from 'react';
import { COURSES } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MapPin, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

// Mock students for a course
const STUDENTS = [
  { id: 1, name: 'Alice Johnson', id_card: 'CS2023001', status: 'present', location: 'Building A', time: '10:02 AM' },
  { id: 2, name: 'Bob Smith', id_card: 'CS2023002', status: 'present', location: 'Building A', time: '10:05 AM' },
  { id: 3, name: 'Charlie Brown', id_card: 'CS2023003', status: 'absent', location: 'Unknown', time: '-' },
  { id: 4, name: 'Diana Prince', id_card: 'CS2023004', status: 'late', location: 'Building A', time: '10:15 AM' },
  { id: 5, name: 'Evan Wright', id_card: 'CS2023005', status: 'present', location: 'Building A', time: '10:01 AM' },
];

export default function Attendance() {
  const [selectedCourse, setSelectedCourse] = useState(COURSES[0].id);
  const [isScanning, setIsScanning] = useState(false);

  const course = COURSES.find(c => c.id === selectedCourse);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground">Attendance Management</h1>
          <p className="text-muted-foreground">
            Verify student presence and manage geolocation tagging.
          </p>
        </div>
        
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Select value={selectedCourse} onValueChange={setSelectedCourse}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select Course" />
            </SelectTrigger>
            <SelectContent>
              {COURSES.map(c => (
                <SelectItem key={c.id} value={c.id}>{c.code} - {c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button 
            className={cn("gap-2", isScanning ? "bg-destructive hover:bg-destructive/90" : "bg-green-600 hover:bg-green-700")}
            onClick={() => setIsScanning(!isScanning)}
          >
            <MapPin className="w-4 h-4" />
            {isScanning ? "Stop Geotagging" : "Start Geotagging"}
          </Button>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Student List</CardTitle>
            <CardDescription>
              {course?.code}: {course?.name} • {course?.room}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student Name</TableHead>
                  <TableHead>ID Card</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Location Check</TableHead>
                  <TableHead className="text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {STUDENTS.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell className="font-medium">{student.name}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{student.id_card}</TableCell>
                    <TableCell>{student.time}</TableCell>
                    <TableCell>
                      {student.status !== 'absent' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                          <MapPin className="w-3 h-3" /> Verified
                        </span>
                      ) : (
                         <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400">
                          -
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {student.status === 'present' && <span className="text-green-600 font-medium">Present</span>}
                      {student.status === 'absent' && <span className="text-destructive font-medium">Absent</span>}
                      {student.status === 'late' && <span className="text-amber-600 font-medium">Late</span>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Geolocation Map Placeholder */}
        <Card className="bg-muted/50 border-dashed">
          <CardHeader>
            <CardTitle className="text-base">Live Geolocation</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center h-[300px] text-center p-6">
            <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-4 animate-pulse">
              <MapPin className="w-8 h-8" />
            </div>
            <h3 className="font-medium text-foreground mb-1">Location Verification Active</h3>
            <p className="text-sm text-muted-foreground mb-4">
              System is verifying student devices are within 50m of {course?.room}.
            </p>
            <div className="w-full bg-background rounded-lg border p-3 text-left text-xs space-y-2 font-mono">
              <div className="flex justify-between">
                <span>Signal Strength:</span>
                <span className="text-green-600">Strong</span>
              </div>
              <div className="flex justify-between">
                <span>Active Devices:</span>
                <span>42/50</span>
              </div>
              <div className="flex justify-between">
                <span>Geofence:</span>
                <span>Active</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
