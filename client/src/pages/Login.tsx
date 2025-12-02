import { useState } from 'react';
import { useStore, USERS } from '@/lib/store';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ShieldCheck, Loader2 } from 'lucide-react';
import generatedImage from '@assets/generated_images/modern_abstract_university_campus_technology_vector_illustration.png';

export default function Login() {
  const { login } = useStore();
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [show2FA, setShow2FA] = useState(false);
  const [selectedRole, setSelectedRole] = useState('faculty');
  const [email, setEmail] = useState('robert@hist.campus.one');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    // Simulate network delay
    setTimeout(() => {
      setIsLoading(false);
      setShow2FA(true);
    }, 1000);
  };

  const handle2FA = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    setTimeout(() => {
      login(email, selectedRole);
      setLocation('/dashboard');
    }, 1000);
  };

  const handleRoleChange = (role: string) => {
    setSelectedRole(role);
    // Pre-fill email for demo convenience
    const user = USERS.find(u => u.roles.includes(role));
    if (user) setEmail(user.email);
  };

  return (
    <div className="min-h-screen w-full flex">
      {/* Left Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary text-primary-foreground mb-4">
              <span className="text-xl font-bold font-heading">C1</span>
            </div>
            <h1 className="text-3xl font-bold font-heading tracking-tight text-foreground">Welcome back</h1>
            <p className="text-muted-foreground">Sign in to Campus One Management System</p>
          </div>

          <Tabs defaultValue="faculty" onValueChange={handleRoleChange} className="w-full">
            <TabsList className="grid w-full grid-cols-5 mb-6">
              <TabsTrigger value="super_admin">Super Admin</TabsTrigger>
              <TabsTrigger value="dept_admin">Dept Admin</TabsTrigger>
              <TabsTrigger value="staff">Staff</TabsTrigger>
              <TabsTrigger value="faculty">Faculty</TabsTrigger>
              <TabsTrigger value="student">Student</TabsTrigger>
            </TabsList>

            {!show2FA ? (
              <Card className="border-none shadow-none">
                <form onSubmit={handleLogin}>
                  <CardContent className="space-y-4 p-0">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input 
                        id="email" 
                        type="email" 
                        placeholder="name@campus.one" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password">Password</Label>
                      <Input id="password" type="password" value="password" readOnly />
                    </div>
                    <Button type="submit" className="w-full font-medium" disabled={isLoading}>
                      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Sign In
                    </Button>
                  </CardContent>
                </form>
              </Card>
            ) : (
              <Card className="border-border shadow-lg animate-in fade-in zoom-in duration-300">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShieldCheck className="text-green-600 w-5 h-5" />
                    Two-Factor Authentication
                  </CardTitle>
                  <CardDescription>
                    Enter the 6-digit code sent to your device.
                  </CardDescription>
                </CardHeader>
                <form onSubmit={handle2FA}>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="otp">Security Code</Label>
                      <Input 
                        id="otp" 
                        type="text" 
                        placeholder="123456" 
                        className="text-center text-2xl tracking-widest font-mono"
                        maxLength={6}
                        autoFocus
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Verify & Login"}
                    </Button>
                  </CardContent>
                </form>
              </Card>
            )}
          </Tabs>
          
          <div className="text-center text-sm text-muted-foreground">
            Need help? <a href="#" className="text-primary hover:underline">Contact IT Support</a>
          </div>
        </div>
      </div>

      {/* Right Side - Image */}
      <div className="hidden lg:block w-1/2 bg-muted relative overflow-hidden">
        <img 
          src={generatedImage}
          alt="Campus Technology"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary/90 to-primary/40 mix-blend-multiply" />
        <div className="absolute bottom-0 left-0 p-12 text-white">
          <h2 className="text-4xl font-bold font-heading mb-4">Smart Campus Management</h2>
          <p className="text-lg text-white/80 max-w-md">
            Experience seamless attendance tracking, real-time alerts, and comprehensive academic administration.
          </p>
        </div>
      </div>
    </div>
  );
}
