import { useState, useEffect } from 'react';
import { COURSES } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  MapPin, QrCode, ListChecks, MonitorPlay, Smartphone, 
  CheckCircle2, XCircle, UserCheck, UserX, RefreshCw, Camera
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

// Mock Data
const STUDENTS_LIST = [
  { id: 1, name: 'Alice Johnson', id_card: 'CS2023001', status: 'present', photo: 'https://i.pravatar.cc/150?u=1' },
  { id: 2, name: 'Bob Smith', id_card: 'CS2023002', status: 'present', photo: 'https://i.pravatar.cc/150?u=2' },
  { id: 3, name: 'Charlie Brown', id_card: 'CS2023003', status: 'absent', photo: 'https://i.pravatar.cc/150?u=3' },
  { id: 4, name: 'Diana Prince', id_card: 'CS2023004', status: 'late', photo: 'https://i.pravatar.cc/150?u=4' },
  { id: 5, name: 'Evan Wright', id_card: 'CS2023005', status: 'present', photo: 'https://i.pravatar.cc/150?u=5' },
  { id: 6, name: 'Fiona Green', id_card: 'CS2023006', status: 'pending', photo: 'https://i.pravatar.cc/150?u=6' },
  { id: 7, name: 'George Hall', id_card: 'CS2023007', status: 'pending', photo: 'https://i.pravatar.cc/150?u=7' },
];

