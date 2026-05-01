import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import {
  Briefcase,
  Target,
  Users as UsersIcon,
  TrendingUp,
  TrendingDown,
  Clock
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';
import { motion } from 'motion/react';

const Dashboard: React.FC = () => {
  const { appUser } = useAuth();
  const location = useLocation();
  const [stats, setStats] = useState({
    totalBids: 0,
    totalLeads: 0,
    activeProfiles: 0,
    conversionRate: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [bidsRes, leadsRes, profilesRes] = await Promise.all([
          fetch(`${import.meta.env.VITE_API_BASE_URL}/bids`),
          fetch(`${import.meta.env.VITE_API_BASE_URL}/leads`),
          fetch(`${import.meta.env.VITE_API_BASE_URL}/profiles`)
        ]);

        const bids = bidsRes.ok ? await bidsRes.json() : [];
        const leads = leadsRes.ok ? await leadsRes.json() : [];
        const profiles = profilesRes.ok ? await profilesRes.json() : [];

        const activeProfiles = profiles.filter((p: any) => p.status === 'Active');

        setStats({
          totalBids: bids.length,
          totalLeads: leads.length,
          activeProfiles: activeProfiles.length,
          conversionRate: bids.length > 0 ? (leads.length / bids.length) * 100 : 0
        });
      } catch (err) {
        console.error('Error fetching dashboard stats:', err);
      }
    };

    fetchStats();
  }, [(location as any).key]);

  const chartData = [
    { name: 'Mon', bids: 4, leads: 1 },
    { name: 'Tue', bids: 7, leads: 2 },
    { name: 'Wed', bids: 5, leads: 3 },
    { name: 'Thu', bids: 8, leads: 2 },
    { name: 'Fri', bids: 12, leads: 5 },
    { name: 'Sat', bids: 3, leads: 1 },
    { name: 'Sun', bids: 2, leads: 0 },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">Dashboard</h2>
        <p className="text-slate-500">Welcome back, {appUser?.displayName}. Here's what's happening today.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Bids"
          value={stats.totalBids}
          icon={Briefcase}
          trend="+12%"
          trendUp={true}
        />
        <StatCard
          title="Total Leads"
          value={stats.totalLeads}
          icon={Target}
          trend="+5%"
          trendUp={true}
        />
        <StatCard
          title="Active Profiles"
          value={stats.activeProfiles}
          icon={TrendingUp}
          trend="Stable"
          trendUp={true}
        />
        <StatCard
          title="Conversion"
          value={`${stats.conversionRate.toFixed(1)}%`}
          icon={Clock}
          trend="-2%"
          trendUp={false}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Bidding vs Leads Activity</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                <Tooltip />
                <Bar dataKey="bids" fill="var(--color-primary)" radius={[4, 4, 0, 0]} className="fill-blue-600" />
                <Bar dataKey="leads" fill="var(--color-secondary)" radius={[4, 4, 0, 0]} className="fill-green-500" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Recent Milestones</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                    <Target className="w-5 h-5" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium leading-none">New Lead from Upwork</p>
                    <p className="text-sm text-slate-500">Converted by Bidder A</p>
                  </div>
                  <div className="text-sm font-medium text-green-600">+$2.4k</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, trend, trendUp }: any) => (
  <Card className="overflow-hidden">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium text-slate-500">{title}</CardTitle>
      <Icon className="h-4 w-4 text-slate-500" />
    </CardHeader>
    <CardContent>
      <div className="text-3xl font-bold tracking-tight">{value}</div>
      <div className="flex items-center text-xs mt-1">
        {trendUp ? (
          <TrendingUp className="h-3 w-3 text-green-500 mr-1" />
        ) : (
          <TrendingDown className="h-3 w-3 text-red-500 mr-1" />
        )}
        <span className={trendUp ? "text-green-600" : "text-red-600"}>{trend}</span>
        <span className="text-slate-400 ml-1">since last month</span>
      </div>
    </CardContent>
  </Card>
);

export default Dashboard;
