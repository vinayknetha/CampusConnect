import { useState } from 'react';
import { useStore, USERS } from '@/lib/store';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  ShieldCheck, 
  Loader2, 
  GraduationCap, 
  Users, 
  BookOpen, 
  Shield, 
  Building2,
  ArrowRight,
  Lock,
  Mail,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';
import generatedImage from '@assets/generated_images/modern_abstract_university_campus_technology_vector_illustration.png';

const roleOptions = [
  { id: 'super_admin', label: 'Super Admin', icon: Shield, description: 'Full system access' },
  { id: 'dept_admin', label: 'Dept Admin', icon: Building2, description: 'Department management' },
  { id: 'staff', label: 'Staff', icon: Users, description: 'Administrative tasks' },
  { id: 'faculty', label: 'Faculty', icon: BookOpen, description: 'Teaching & attendance' },
  { id: 'student', label: 'Student', icon: GraduationCap, description: 'View attendance & courses' },
];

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
    const user = USERS.find(u => u.roles.includes(role));
    if (user) setEmail(user.email);
  };

  return (
    <div className="min-h-screen w-full flex">
      {/* Left Side - Branding & Image */}
      <div className="hidden lg:flex w-1/2 relative overflow-hidden bg-gradient-to-br from-primary via-primary/90 to-primary/80">
        <div className="absolute inset-0">
          <img 
            src={generatedImage}
            alt="Campus Technology"
            className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-overlay"
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent" />
        </div>
        
        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30">
              <span className="text-xl font-bold font-heading">C1</span>
            </div>
            <div>
              <h1 className="text-xl font-bold font-heading">Campus One</h1>
              <p className="text-sm text-white/70">Smart University Management</p>
            </div>
          </div>

          <div className="space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-sm">
                <Sparkles className="w-4 h-4" />
                <span>Trusted by 500+ institutions</span>
              </div>
              <h2 className="text-5xl font-bold font-heading leading-tight">
                Transform Your<br />Campus Experience
              </h2>
              <p className="text-lg text-white/80 max-w-md leading-relaxed">
                Experience seamless attendance tracking, real-time emergency alerts, and comprehensive academic administration all in one platform.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-6">
              <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20">
                <div className="text-3xl font-bold mb-1">10K+</div>
                <div className="text-sm text-white/70">Active Users</div>
              </div>
              <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20">
                <div className="text-3xl font-bold mb-1">99.9%</div>
                <div className="text-sm text-white/70">Uptime</div>
              </div>
              <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20">
                <div className="text-3xl font-bold mb-1">24/7</div>
                <div className="text-sm text-white/70">Support</div>
              </div>
            </div>
          </div>

          <div className="text-sm text-white/60">
            © 2025 Campus One. All rights reserved.
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-8 bg-background">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-primary text-primary-foreground mb-4">
              <span className="text-2xl font-bold font-heading">C1</span>
            </div>
            <h1 className="text-2xl font-bold font-heading">Campus One</h1>
          </div>

          {!show2FA ? (
            <div className="space-y-6 animate-in fade-in duration-500">
              <div className="space-y-2">
                <h2 className="text-2xl font-bold font-heading tracking-tight text-foreground">
                  Welcome back
                </h2>
                <p className="text-muted-foreground">
                  Select your role and sign in to continue
                </p>
              </div>

              {/* Role Selection */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">Sign in as</Label>
                <div className="grid grid-cols-5 gap-2">
                  {roleOptions.map((role) => {
                    const Icon = role.icon;
                    const isSelected = selectedRole === role.id;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => handleRoleChange(role.id)}
                        className={cn(
                          "flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all duration-200",
                          isSelected 
                            ? "border-primary bg-primary/5 text-primary shadow-sm" 
                            : "border-border hover:border-primary/50 hover:bg-muted/50 text-muted-foreground hover:text-foreground"
                        )}
                        data-testid={`role-${role.id}`}
                      >
                        <Icon className={cn("w-5 h-5", isSelected && "text-primary")} />
                        <span className="text-[10px] font-medium leading-tight text-center">
                          {role.id === 'super_admin' ? 'Admin' : 
                           role.id === 'dept_admin' ? 'Dept' : 
                           role.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  {roleOptions.find(r => r.id === selectedRole)?.description}
                </p>
              </div>

              {/* Login Form */}
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                      id="email" 
                      type="email" 
                      placeholder="name@campus.one" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10 h-11"
                      required 
                      data-testid="input-email"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-sm font-medium">Password</Label>
                    <a href="#" className="text-xs text-primary hover:underline">Forgot password?</a>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                      id="password" 
                      type="password" 
                      value="password" 
                      readOnly 
                      className="pl-10 h-11"
                      data-testid="input-password"
                    />
                  </div>
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full h-11 font-medium text-base gap-2 group" 
                  disabled={isLoading}
                  data-testid="button-signin"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </Button>
              </form>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">Demo Mode</span>
                </div>
              </div>

              <p className="text-center text-sm text-muted-foreground">
                This is a demonstration. Select any role above to explore the system.
              </p>
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
              <div className="text-center space-y-2">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 mb-2">
                  <ShieldCheck className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold font-heading">Verify Your Identity</h2>
                <p className="text-muted-foreground">
                  Enter the 6-digit code sent to your device
                </p>
              </div>

              <Card className="border-2 border-primary/20 shadow-lg">
                <CardContent className="pt-6">
                  <form onSubmit={handle2FA} className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="otp" className="sr-only">Security Code</Label>
                      <Input 
                        id="otp" 
                        type="text" 
                        placeholder="• • • • • •" 
                        className="text-center text-3xl tracking-[0.5em] font-mono h-14 border-2"
                        maxLength={6}
                        autoFocus
                        data-testid="input-otp"
                      />
                      <p className="text-xs text-center text-muted-foreground">
                        Enter any 6 digits for demo
                      </p>
                    </div>
                    <Button 
                      type="submit" 
                      className="w-full h-11 font-medium text-base gap-2" 
                      disabled={isLoading}
                      data-testid="button-verify"
                    >
                      {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          Verify & Continue
                        </>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <button 
                onClick={() => setShow2FA(false)}
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                ← Back to login
              </button>
            </div>
          )}
          
          <div className="text-center text-sm text-muted-foreground pt-4 border-t border-border">
            Need help? <a href="#" className="text-primary hover:underline font-medium">Contact IT Support</a>
          </div>
        </div>
      </div>
    </div>
  );
}