export default function Attendance() {
  const [selectedCourse, setSelectedCourse] = useState(COURSES[0].id);
  const [activeTab, setActiveTab] = useState('qr');
  const [students, setStudents] = useState(STUDENTS_LIST);
  const [swipeIndex, setSwipeIndex] = useState(5); // Starting index for swipe cards (pending students)

  const course = COURSES.find(c => c.id === selectedCourse);

  // Swipe Handlers
  const handleSwipe = (direction: 'left' | 'right') => {
    if (swipeIndex >= students.length) return;
    
    const newStudents = [...students];
    newStudents[swipeIndex].status = direction === 'right' ? 'present' : 'absent';
    setStudents(newStudents);
    setSwipeIndex(prev => prev + 1);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground">Smart Attendance</h1>
          <p className="text-muted-foreground">
            Capture attendance using multiple advanced techniques.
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
        </div>
      </div>

      <Tabs defaultValue="qr" value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5 mb-8">
          <TabsTrigger value="qr" className="gap-2"><QrCode className="w-4 h-4" /> QR Code</TabsTrigger>
          <TabsTrigger value="geo" className="gap-2"><MapPin className="w-4 h-4" /> Geofence</TabsTrigger>
          <TabsTrigger value="list" className="gap-2"><ListChecks className="w-4 h-4" /> Live List</TabsTrigger>
          <TabsTrigger value="kiosk" className="gap-2"><MonitorPlay className="w-4 h-4" /> Kiosk Mode</TabsTrigger>
          <TabsTrigger value="swipe" className="gap-2"><Smartphone className="w-4 h-4" /> Swipe</TabsTrigger>
        </TabsList>

        {/* 1. QR Code Scanning */}
        <TabsContent value="qr" className="space-y-4 animate-in zoom-in-95 duration-300">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <Card className="border-2 border-primary/20 shadow-xl shadow-primary/5">
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-primary">Scan to Check In</CardTitle>
                <CardDescription>Dynamic QR Code refreshes every 30s</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center pb-8">
                <div className="bg-white p-4 rounded-xl shadow-inner border mb-4">
                  {/* Placeholder for actual QR Code */}
                  <QrCode className="w-64 h-64 text-foreground" strokeWidth={1.5} />
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <RefreshCw className="w-3 h-3 animate-spin" /> 
                  Refreshing in 12s...
                </div>
              </CardContent>
            </Card>
            <div className="space-y-6">
              <h3 className="text-2xl font-bold font-heading">How it works</h3>
              <ol className="space-y-4 list-decimal list-inside text-muted-foreground">
                <li className="pl-2">Project this screen on the classroom projector.</li>
                <li className="pl-2">Students open the Campus One app.</li>
                <li className="pl-2">They scan the code to mark themselves present instantly.</li>
                <li className="pl-2">Code changes frequently to prevent sharing.</li>
              </ol>
              <Button className="w-full h-12 text-lg" size="lg">
                Enlarge to Full Screen
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* 2. Geofenced Check-In */}
        <TabsContent value="geo" className="animate-in zoom-in-95 duration-300">
          <div className="grid md:grid-cols-3 gap-6">
             <Card className="md:col-span-2 bg-muted/30 border-dashed border-2 relative overflow-hidden group">
                <div className="absolute inset-0 bg-[url('https://api.mapbox.com/styles/v1/mapbox/streets-v11/static/-122.4241,37.78,14.25,0,0/600x600?access_token=pk.eyJ1IjoicmVwbGl0IiwiYSI6ImNsZ2w1Ym42YTA0NjUzZm90cHo3b3l1bCJ9.m2hV-tS_B_9W8F_p9j_k_Q')] bg-cover opacity-20 group-hover:opacity-30 transition-opacity" />
                <CardContent className="flex flex-col items-center justify-center h-[400px] relative z-10">
                   <div className="w-32 h-32 rounded-full bg-blue-500/20 border-4 border-blue-500 animate-pulse flex items-center justify-center">
                      <MapPin className="w-12 h-12 text-blue-600" />
                   </div>
                   <h3 className="mt-6 text-xl font-bold text-foreground">Geofence Active</h3>
                   <p className="text-muted-foreground">Radius: 50 meters around {course?.room}</p>
                </CardContent>
             </Card>
             <Card>
               <CardHeader>
                 <CardTitle>Live Status</CardTitle>
               </CardHeader>
               <CardContent className="space-y-6">
                 <div className="text-center p-4 bg-green-100 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-900/50">
                    <div className="text-3xl font-bold text-green-700 dark:text-green-400">42</div>
                    <div className="text-sm text-green-600 dark:text-green-500">Students Inside Zone</div>
                 </div>
                 <div className="text-center p-4 bg-amber-100 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-900/50">
                    <div className="text-3xl font-bold text-amber-700 dark:text-amber-400">3</div>
                    <div className="text-sm text-amber-600 dark:text-amber-500">Verifying Location...</div>
                 </div>
               </CardContent>
             </Card>
          </div>
        </TabsContent>

        {/* 3. Web Form / Live List */}
        <TabsContent value="list" className="animate-in zoom-in-95 duration-300">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Live Attendance List</CardTitle>
                <CardDescription>Real-time updates as students check in.</CardDescription>
              </div>
              <Button variant="outline" size="sm" className="gap-2">
                <RefreshCw className="w-4 h-4" /> Sync
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>ID</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell className="font-medium flex items-center gap-3">
                        <img src={student.photo} className="w-8 h-8 rounded-full" alt={student.name} />
                        {student.name}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{student.id_card}</TableCell>
                      <TableCell>
                        <span className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium capitalize",
                          student.status === 'present' && "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
                          student.status === 'absent' && "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
                          student.status === 'late' && "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
                          student.status === 'pending' && "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400",
                        )}>
                          {student.status}
                        </span>
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0 hover:bg-green-100 hover:text-green-600">
                          <CheckCircle2 className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0 hover:bg-red-100 hover:text-red-600">
                          <XCircle className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 4. Kiosk Mode */}
        <TabsContent value="kiosk" className="animate-in zoom-in-95 duration-300">
          <div className="grid md:grid-cols-2 gap-8">
            <Card className="bg-black text-white overflow-hidden border-none shadow-2xl">
               <CardContent className="p-0 relative h-[400px] flex items-center justify-center bg-neutral-900">
                  <Camera className="w-16 h-16 text-neutral-700" />
                  <div className="absolute top-4 right-4 flex items-center gap-2 bg-black/50 backdrop-blur px-3 py-1 rounded-full text-xs font-mono text-green-400">
                     <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                     LIVE FEED
                  </div>
                  
                  {/* Simulated Face Detection Box */}
                  <div className="absolute w-48 h-48 border-2 border-green-500/50 rounded-lg flex flex-col items-center justify-end pb-2">
                     <div className="bg-green-500 text-black text-xs font-bold px-2 py-0.5 rounded">
                        MATCH: 98%
                     </div>
                  </div>
               </CardContent>
               <CardFooter className="bg-neutral-800 p-4 flex justify-between items-center">
                  <span className="text-sm text-neutral-400">Camera: Front Facing 1</span>
                  <Button variant="secondary" size="sm">Switch Camera</Button>
               </CardFooter>
            </Card>

            <Card>
               <CardHeader>
                  <CardTitle>Recent Scans</CardTitle>
                  <CardDescription>Students recognized by facial ID</CardDescription>
               </CardHeader>
               <CardContent className="space-y-4">
                  {[1,2,5].map(id => {
                    const s = students.find(st => st.id === id);
                    if (!s) return null;
                    return (
                      <div key={id} className="flex items-center gap-4 p-3 rounded-lg bg-muted/50 animate-in slide-in-from-left duration-300">
                         <img src={s.photo} alt={s.name} className="w-10 h-10 rounded-full border-2 border-green-500" />
                         <div>
                            <p className="font-bold text-sm">{s.name}</p>
                            <p className="text-xs text-green-600 flex items-center gap-1">
                               <CheckCircle2 className="w-3 h-3" /> Verified 1 min ago
                            </p>
                         </div>
                      </div>
                    )
                  })}
               </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 5. Swipe Mode */}
        <TabsContent value="swipe" className="animate-in zoom-in-95 duration-300">
           <div className="flex flex-col items-center max-w-md mx-auto pt-8">
              <h2 className="text-2xl font-heading font-bold mb-6 text-center">Review Pending Attendance</h2>
              
              <div className="relative w-full h-[400px] flex justify-center">
                 <AnimatePresence>
                    {students[swipeIndex] ? (
                       <motion.div
                          key={students[swipeIndex].id}
                          initial={{ scale: 0.9, opacity: 0, y: 20 }}
                          animate={{ scale: 1, opacity: 1, y: 0 }}
                          exit={{ scale: 1.1, opacity: 0 }}
                          className="absolute w-full max-w-sm bg-card border shadow-xl rounded-2xl overflow-hidden"
                       >
                          <div className="h-64 bg-muted relative">
                             <img src={students[swipeIndex].photo} alt="" className="w-full h-full object-cover" />
                             <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-6 pt-12">
                                <h3 className="text-2xl font-bold text-white">{students[swipeIndex].name}</h3>
                                <p className="text-white/80">{students[swipeIndex].id_card}</p>
                             </div>
                          </div>
                          <div className="p-6 flex justify-between items-center">
                             <Button 
                               size="lg" 
                               variant="outline" 
                               className="h-14 w-14 rounded-full border-2 border-red-200 hover:bg-red-50 hover:border-red-500 hover:text-red-600 transition-colors"
                               onClick={() => handleSwipe('left')}
                             >
                                <XCircle className="w-8 h-8" />
                             </Button>
                             <span className="text-sm text-muted-foreground font-medium uppercase tracking-widest">
                                Absent / Present
                             </span>
                             <Button 
                               size="lg" 
                               variant="outline" 
                               className="h-14 w-14 rounded-full border-2 border-green-200 hover:bg-green-50 hover:border-green-500 hover:text-green-600 transition-colors"
                               onClick={() => handleSwipe('right')}
                             >
                                <CheckCircle2 className="w-8 h-8" />
                             </Button>
                          </div>
                       </motion.div>
                    ) : (
                       <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
                          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                             <CheckCircle2 className="w-8 h-8" />
                          </div>
                          <h3 className="text-xl font-bold">All Caught Up!</h3>
                          <p className="text-muted-foreground">You have reviewed all pending students.</p>
                          <Button onClick={() => setSwipeIndex(0)} variant="outline">Review Again</Button>
                       </div>
                    )}
                 </AnimatePresence>
              </div>
           </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
