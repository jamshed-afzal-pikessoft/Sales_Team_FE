import React from 'react';
import { useAuth } from './context/AuthContext';
import { googleSignIn, emailSignIn } from './services/authService';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Target, ArrowRight, ShieldCheck, Zap, BarChart3, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import logo from './assets/logo.png';

const LoginPage: React.FC = () => {
  const { loading, setSession } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-slate-50">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  );

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please enter both email and password');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await emailSignIn(email, password);
      // Wait for React to process before the router takes over
      setSession(data.token, data.user, data.appUser);
      toast.success('Signed in successfully');
      navigate('/');
    } catch (error: any) {
      if (error.code === 'auth/operation-not-allowed') {
        toast.error('Email/Password login is not enabled in Firebase. Please enable it in the Firebase Console under Authentication > Sign-in method.');
      } else if (error.pending) {
        toast.error(error.message);
        navigate(`/verify?email=${encodeURIComponent(email)}`);
      } else {
        toast.error(error.message || 'Failed to sign in');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white">
      {/* Left Side: Branding/Value Prop */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-900 relative overflow-hidden flex-col justify-between p-12">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_30%,#3b82f6_0%,transparent_50%)]" />
          <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_70%_70%,#1e40af_0%,transparent_50%)]" />
        </div>

        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="relative z-10 flex items-center gap-3"
        >
          <img src={logo} alt="PikesSoft Logo" className="w-12 h-12 object-contain" />
          <span className="text-2xl font-bold text-white tracking-tight">PikesSoft</span>
        </motion.div>

        <div className="relative z-10 space-y-8">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-5xl font-bold text-white leading-tight"
          >
            Empower your team to <br />
            <span className="text-primary italic">win more bids.</span>
          </motion.h1>
          
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="grid gap-6"
          >
            <FeatureItem 
              icon={BarChart3} 
              title="Real-time Analytics" 
              desc="Track conversion rates and bidding volume across all profiles." 
            />
            <FeatureItem 
              icon={ShieldCheck} 
              title="Role-Based Security" 
              desc="Granular permissions for Viewers, Bidders, and Admins." 
            />
            <FeatureItem 
              icon={Zap} 
              title="Smart Lead Conversion" 
              desc="Instantly turn successful bids into actionable client leads." 
            />
          </motion.div>
        </div>

        <div className="relative z-10 text-slate-400 text-sm">
          © {new Date().getFullYear()} PikesSoft. All rights reserved.
        </div>
      </div>

      {/* Right Side: Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-slate-50/50">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md space-y-8"
        >
          <div className="text-center lg:text-left space-y-2">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">Welcome Back</h2>
            <p className="text-slate-500">Enter your credentials to access your dashboard.</p>
          </div>

          <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/50 space-y-6">
            <form onSubmit={handleEmailLogin} className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="font-medium text-slate-700">Email Address</Label>
                  <Input 
                    id="email" 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com" 
                    className="py-6 rounded-xl border-slate-200 focus:border-primary focus:ring-primary/10 transition-all text-slate-900"
                    autoComplete="email"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="font-medium text-slate-700">Password</Label>
                    <Link to="/forgot-password" title="Recover your password" className="text-sm font-medium text-primary hover:underline">Forgot password?</Link>
                  </div>
                  <Input 
                    id="password" 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••" 
                    className="py-6 rounded-xl border-slate-200 focus:border-primary focus:ring-primary/10 transition-all text-slate-900"
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <Button 
                type="submit"
                disabled={isSubmitting}
                className="w-full py-6 text-base font-semibold rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-[0.98]"
              >
                {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Sign In'}
              </Button>
            </form>
          </div>

          <p className="text-center text-sm text-slate-500">
            For security, please contact your manager if you <br />
            cannot access your account.
          </p>
        </motion.div>
      </div>
    </div>
  );
};
const FeatureItem = ({ icon: Icon, title, desc }: any) => (
  <div className="flex gap-4 items-start">
    <div className="bg-slate-800 p-2 rounded-lg shrink-0">
      <Icon className="w-5 h-5 text-primary" />
    </div>
    <div>
      <h3 className="text-white font-semibold">{title}</h3>
      <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
    </div>
  </div>
);

export default LoginPage;
