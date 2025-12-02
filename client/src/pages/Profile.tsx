import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { 
  User, GraduationCap, Briefcase, Building2, Phone, Mail, MapPin,
  Calendar, BookOpen, Award, Clock, Edit2, Save, X, Shield, Users, Camera, AlertCircle, Heart
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface StudentProfile {
  id: string;
  userId: string;
  rollNumber: string;
  admissionYear?: number;
  expectedGraduation?: number;
  program?: string;
  major?: string;
  minor?: string;
  semester?: number;
  section?: string;
  cgpa?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  address?: string;
  bloodGroup?: string;
  dateOfBirth?: string;
  gender?: string;
  nationality?: string;
}

interface FacultyProfile {
  id: string;
  userId: string;
  employeeId: string;
  designation?: string;
  qualification?: string;
  specialization?: string;
  experience?: number;
  joiningDate?: string;
  officeRoom?: string;
  officeHours?: string;
  researchInterests?: string;
  publications?: number;
  address?: string;
  bloodGroup?: string;
  dateOfBirth?: string;
  gender?: string;
  emergencyContact?: string;
}

interface StaffProfile {
  id: string;
  userId: string;
  employeeId: string;
  designation?: string;
  department?: string;
  joiningDate?: string;
  workShift?: string;
  officeLocation?: string;
  supervisor?: string;
  address?: string;
  bloodGroup?: string;
  dateOfBirth?: string;
  gender?: string;
  emergencyContact?: string;
}

export default function Profile() {
  const { currentUser, currentRole } = useStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState<any>({});

  const isStudent = currentRole === 'student';
  const isFaculty = currentRole === 'faculty';
  const isStaff = currentRole === 'staff';
  const isDeptAdmin = currentRole === 'dept_admin';
  const isSuperAdmin = currentRole === 'super_admin';

  const { data: studentProfile, isLoading: loadingStudent } = useQuery<StudentProfile>({
    queryKey: ['student-profile', currentUser?.id],
    queryFn: async () => {
      const res = await fetch(`/api/profile/student/${currentUser?.id}`);
      if (!res.ok) {
        if (res.status === 404) return null;
        throw new Error('Failed to fetch profile');
      }
      return res.json();
    },
    enabled: !!currentUser?.id && isStudent,
  });

  const { data: facultyProfile, isLoading: loadingFaculty } = useQuery<FacultyProfile>({
    queryKey: ['faculty-profile', currentUser?.id],
    queryFn: async () => {
      const res = await fetch(`/api/profile/faculty/${currentUser?.id}`);
      if (!res.ok) {
        if (res.status === 404) return null;
        throw new Error('Failed to fetch profile');
      }
      return res.json();
    },
    enabled: !!currentUser?.id && (isFaculty || isDeptAdmin),
  });

  const { data: staffProfile, isLoading: loadingStaff } = useQuery<StaffProfile>({
    queryKey: ['staff-profile', currentUser?.id],
    queryFn: async () => {
      const res = await fetch(`/api/profile/staff/${currentUser?.id}`);
      if (!res.ok) {
        if (res.status === 404) return null;
        throw new Error('Failed to fetch profile');
      }
      return res.json();
    },
    enabled: !!currentUser?.id && isStaff,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async ({ type, data }: { type: string; data: any }) => {
      const res = await fetch(`/api/profile/${type}/${currentUser?.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to update profile');
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [`${variables.type}-profile`, currentUser?.id] });
      setIsEditing(false);
      toast({ title: 'Profile Updated', description: 'Your profile has been updated successfully.' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to update profile.', variant: 'destructive' });
    },
  });

  const handleSave = () => {
    if (isStudent && studentProfile) {
      updateProfileMutation.mutate({ type: 'student', data: editedProfile });
    } else if ((isFaculty || isDeptAdmin) && facultyProfile) {
      updateProfileMutation.mutate({ type: 'faculty', data: editedProfile });
    } else if (isStaff && staffProfile) {
      updateProfileMutation.mutate({ type: 'staff', data: editedProfile });
    }
  };

  const startEditing = (profile: any) => {
    setEditedProfile({ ...profile });
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setEditedProfile({});
    setIsEditing(false);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString('en-US', { 
      year: 'numeric', month: 'long', day: 'numeric' 
    });
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'super_admin': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400';
      case 'dept_admin': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'faculty': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400';
      case 'staff': return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400';
      case 'student': return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400';
    }
  };

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Please log in to view your profile.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground">My Profile</h1>
          <p className="text-muted-foreground">
            View and manage your personal information
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                {currentUser.avatar ? (
                  <img 
                    src={currentUser.avatar} 
                    alt={currentUser.name} 
                    className="w-32 h-32 rounded-full object-cover border-4 border-primary/20"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-full bg-primary/10 flex items-center justify-center border-4 border-primary/20">
                    <span className="text-4xl font-bold text-primary">
                      {currentUser.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </span>
                  </div>
                )}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button 
                      size="icon" 
                      variant="secondary" 
                      className="absolute bottom-0 right-0 rounded-full w-10 h-10 shadow-lg border-2 border-background"
                      data-testid="button-edit-photo"
                    >
                      <Camera className="w-4 h-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle className="flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 text-amber-500" />
                        Photo Update Requires Approval
                      </AlertDialogTitle>
                      <AlertDialogDescription asChild>
                        <div className="text-left space-y-3 text-muted-foreground">
                          <span className="block">
                            To update your profile photo, you need to submit a request to your Department Administrator for approval.
                          </span>
                          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                            <span className="text-sm text-amber-800 dark:text-amber-300 block">
                              <strong>Why is approval needed?</strong><br />
                              Profile photos are used for official identification purposes, including attendance verification and ID cards. All photo changes must be verified by your department administration.
                            </span>
                          </div>
                          <span className="text-sm block">
                            Please contact your Department Admin or visit the administration office to submit a photo update request.
                          </span>
                        </div>
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Close</AlertDialogCancel>
                      <AlertDialogAction onClick={() => toast({ 
                        title: 'Request Information', 
                        description: 'Please contact your Department Administrator to request a photo update.' 
                      })}>
                        Understood
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
              
              <h2 className="mt-4 text-2xl font-bold">{currentUser.name}</h2>
              
              {isStudent && studentProfile?.rollNumber && (
                <p className="text-lg font-mono font-semibold text-primary mt-1" data-testid="text-roll-number">
                  {studentProfile.rollNumber}
                </p>
              )}
              {(isFaculty || isDeptAdmin) && facultyProfile?.employeeId && (
                <p className="text-lg font-mono font-semibold text-primary mt-1" data-testid="text-employee-id">
                  {facultyProfile.employeeId}
                </p>
              )}
              {isStaff && staffProfile?.employeeId && (
                <p className="text-lg font-mono font-semibold text-primary mt-1" data-testid="text-employee-id">
                  {staffProfile.employeeId}
                </p>
              )}
              
              <p className="text-muted-foreground">{currentUser.title || 'No title'}</p>
              
              <div className="flex flex-wrap justify-center gap-2 mt-4">
                {currentUser.roles?.map((role: string) => (
                  <Badge 
                    key={role} 
                    className={cn("capitalize", getRoleBadgeColor(role))}
                  >
                    {role.replace('_', ' ')}
                  </Badge>
                ))}
              </div>

              <Separator className="my-6" />

              <div className="w-full space-y-4 text-left">
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">University Email</p>
                    <p className="font-medium">{currentUser.email}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Phone Number</p>
                    <p className="font-medium">{currentUser.phone || 'Not set'}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <Building2 className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Department</p>
                    <p className="font-medium">{currentUser.dept || 'Not assigned'}</p>
                  </div>
                </div>

                <Separator />

                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Address</p>
                    <p className="font-medium text-sm">
                      {isStudent && studentProfile?.address ? studentProfile.address : 
                       (isFaculty || isDeptAdmin) && facultyProfile?.address ? facultyProfile.address :
                       isStaff && staffProfile?.address ? staffProfile.address : 'Not set'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Heart className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Emergency Contact</p>
                    <p className="font-medium">
                      {isStudent && studentProfile?.guardianPhone ? studentProfile.guardianPhone :
                       (isFaculty || isDeptAdmin) && facultyProfile?.emergencyContact ? facultyProfile.emergencyContact :
                       isStaff && staffProfile?.emergencyContact ? staffProfile.emergencyContact : 'Not set'}
                    </p>
                  </div>
                </div>

                {isStudent && studentProfile?.guardianEmail && (
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Guardian Email</p>
                      <p className="font-medium text-sm">{studentProfile.guardianEmail}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          <Tabs defaultValue="details" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="details" className="gap-2">
                <User className="w-4 h-4" /> Profile Details
              </TabsTrigger>
              <TabsTrigger value="academic" className="gap-2">
                {isStudent ? <GraduationCap className="w-4 h-4" /> : <Briefcase className="w-4 h-4" />}
                {isStudent ? 'Academic Info' : 'Professional Info'}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="details">
              {isStudent && (
                <StudentProfileSection 
                  profile={studentProfile}
                  isLoading={loadingStudent}
                  isEditing={isEditing}
                  editedProfile={editedProfile}
                  setEditedProfile={setEditedProfile}
                  onEdit={() => startEditing(studentProfile)}
                  onSave={handleSave}
                  onCancel={cancelEditing}
                  formatDate={formatDate}
                />
              )}

              {(isFaculty || isDeptAdmin) && (
                <FacultyProfileSection 
                  profile={facultyProfile}
                  isLoading={loadingFaculty}
                  isEditing={isEditing}
                  editedProfile={editedProfile}
                  setEditedProfile={setEditedProfile}
                  onEdit={() => startEditing(facultyProfile)}
                  onSave={handleSave}
                  onCancel={cancelEditing}
                  formatDate={formatDate}
                />
              )}

              {isStaff && (
                <StaffProfileSection 
                  profile={staffProfile}
                  isLoading={loadingStaff}
                  isEditing={isEditing}
                  editedProfile={editedProfile}
                  setEditedProfile={setEditedProfile}
                  onEdit={() => startEditing(staffProfile)}
                  onSave={handleSave}
                  onCancel={cancelEditing}
                  formatDate={formatDate}
                />
              )}

              {isSuperAdmin && (
                <SuperAdminProfileSection user={currentUser} />
              )}
            </TabsContent>

            <TabsContent value="academic">
              {isStudent && studentProfile && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <GraduationCap className="w-5 h-5" />
                      Academic Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-2 gap-6">
                      <InfoItem icon={BookOpen} label="Program" value={studentProfile.program || 'Not set'} />
                      <InfoItem icon={Award} label="Major" value={studentProfile.major || 'Not set'} />
                      <InfoItem icon={BookOpen} label="Minor" value={studentProfile.minor || 'Not set'} />
                      <InfoItem icon={Calendar} label="Semester" value={studentProfile.semester?.toString() || 'Not set'} />
                      <InfoItem icon={Users} label="Section" value={studentProfile.section || 'Not set'} />
                      <InfoItem icon={Award} label="CGPA" value={studentProfile.cgpa || 'Not set'} />
                      <InfoItem icon={Calendar} label="Admission Year" value={studentProfile.admissionYear?.toString() || 'Not set'} />
                      <InfoItem icon={Calendar} label="Expected Graduation" value={studentProfile.expectedGraduation?.toString() || 'Not set'} />
                    </div>
                  </CardContent>
                </Card>
              )}

              {(isFaculty || isDeptAdmin) && facultyProfile && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Briefcase className="w-5 h-5" />
                      Professional Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-2 gap-6">
                      <InfoItem icon={Award} label="Qualification" value={facultyProfile.qualification || 'Not set'} />
                      <InfoItem icon={BookOpen} label="Specialization" value={facultyProfile.specialization || 'Not set'} />
                      <InfoItem icon={Clock} label="Experience" value={facultyProfile.experience ? `${facultyProfile.experience} years` : 'Not set'} />
                      <InfoItem icon={Award} label="Publications" value={facultyProfile.publications?.toString() || 'Not set'} />
                      <InfoItem icon={BookOpen} label="Research Interests" value={facultyProfile.researchInterests || 'Not set'} />
                      <InfoItem icon={Building2} label="Office Room" value={facultyProfile.officeRoom || 'Not set'} />
                      <InfoItem icon={Clock} label="Office Hours" value={facultyProfile.officeHours || 'Not set'} />
                    </div>
                  </CardContent>
                </Card>
              )}

              {isStaff && staffProfile && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Briefcase className="w-5 h-5" />
                      Work Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-2 gap-6">
                      <InfoItem icon={Building2} label="Department" value={staffProfile.department || 'Not set'} />
                      <InfoItem icon={Clock} label="Work Shift" value={staffProfile.workShift || 'Not set'} />
                      <InfoItem icon={Building2} label="Office Location" value={staffProfile.officeLocation || 'Not set'} />
                      <InfoItem icon={User} label="Supervisor" value={staffProfile.supervisor || 'Not set'} />
                    </div>
                  </CardContent>
                </Card>
              )}

              {isSuperAdmin && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Shield className="w-5 h-5" />
                      Administrative Access
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">
                      As a Super Admin, you have full access to all system features and settings.
                    </p>
                    <div className="mt-4 grid md:grid-cols-2 gap-4">
                      <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                        <h4 className="font-medium text-purple-700 dark:text-purple-400">User Management</h4>
                        <p className="text-sm text-purple-600 dark:text-purple-500">Full access to all users</p>
                      </div>
                      <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <h4 className="font-medium text-blue-700 dark:text-blue-400">System Settings</h4>
                        <p className="text-sm text-blue-600 dark:text-blue-500">Configure all system options</p>
                      </div>
                      <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
                        <h4 className="font-medium text-emerald-700 dark:text-emerald-400">Department Management</h4>
                        <p className="text-sm text-emerald-600 dark:text-emerald-500">Manage all departments</p>
                      </div>
                      <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                        <h4 className="font-medium text-amber-700 dark:text-amber-400">Emergency Broadcasts</h4>
                        <p className="text-sm text-amber-600 dark:text-amber-500">Send campus-wide alerts</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

function InfoItem({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="w-5 h-5 text-muted-foreground mt-0.5" />
      <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="font-medium">{value}</p>
      </div>
    </div>
  );
}

function StudentProfileSection({ 
  profile, isLoading, isEditing, editedProfile, setEditedProfile,
  onEdit, onSave, onCancel, formatDate 
}: any) {
  if (isLoading) {
    return <Card><CardContent className="py-8 text-center text-muted-foreground">Loading profile...</CardContent></Card>;
  }

  if (!profile) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <GraduationCap className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
          <p className="text-muted-foreground">No student profile found. Please contact administration.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Student Profile</CardTitle>
          <CardDescription>Your personal and academic information</CardDescription>
        </div>
        {!isEditing ? (
          <Button variant="outline" size="sm" onClick={onEdit} data-testid="button-edit-profile">
            <Edit2 className="w-4 h-4 mr-2" /> Edit
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onCancel}>
              <X className="w-4 h-4 mr-2" /> Cancel
            </Button>
            <Button size="sm" onClick={onSave} data-testid="button-save-profile">
              <Save className="w-4 h-4 mr-2" /> Save
            </Button>
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label className="text-muted-foreground">Roll Number</Label>
            <div className="flex items-center gap-2">
              <Input 
                value={profile.rollNumber} 
                disabled 
                className="bg-muted font-mono font-bold text-lg"
                data-testid="input-roll-number"
              />
              <Badge variant="outline" className="whitespace-nowrap">Read Only</Badge>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Gender</Label>
            {isEditing ? (
              <Input 
                value={editedProfile.gender || ''} 
                onChange={(e) => setEditedProfile({ ...editedProfile, gender: e.target.value })}
                placeholder="Enter gender"
              />
            ) : (
              <p className="font-medium py-2">{profile.gender || 'Not set'}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Date of Birth</Label>
            {isEditing ? (
              <Input 
                type="date"
                value={editedProfile.dateOfBirth ? new Date(editedProfile.dateOfBirth).toISOString().split('T')[0] : ''}
                onChange={(e) => setEditedProfile({ ...editedProfile, dateOfBirth: e.target.value })}
              />
            ) : (
              <p className="font-medium py-2">{formatDate(profile.dateOfBirth)}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Blood Group</Label>
            {isEditing ? (
              <Input 
                value={editedProfile.bloodGroup || ''} 
                onChange={(e) => setEditedProfile({ ...editedProfile, bloodGroup: e.target.value })}
                placeholder="e.g., A+, B-, O+"
              />
            ) : (
              <p className="font-medium py-2">{profile.bloodGroup || 'Not set'}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Nationality</Label>
            {isEditing ? (
              <Input 
                value={editedProfile.nationality || ''} 
                onChange={(e) => setEditedProfile({ ...editedProfile, nationality: e.target.value })}
                placeholder="Enter nationality"
              />
            ) : (
              <p className="font-medium py-2">{profile.nationality || 'Not set'}</p>
            )}
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label className="text-muted-foreground">Address</Label>
            {isEditing ? (
              <Input 
                value={editedProfile.address || ''} 
                onChange={(e) => setEditedProfile({ ...editedProfile, address: e.target.value })}
                placeholder="Enter your address"
              />
            ) : (
              <p className="font-medium py-2">{profile.address || 'Not set'}</p>
            )}
          </div>

          <Separator className="md:col-span-2" />
          
          <div className="md:col-span-2">
            <h4 className="font-medium mb-4">Guardian Information</h4>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="text-muted-foreground">Guardian Name</Label>
                {isEditing ? (
                  <Input 
                    value={editedProfile.guardianName || ''} 
                    onChange={(e) => setEditedProfile({ ...editedProfile, guardianName: e.target.value })}
                    placeholder="Guardian's name"
                  />
                ) : (
                  <p className="font-medium py-2">{profile.guardianName || 'Not set'}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label className="text-muted-foreground">Guardian Phone</Label>
                {isEditing ? (
                  <Input 
                    value={editedProfile.guardianPhone || ''} 
                    onChange={(e) => setEditedProfile({ ...editedProfile, guardianPhone: e.target.value })}
                    placeholder="Guardian's phone"
                  />
                ) : (
                  <p className="font-medium py-2">{profile.guardianPhone || 'Not set'}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label className="text-muted-foreground">Guardian Email</Label>
                {isEditing ? (
                  <Input 
                    value={editedProfile.guardianEmail || ''} 
                    onChange={(e) => setEditedProfile({ ...editedProfile, guardianEmail: e.target.value })}
                    placeholder="Guardian's email"
                  />
                ) : (
                  <p className="font-medium py-2">{profile.guardianEmail || 'Not set'}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function FacultyProfileSection({ 
  profile, isLoading, isEditing, editedProfile, setEditedProfile,
  onEdit, onSave, onCancel, formatDate 
}: any) {
  if (isLoading) {
    return <Card><CardContent className="py-8 text-center text-muted-foreground">Loading profile...</CardContent></Card>;
  }

  if (!profile) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Briefcase className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
          <p className="text-muted-foreground">No faculty profile found. Please contact administration.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Faculty Profile</CardTitle>
          <CardDescription>Your personal and professional information</CardDescription>
        </div>
        {!isEditing ? (
          <Button variant="outline" size="sm" onClick={onEdit} data-testid="button-edit-profile">
            <Edit2 className="w-4 h-4 mr-2" /> Edit
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onCancel}>
              <X className="w-4 h-4 mr-2" /> Cancel
            </Button>
            <Button size="sm" onClick={onSave} data-testid="button-save-profile">
              <Save className="w-4 h-4 mr-2" /> Save
            </Button>
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label className="text-muted-foreground">Employee ID</Label>
            <div className="flex items-center gap-2">
              <Input 
                value={profile.employeeId} 
                disabled 
                className="bg-muted font-mono font-bold text-lg"
              />
              <Badge variant="outline" className="whitespace-nowrap">Read Only</Badge>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Designation</Label>
            <p className="font-medium py-2">{profile.designation || 'Not set'}</p>
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Joining Date</Label>
            <p className="font-medium py-2">{formatDate(profile.joiningDate)}</p>
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Gender</Label>
            {isEditing ? (
              <Input 
                value={editedProfile.gender || ''} 
                onChange={(e) => setEditedProfile({ ...editedProfile, gender: e.target.value })}
                placeholder="Enter gender"
              />
            ) : (
              <p className="font-medium py-2">{profile.gender || 'Not set'}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Date of Birth</Label>
            {isEditing ? (
              <Input 
                type="date"
                value={editedProfile.dateOfBirth ? new Date(editedProfile.dateOfBirth).toISOString().split('T')[0] : ''}
                onChange={(e) => setEditedProfile({ ...editedProfile, dateOfBirth: e.target.value })}
              />
            ) : (
              <p className="font-medium py-2">{formatDate(profile.dateOfBirth)}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Blood Group</Label>
            {isEditing ? (
              <Input 
                value={editedProfile.bloodGroup || ''} 
                onChange={(e) => setEditedProfile({ ...editedProfile, bloodGroup: e.target.value })}
                placeholder="e.g., A+, B-, O+"
              />
            ) : (
              <p className="font-medium py-2">{profile.bloodGroup || 'Not set'}</p>
            )}
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label className="text-muted-foreground">Address</Label>
            {isEditing ? (
              <Input 
                value={editedProfile.address || ''} 
                onChange={(e) => setEditedProfile({ ...editedProfile, address: e.target.value })}
                placeholder="Enter your address"
              />
            ) : (
              <p className="font-medium py-2">{profile.address || 'Not set'}</p>
            )}
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label className="text-muted-foreground">Emergency Contact</Label>
            {isEditing ? (
              <Input 
                value={editedProfile.emergencyContact || ''} 
                onChange={(e) => setEditedProfile({ ...editedProfile, emergencyContact: e.target.value })}
                placeholder="Emergency contact number"
              />
            ) : (
              <p className="font-medium py-2">{profile.emergencyContact || 'Not set'}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StaffProfileSection({ 
  profile, isLoading, isEditing, editedProfile, setEditedProfile,
  onEdit, onSave, onCancel, formatDate 
}: any) {
  if (isLoading) {
    return <Card><CardContent className="py-8 text-center text-muted-foreground">Loading profile...</CardContent></Card>;
  }

  if (!profile) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Briefcase className="w-12 h-12 mx-auto mb-4 text-muted-foreground/40" />
          <p className="text-muted-foreground">No staff profile found. Please contact administration.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Staff Profile</CardTitle>
          <CardDescription>Your personal and work information</CardDescription>
        </div>
        {!isEditing ? (
          <Button variant="outline" size="sm" onClick={onEdit} data-testid="button-edit-profile">
            <Edit2 className="w-4 h-4 mr-2" /> Edit
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onCancel}>
              <X className="w-4 h-4 mr-2" /> Cancel
            </Button>
            <Button size="sm" onClick={onSave} data-testid="button-save-profile">
              <Save className="w-4 h-4 mr-2" /> Save
            </Button>
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label className="text-muted-foreground">Employee ID</Label>
            <div className="flex items-center gap-2">
              <Input 
                value={profile.employeeId} 
                disabled 
                className="bg-muted font-mono font-bold text-lg"
              />
              <Badge variant="outline" className="whitespace-nowrap">Read Only</Badge>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Designation</Label>
            <p className="font-medium py-2">{profile.designation || 'Not set'}</p>
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Joining Date</Label>
            <p className="font-medium py-2">{formatDate(profile.joiningDate)}</p>
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Gender</Label>
            {isEditing ? (
              <Input 
                value={editedProfile.gender || ''} 
                onChange={(e) => setEditedProfile({ ...editedProfile, gender: e.target.value })}
                placeholder="Enter gender"
              />
            ) : (
              <p className="font-medium py-2">{profile.gender || 'Not set'}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Date of Birth</Label>
            {isEditing ? (
              <Input 
                type="date"
                value={editedProfile.dateOfBirth ? new Date(editedProfile.dateOfBirth).toISOString().split('T')[0] : ''}
                onChange={(e) => setEditedProfile({ ...editedProfile, dateOfBirth: e.target.value })}
              />
            ) : (
              <p className="font-medium py-2">{formatDate(profile.dateOfBirth)}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Blood Group</Label>
            {isEditing ? (
              <Input 
                value={editedProfile.bloodGroup || ''} 
                onChange={(e) => setEditedProfile({ ...editedProfile, bloodGroup: e.target.value })}
                placeholder="e.g., A+, B-, O+"
              />
            ) : (
              <p className="font-medium py-2">{profile.bloodGroup || 'Not set'}</p>
            )}
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label className="text-muted-foreground">Address</Label>
            {isEditing ? (
              <Input 
                value={editedProfile.address || ''} 
                onChange={(e) => setEditedProfile({ ...editedProfile, address: e.target.value })}
                placeholder="Enter your address"
              />
            ) : (
              <p className="font-medium py-2">{profile.address || 'Not set'}</p>
            )}
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label className="text-muted-foreground">Emergency Contact</Label>
            {isEditing ? (
              <Input 
                value={editedProfile.emergencyContact || ''} 
                onChange={(e) => setEditedProfile({ ...editedProfile, emergencyContact: e.target.value })}
                placeholder="Emergency contact number"
              />
            ) : (
              <p className="font-medium py-2">{profile.emergencyContact || 'Not set'}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SuperAdminProfileSection({ user }: { user: any }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-purple-600" />
          Super Administrator Profile
        </CardTitle>
        <CardDescription>System administrator information</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 gap-6">
          <InfoItem icon={User} label="Name" value={user.name} />
          <InfoItem icon={Mail} label="Email" value={user.email} />
          <InfoItem icon={Briefcase} label="Title" value={user.title || 'Super Administrator'} />
          <InfoItem icon={Calendar} label="Account Created" value={new Date(user.createdAt).toLocaleDateString()} />
        </div>
        <div className="mt-6 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
          <p className="text-sm text-purple-700 dark:text-purple-400">
            As a Super Administrator, your profile is managed at the system level. 
            Contact the system administrator for any profile updates.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
