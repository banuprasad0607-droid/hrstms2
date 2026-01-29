import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Beaker, Eye, EyeOff, Loader2, ArrowLeft, Users, Package, UserCircle, KeyRound, Mail, Phone, Building } from 'lucide-react';
import { z } from 'zod';
import type { SelectedRole } from './RoleSelection';
import { supabase } from '@/integrations/supabase/client';

interface Department {
  id: string;
  name: string;
  code: string;
}

const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const signupSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  fullName: z.string().trim().min(2, 'Full name is required'),
  department: z.string().trim().min(1, 'Department is required'),
  phone: z.string().optional(),
});

const roleConfig = {
  hr_admin: {
    title: 'HR Admin',
    icon: Users,
    color: 'from-blue-500 to-blue-600',
    description: 'Manage employees, approvals, and onboarding',
  },
  store_incharge: {
    title: 'Store Admin',
    icon: Package,
    color: 'from-emerald-500 to-emerald-600',
    description: 'Control inventory and process requests',
  },
  employee: {
    title: 'Employee',
    icon: UserCircle,
    color: 'from-purple-500 to-purple-600',
    description: 'Submit requests and track status',
  },
};

export default function AuthLogin() {
  const [tab, setTab] = useState('login');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [departments, setDepartments] = useState<Department[]>([]);

  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [signupData, setSignupData] = useState({ email: '', password: '', fullName: '', department: '', phone: '' });

  const { signIn, signUp, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const selectedRole = (location.state as { selectedRole?: SelectedRole })?.selectedRole || 'employee';
  const roleInfo = roleConfig[selectedRole];
  const RoleIcon = roleInfo.icon;

  // Fetch departments on mount
  useEffect(() => {
    const fetchDepartments = async () => {
      const { data } = await supabase
        .from('departments')
        .select('id, name, code')
        .eq('is_active', true)
        .order('display_order', { ascending: true });
      setDepartments(data || []);
    };
    fetchDepartments();
  }, []);

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    try {
      loginSchema.parse(loginData);
    } catch (err) {
      if (err instanceof z.ZodError) {
        const fieldErrors: Record<string, string> = {};
        err.errors.forEach(e => { fieldErrors[e.path[0]] = e.message; });
        setErrors(fieldErrors);
        return;
      }
    }

    setLoading(true);
    const { error } = await signIn(loginData.email, loginData.password);
    setLoading(false);

    if (!error) {
      navigate('/dashboard');
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    try {
      signupSchema.parse(signupData);
    } catch (err) {
      if (err instanceof z.ZodError) {
        const fieldErrors: Record<string, string> = {};
        err.errors.forEach(e => { fieldErrors[e.path[0]] = e.message; });
        setErrors(fieldErrors);
        return;
      }
    }

    setLoading(true);
    const { error } = await signUp(signupData.email, signupData.password, signupData.fullName, signupData.department, signupData.phone, selectedRole);
    setLoading(false);

    if (!error) {
      setTab('login');
      setSignupData({ email: '', password: '', fullName: '', department: '', phone: '' });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1a4a47] via-[#2d6b66] to-[#1a4a47] p-4 relative overflow-hidden">
      {/* Ambient Background Elements */}
      <div className="absolute top-10 left-10 w-72 h-72 bg-[#4fd1c5]/20 rounded-full blur-[100px] animate-float opacity-70 pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-[#38b2ac]/20 rounded-full blur-[100px] animate-pulse opacity-70 pointer-events-none" />

      <div className="w-full max-w-md animate-fade-in relative z-10">
        {/* Back Button */}
        <Button
          variant="ghost"
          size="sm"
          className="mb-6 text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          onClick={() => navigate('/')}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Role Selection
        </Button>

        {/* Header */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-glow">
            <Beaker className="h-6 w-6 text-primary-foreground" />
          </div>
          <div className="text-white">
            <h1 className="text-xl font-display font-bold">ChemStock Pro</h1>
            <p className="text-xs text-white/70">HR & Solvent Management</p>
          </div>
        </div>

        {/* Selected Role Badge */}
        <div className="flex justify-center mb-6">
          <Badge className={`bg-gradient-to-r ${roleInfo.color} text-white px-4 py-2 text-sm flex items-center gap-2`}>
            <RoleIcon className="h-4 w-4" />
            Signing in as {roleInfo.title}
          </Badge>
        </div>

        <Card className="shadow-2xl border-white/10 glass bg-white/10 backdrop-blur-xl">
          <Tabs value={tab} onValueChange={setTab}>
            <CardHeader className="pb-4">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Login</TabsTrigger>
                <TabsTrigger value="signup">Sign Up</TabsTrigger>
              </TabsList>
            </CardHeader>

            <CardContent>
              <TabsContent value="login" className="space-y-4 mt-0">
                <div className="text-center mb-4">
                  <CardTitle className="text-lg text-white">Welcome Back</CardTitle>
                  <CardDescription className="text-white/70">Enter your credentials to access your dashboard</CardDescription>
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email" className="text-white">Email Address</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/70" />
                      <Input
                        id="login-email"
                        type="email"
                        placeholder="you@company.com"
                        value={loginData.email}
                        onChange={e => setLoginData(d => ({ ...d, email: e.target.value }))}
                        className={`pl-10 input-glass bg-white/10 border-white/10 text-white placeholder:text-white/50 focus:bg-white/20 ${errors.email ? 'border-destructive' : ''}`}
                      />
                    </div>
                    {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-password" className="text-white">Password</Label>
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/70" />
                      <Input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={loginData.password}
                        onChange={e => setLoginData(d => ({ ...d, password: e.target.value }))}
                        className={`pl-10 pr-10 ${errors.password ? 'border-destructive' : ''}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition-colors"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4 text-white/70" /> : <Eye className="h-4 w-4 text-white/70" />}
                      </button>
                    </div>
                    {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
                  </div>

                  <div className="flex justify-end">
                    <Button type="button" variant="link" className="text-xs text-white/70 hover:text-white px-0 h-auto">
                      Forgot password?
                    </Button>
                  </div>

                  <Button type="submit" className="w-full h-11" disabled={loading}>
                    {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Sign In
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup" className="space-y-4 mt-0">
                <div className="text-center mb-4">
                  <CardTitle className="text-lg text-white">Create Account</CardTitle>
                  <CardDescription className="text-white/70">Register as a new employee. Account needs approval.</CardDescription>
                </div>

                <form onSubmit={handleSignup} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name" className="text-white">Full Name</Label>
                    <div className="relative">
                      <UserCircle className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/70" />
                      <Input
                        id="signup-name"
                        placeholder="John Doe"
                        value={signupData.fullName}
                        onChange={e => setSignupData(d => ({ ...d, fullName: e.target.value }))}
                        className={`pl-10 input-glass bg-white/10 border-white/10 text-white placeholder:text-white/50 focus:bg-white/20 ${errors.fullName ? 'border-destructive' : ''}`}
                      />
                    </div>
                    {errors.fullName && <p className="text-xs text-destructive">{errors.fullName}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-email" className="text-white">Email Address</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/70" />
                      <Input
                        id="signup-email"
                        type="email"
                        placeholder="you@company.com"
                        value={signupData.email}
                        onChange={e => setSignupData(d => ({ ...d, email: e.target.value }))}
                        className={`pl-10 input-glass bg-white/10 border-white/10 text-white placeholder:text-white/50 focus:bg-white/20 ${errors.email ? 'border-destructive' : ''}`}
                      />
                    </div>
                    {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="signup-department" className="text-white">Department</Label>
                      <Select
                        value={signupData.department}
                        onValueChange={(value) => setSignupData(d => ({ ...d, department: value }))}
                      >
                        <SelectTrigger className={`${errors.department ? 'border-destructive' : ''}`}>
                          <Building className="h-4 w-4 mr-2 text-muted-foreground" />
                          <SelectValue placeholder="Select department" />
                        </SelectTrigger>
                        <SelectContent>
                          {departments.map(dept => (
                            <SelectItem key={dept.id} value={dept.name}>
                              {dept.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-phone" className="text-white">Phone</Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/70" />
                        <Input
                          id="signup-phone"
                          placeholder="+91 98765..."
                          value={signupData.phone}
                          onChange={e => setSignupData(d => ({ ...d, phone: e.target.value }))}
                          className="pl-10 input-glass bg-white/10 border-white/10 text-white placeholder:text-white/50 focus:bg-white/20"
                        />
                      </div>
                    </div>
                  </div>
                  {errors.department && <p className="text-xs text-destructive">{errors.department}</p>}

                  <div className="space-y-2">
                    <Label htmlFor="signup-password" className="text-white">Password</Label>
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/70" />
                      <Input
                        id="signup-password"
                        type="password"
                        placeholder="••••••••"
                        value={signupData.password}
                        onChange={e => setSignupData(d => ({ ...d, password: e.target.value }))}
                        className={`pl-10 input-glass bg-white/10 border-white/10 text-white placeholder:text-white/50 focus:bg-white/20 ${errors.password ? 'border-destructive' : ''}`}
                      />
                    </div>
                    {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
                  </div>

                  <Button type="submit" className="w-full h-11" disabled={loading}>
                    {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Create Account
                  </Button>

                  <p className="text-xs text-white/60 text-center">
                    By signing up, you agree to our Terms & Privacy Policy
                  </p>
                </form>
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}
