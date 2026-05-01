import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Target, ArrowLeft, Mail, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import logo from './assets/logo.png';

const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState<'EMAIL' | 'OTP' | 'SUCCESS'>('EMAIL');
  const [isOtpVerified, setIsOtpVerified] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error('Please enter your email address');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      if (res.ok) {
        setStep('OTP');
        setIsOtpVerified(false);
        toast.success('OTP sent to your email');
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to send OTP');
      }
    } catch (err) {
      toast.error('Failed to send OTP');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) {
      toast.error('Please enter the verification code');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp })
      });
      if (res.ok) {
        setIsOtpVerified(true);
        toast.success('Code verified successfully');
      } else {
        const data = await res.json();
        toast.error(data.error || 'Invalid or expired OTP');
      }
    } catch (err) {
      toast.error('Failed to verify OTP');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || !confirmPassword) {
      toast.error('Please enter and confirm your new password');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp, password: newPassword })
      });
      if (res.ok) {
        setStep('SUCCESS');
        toast.success('Password reset successfully');
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to reset password');
      }
    } catch (err) {
      toast.error('Failed to reset password');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white">
      {/* Left Side: Branding (Consistent with Login) */}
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
            Access recovery. <br />
            <span className="text-primary italic">Back to work in minutes.</span>
          </motion.h1>
          <p className="text-slate-400 mt-4 max-w-md">
            Lost your credentials? No problem. Enter your professional email and we'll send you a secure link to reset your password.
          </p>
        </div>

        <div className="relative z-10 text-slate-400 text-sm">
          © {new Date().getFullYear()} PikesSoft. All rights reserved.
        </div>
      </div>

      {/* Right Side: Reset Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-slate-50/50">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md space-y-8"
        >
          <div className="space-y-2">
            <Link to="/login" className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-primary transition-colors group">
              <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
              Back to Login
            </Link>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">Reset Password</h2>
            <p className="text-slate-500">We'll send a recovery link to your professional email.</p>
          </div>

          <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/50">
            {step === 'EMAIL' && (
              <form onSubmit={handleSendOTP} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="email" className="font-medium">Work Email Address</Label>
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

                <Button type="submit" disabled={isSubmitting} className="w-full py-6 text-base font-semibold rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-[0.98]">
                  {isSubmitting ? 'Sending...' : 'Send OTP'}
                </Button>
              </form>
            )}

            {step === 'OTP' && (
              <div className="space-y-6">
                <div className="space-y-2 text-center">
                  <p className="text-sm text-slate-500">
                    Step: {isOtpVerified ? 'Set New Password' : 'Verify Identity'}
                  </p>
                  <p className="text-xs text-slate-400">For security: <span className="font-medium text-slate-900">{email}</span></p>
                </div>

                {!isOtpVerified ? (
                  <form onSubmit={handleVerifyOTP} className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="otp" className="font-medium text-slate-700">Verification Code</Label>
                      <Input 
                        id="otp" 
                        type="text" 
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        placeholder="Enter 6-digit OTP" 
                        className="py-6 rounded-xl border-slate-200 focus:border-primary focus:ring-primary/10 text-center text-lg tracking-widest font-bold text-slate-900"
                      />
                    </div>
                    <Button type="submit" disabled={isSubmitting} className="w-full py-6 text-base font-semibold rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-[0.98]">
                      {isSubmitting ? 'Verifying...' : 'Verify Code'}
                    </Button>
                    <p className="text-center text-xs text-slate-500">
                      Didn't receive a code? <button type="button" onClick={() => setStep('EMAIL')} className="text-primary font-medium hover:underline">Try again</button>
                    </p>
                  </form>
                ) : (
                  <form onSubmit={handleResetPassword} className="space-y-6">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="newPassword" className="font-medium text-slate-700">New Password</Label>
                        <Input 
                          id="newPassword" 
                          type="password" 
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="••••••••" 
                          className="py-6 rounded-xl border-slate-200 focus:border-primary focus:ring-primary/10 transition-all text-slate-900"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="confirmPassword" className="font-medium text-slate-700">Confirm New Password</Label>
                        <Input 
                          id="confirmPassword" 
                          type="password" 
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="••••••••" 
                          className="py-6 rounded-xl border-slate-200 focus:border-primary focus:ring-primary/10 transition-all text-slate-900"
                        />
                      </div>
                    </div>

                    <Button type="submit" disabled={isSubmitting} className="w-full py-6 text-base font-semibold rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-[0.98]">
                      {isSubmitting ? 'Updating...' : 'Update Password'}
                    </Button>
                  </form>
                )}
              </div>
            )}

            {step === 'SUCCESS' && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-4 space-y-4"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-50 text-green-600 mb-2">
                  <ShieldCheck className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Successfully Reset</h3>
                <p className="text-slate-500">
                  Your password has been updated. You can now sign in with your new credentials.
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

          <div className="text-center">
            <p className="text-sm text-slate-500">
              Need technical assistance? <br />
              <a href="#" className="font-medium text-primary hover:underline">Contact Support</a>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
