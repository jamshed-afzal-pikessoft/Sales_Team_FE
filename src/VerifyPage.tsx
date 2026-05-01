import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { ShieldCheck, Mail, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import logo from './assets/logo.png';

const VerifyPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [otp, setOtp] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !otp) {
      toast.error('Please enter both email and verification code');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp })
      });

      if (res.ok) {
        setIsSuccess(true);
        toast.success('Account verified successfully!');
      } else {
        const data = await res.json();
        toast.error(data.error || 'Verification failed');
      }
    } catch (err) {
      toast.error('Failed to verify account');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white">
      {/* Left Side: Branding */}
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

        <div className="relative z-10">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-bold text-white leading-tight"
          >
            One step closer to <br />
            <span className="text-primary italic">joining the team.</span>
          </motion.h1>
          <p className="text-slate-400 mt-4 max-w-md">
            Verify your identity to activate your account and start managing shared sales data with your team.
          </p>
        </div>

        <div className="relative z-10 text-slate-400 text-sm">
          © {new Date().getFullYear()} PikesSoft. All rights reserved.
        </div>
      </div>

      {/* Right Side: Verify Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-slate-50/50">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md space-y-8"
        >
          <div className="text-center lg:text-left space-y-2">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">Verify Account</h2>
            <p className="text-slate-500">Enter your code to complete registration.</p>
          </div>

          <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/50">
            {!isSuccess ? (
              <form onSubmit={handleVerify} className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email" className="font-medium text-slate-700">Email Address</Label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input 
                        id="email" 
                        type="email" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com" 
                        className="pl-12 py-6 rounded-xl border-slate-200 focus:border-primary focus:ring-primary/10 transition-all text-slate-900"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="otp" className="font-medium text-slate-700">Verification Code</Label>
                    <Input 
                      id="otp" 
                      type="text" 
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="Enter 6-digit code" 
                      className="py-6 rounded-xl border-slate-200 focus:border-primary focus:ring-primary/10 text-center text-lg tracking-widest font-bold text-slate-900"
                    />
                  </div>
                </div>

                <Button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="w-full py-6 text-base font-semibold rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-[0.98]"
                >
                  {isSubmitting ? 'Verifying...' : 'Verify & Continue'}
                </Button>
              </form>
            ) : (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-4 space-y-4"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-50 text-green-600 mb-2">
                  <ShieldCheck className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Verification Complete</h3>
                <p className="text-slate-500">
                  Your email has been verified. You can now sign in to your dashboard.
                </p>
                <Button 
                  asChild
                  className="w-full py-6 rounded-xl"
                >
                  <Link to="/login">Go to Login</Link>
                </Button>
              </motion.div>
            )}
          </div>

          <p className="text-center text-sm text-slate-500">
            Need a new code? <button onClick={() => toast.info('Contact Admin to resend verification')} className="text-primary font-medium hover:underline">Contact Support</button>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default VerifyPage;
