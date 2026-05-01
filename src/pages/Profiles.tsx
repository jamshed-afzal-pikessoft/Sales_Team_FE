import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Profile } from '../types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '../components/ui/table';
import { Button } from '../components/ui/button';
import { Plus, Search, MoreVertical, Edit, Trash2, User, Mail, Loader2 } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription
} from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../components/ui/alert-dialog';

interface ProfileFormState {
  name: string;
  platform: string;
  type: string;
  status: string;
  accountEmail: string;
  ownerName: string;
  description: string;
  skills: string;
}

const defaultForm: ProfileFormState = {
  name: '',
  platform: 'Upwork',
  type: 'Individual',
  status: 'Active',
  accountEmail: '',
  ownerName: '',
  description: '',
  skills: '',
};

const ProfilesPage: React.FC = () => {
  const { appUser } = useAuth();
  const location = useLocation();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState<ProfileFormState>(defaultForm);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileFormState, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/profiles`);
      if (res.ok) setProfiles(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [appUser, (location as any).key]);

  const handleOpenModal = (profile: Profile | null = null) => {
    setEditingProfile(profile);
    if (profile) {
      setForm({
        name: profile.name,
        platform: profile.platform,
        accountEmail: profile.accountEmail,
        type: profile.type,
        skills: profile.skills || '',
        description: profile.description,
        status: profile.status
      });
    } else {
      setForm(defaultForm);
    }
    setErrors({});
    setIsModalOpen(true);
  };

  const validate = () => {
    const newErrors: Partial<Record<keyof ProfileFormState, boolean>> = {};
    if (!form.name.trim()) newErrors.name = true;
    if (!form.platform.trim()) newErrors.platform = true;
    if (!form.accountEmail.trim() || !/^\S+@\S+\.\S+$/.test(form.accountEmail)) newErrors.accountEmail = true;
    if (!form.type) newErrors.type = true;
    if (!form.skills.trim()) newErrors.skills = true;
    if (!form.description.trim()) newErrors.description = true;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please complete all mandatory fields correctly');
      return;
    }

    setIsSubmitting(true);
    try {
      const url = editingProfile
        ? `${import.meta.env.VITE_API_BASE_URL}/profiles/${editingProfile.id}`
        : `${import.meta.env.VITE_API_BASE_URL}/profiles`;

      const payload = {
        ...form,
        ownerId: appUser?.uid || null,
        ownerName: appUser?.displayName || null,
        createdAt: editingProfile?.createdAt || new Date().toISOString()
      };

      const res = await fetch(url, {
        method: editingProfile ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        toast.success(editingProfile ? 'Profile updated' : 'Profile added');
        setIsModalOpen(false);
        fetchData();
      } else {
        toast.error('Failed to save profile');
      }
    } catch (e) {
      toast.error('Connection error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (id: string) => {
    setDeleteId(id);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/profiles/${deleteId}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Profile deleted');
        fetchData();
      } else {
        toast.error('Failed to delete profile');
      }
    } catch (e) {
      toast.error('Connection error');
    } finally {
      setIsDeleteDialogOpen(false);
      setDeleteId(null);
      setIsSubmitting(false);
    }
  };

  const filteredProfiles = profiles.filter(p => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      p.name?.toLowerCase().includes(searchLower) ||
      p.platform?.toLowerCase().includes(searchLower)
    );
  });

  const isViewer = appUser?.role === 'VIEWER';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Profiles</h2>
          <p className="text-slate-500">Manage bidding accounts and platforms.</p>
        </div>
        {!isViewer && (
          <Button
            onClick={() => handleOpenModal()}
            disabled={isLoading}
            className="bg-black text-white hover:bg-black/90 h-11 px-6"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Profile
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2 bg-white p-3 rounded-lg border border-slate-200">
        <Search className="w-5 h-5 text-slate-400 ml-2" />
        <Input
          placeholder="Search by name or platform..."
          className="border-none shadow-none focus-visible:ring-0"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Profile Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Platform</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-slate-500">
                  <div className="flex items-center justify-center gap-2">
                    <span className="w-5 h-5 rounded-full border-2 border-slate-300 border-t-slate-900 animate-spin"></span>
                    Loading profiles...
                  </div>
                </TableCell>
              </TableRow>
            ) : filteredProfiles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-slate-500">
                  No profiles found.
                </TableCell>
              </TableRow>
            ) : (
              filteredProfiles.map((profile) => (
                <TableRow key={profile.id} className="hover:bg-slate-50 transition-colors">
                  <TableCell className="font-medium">{profile.name}</TableCell>
                  <TableCell>{profile.accountEmail}</TableCell>
                  <TableCell>{profile.platform}</TableCell>
                  <TableCell>{profile.type}</TableCell>
                  <TableCell>
                    <Badge
                      variant={profile.status === 'Active' ? 'default' : 'secondary'}
                      className={profile.status === 'Active' ? 'bg-green-100 text-green-700 hover:bg-green-100 rounded-full' : 'rounded-full'}
                    >
                      {profile.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {!isViewer && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon"><MoreVertical className="w-4 h-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" side="bottom">
                          <DropdownMenuItem onClick={() => handleOpenModal(profile)}>
                            <Edit className="w-4 h-4 mr-2" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(profile.id)} className="text-red-600">
                            <Trash2 className="w-4 h-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-2xl p-8">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>{editingProfile ? 'Edit Profile' : 'Create Profile'}</DialogTitle>
              <DialogDescription>Enter the details for the bidding account.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="grid gap-3">
                <Label htmlFor="name" className="text-base font-semibold">Account Display Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                  <Input
                    id="name"
                    placeholder="e.g. John Doe (Standard)"
                    className={`h-12 pl-10 ${errors.name ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="grid gap-3">
                  <Label htmlFor="platform" className="text-base font-semibold">Platform</Label>
                  <Input
                    id="platform"
                    placeholder="e.g. Upwork"
                    className={`h-12 ${errors.platform ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                    value={form.platform}
                    onChange={(e) => setForm({ ...form, platform: e.target.value })}
                  />
                </div>
                <div className="grid gap-3">
                  <Label htmlFor="email" className="text-base font-semibold">Account Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="email@example.com"
                      className={`h-12 pl-10 ${errors.accountEmail ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                      value={form.accountEmail}
                      onChange={(e) => setForm({ ...form, accountEmail: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="grid gap-3">
                  <Label htmlFor="type" className="text-base font-semibold">Profile Type</Label>
                  <Select
                    value={form.type}
                    onValueChange={(val: 'Individual' | 'Agency') => setForm({ ...form, type: val })}
                  >
                    <SelectTrigger className={`h-12 ${errors.type ? 'border-red-500 focus-visible:ring-red-500' : ''}`}>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent position="popper" side="bottom">
                      <SelectItem value="Individual">Individual</SelectItem>
                      <SelectItem value="Agency">Agency</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-3">
                  <Label htmlFor="status" className="text-base font-semibold">Status</Label>
                  <Select
                    value={form.status}
                    onValueChange={(val: 'Active' | 'Inactive') => setForm({ ...form, status: val })}
                  >
                    <SelectTrigger className="h-12">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent position="popper" side="bottom">
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-3">
                <Label htmlFor="skills" className="text-base font-semibold">Skills / Keywords</Label>
                <Input
                  id="skills"
                  placeholder="e.g. React, Node.js, Python"
                  className={`h-12 ${errors.skills ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                  value={form.skills}
                  onChange={(e) => setForm({ ...form, skills: e.target.value })}
                />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="description" className="text-base font-semibold">Profile Description Summary</Label>
                <Textarea
                  id="description"
                  placeholder="Summarize the profile's main selling points..."
                  className={`min-h-[120px] resize-none ${errors.description ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter className="pt-6">
              <Button type="button" variant="ghost" disabled={isSubmitting} onClick={() => setIsModalOpen(false)} className="h-11 px-6">Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-black text-white hover:bg-black/90 h-11 px-8 min-w-[120px]">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Profile'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the profile record.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting} variant="outline" size="default">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={isSubmitting}
              className="bg-red-600 hover:bg-red-700 min-w-[130px]"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete Profile'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ProfilesPage;
