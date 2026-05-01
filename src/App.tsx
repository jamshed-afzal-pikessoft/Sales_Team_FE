import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import LoginPage from './LoginPage';
import ForgotPasswordPage from './ForgotPasswordPage';
import VerifyPage from './VerifyPage';
import { Toaster } from './components/ui/sonner';
import {
  Users,
  Briefcase,
  Target,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
  CreditCard,
  UserCircle,
  Settings
} from 'lucide-react';

import { Button } from './components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from './components/ui/sheet';
import { cn } from './lib/utils';
import Dashboard from './pages/Dashboard';
import ProfilesPage from './pages/Profiles';
import BidsPage from './pages/Bids';
import LeadsPage from './pages/Leads';
import UsersPage from './pages/Users';
import BiddersPage from './pages/Bidders';
import LeadDetails from './pages/LeadDetails';
import logo from './assets/logo.png';

const SidebarItem = ({ to, icon: Icon, children, active }: any) => (
  <Link
    to={to}
    className={cn(
      "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors group",
      active
        ? "bg-primary text-primary-foreground"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    )}
  >
    <Icon className={cn("w-5 h-5", active ? "" : "text-slate-400 group-hover:text-slate-900")} />
    <span className="font-medium">{children}</span>
  </Link>
);

const AppShell = ({ children }: { children: React.ReactNode }) => {
  const { appUser, signOut } = useAuth();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isAdmin = appUser?.role === 'ADMIN';

  const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/profiles', icon: UserCircle, label: 'Profiles' },
    { to: '/bids', icon: Briefcase, label: 'Bids' },
    { to: '/leads', icon: Target, label: 'Leads' },
    { to: '/bidders', icon: Users, label: 'Bidders & Agents' },
    ...(isAdmin ? [{ to: '/users', icon: Settings, label: 'User Management' }] : [])
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="p-6">
        <div className="flex items-center gap-3">
          <img src={logo} alt="PikesSoft Logo" className="w-10 h-10 object-contain" />
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">PikesSoft</h1>
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-1">
        {navItems.map((item) => (
          <SidebarItem
            key={item.to}
            to={item.to}
            icon={item.icon}
            active={location.pathname === item.to}
          >
            {item.label}
          </SidebarItem>
        ))}
      </nav>

      <div className="p-4 mt-auto border-t border-slate-100">
        <div className="flex items-center gap-3 px-4 py-3 mb-2">
          <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold uppercase">
            {appUser?.displayName?.charAt(0) || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">{appUser?.displayName}</p>
            <p className="text-xs text-slate-500 truncate capitalize">{appUser?.role.toLowerCase()}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start text-slate-600 hover:text-red-600 hover:bg-red-50"
          onClick={signOut}
        >
          <LogOut className="w-5 h-5 mr-3" />
          Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72">
        <SidebarContent />
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 lg:hidden flex items-center px-4">
          <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(true)}>
            <Menu className="w-6 h-6" />
          </Button>
          <div className="ml-4 font-bold text-lg flex items-center gap-2">
            <img src={logo} alt="PikesSoft Logo" className="w-8 h-8 object-contain" />
            PikesSoft
          </div>
        </header>

        <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
          <SheetContent side="left" className="p-0 w-72">
            <SidebarContent />
          </SheetContent>
        </Sheet>

        <div className="flex-1 p-4 lg:p-8 overflow-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

const PrivateRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();

  if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;
  if (!user) return <Navigate to="/login" />;

  return <AppShell>{children}</AppShell>;
};

const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { appUser } = useAuth();
  if (appUser && appUser.role !== 'ADMIN') return <Navigate to="/" />;
  return <>{children}</>;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/verify" element={<VerifyPage />} />
          <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/profiles" element={<PrivateRoute><ProfilesPage /></PrivateRoute>} />
          <Route path="/bids" element={<PrivateRoute><BidsPage /></PrivateRoute>} />
          <Route path="/leads" element={<PrivateRoute><LeadsPage /></PrivateRoute>} />
          <Route path="/leads/:id" element={<PrivateRoute><LeadDetails /></PrivateRoute>} />
          <Route path="/bidders" element={<PrivateRoute><BiddersPage /></PrivateRoute>} />
          <Route path="/users" element={<PrivateRoute><AdminRoute><UsersPage /></AdminRoute></PrivateRoute>} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </AuthProvider>
  );
}
