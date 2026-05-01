import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AppUser } from '../types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '../components/ui/table';
import { Button } from '../components/ui/button';
import {
  MoreVertical,
  Shield,
  UserX,
  CheckCircle2,
  Plus,
  Search,
  Edit,
  Eye,
  EyeOff,
  Loader2
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { Input } from '../components/ui/input';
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

const UsersPage: React.FC = () => {
  const { appUser } = useAuth();
  const location = useLocation();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteUid, setDeleteUid] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    displayName: '',
    email: '',
    password: '',
    role: 'VIEWER',
    status: 'ACTIVE'
  });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/users`);
      if (res.ok) setUsers(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [appUser, (location as any).key]);

  const updateRole = async (uid: string, role: string) => {
    try {
      await fetch(`${import.meta.env.VITE_API_BASE_URL}/users/${uid}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role })
      });
      toast.success('Role updated');
      fetchData();
    } catch (err) {
      toast.error('Failed to update role');
    }
  };

  const updateStatus = async (uid: string, status: string) => {
    try {
      await fetch(`${import.meta.env.VITE_API_BASE_URL}/users/${uid}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      toast.success('User status updated');
      fetchData();
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const deleteUser = (uid: string) => {
    setDeleteUid(uid);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteUid) return;
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/users/${deleteUid}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        toast.success('User deleted successfully');
        fetchData();
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(`Error: ${errData.error || 'Failed to delete user'}`);
      }
    } catch (err) {
      toast.error('Failed to delete user');
    } finally {
      setIsDeleteDialogOpen(false);
      setDeleteUid(null);
    }
  };

  const validate = () => {
    const newErrors: Record<string, boolean> = {};
    if (!form.displayName.trim()) newErrors.displayName = true;
    if (!form.email || !/^\S+@\S+\.\S+$/.test(form.email)) newErrors.email = true;
    if (!editingUser && (!form.password || form.password.length < 6)) newErrors.password = true;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSaveUser = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please complete all fields correctly');
      return;
    }

    setIsSubmitting(true);
    try {
      const url = editingUser
        ? `${import.meta.env.VITE_API_BASE_URL}/users/${editingUser.uid}`
        : `${import.meta.env.VITE_API_BASE_URL}/users`;

      const method = editingUser ? 'PUT' : 'POST';

      const payload: any = { ...form };
      if (editingUser && !payload.password) {
        delete payload.password; // Don't send empty password on update
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        toast.success(editingUser ? 'User updated successfully' : 'User created successfully');
        setIsModalOpen(false);
        setEditingUser(null);
        setErrors({});
        fetchData();
      } else {
        const errData = await res.json();
        toast.error(errData.error || 'Failed to save user');
      }
    } catch (err) {
      toast.error('Failed to save user');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openModal = (user: AppUser | null = null) => {
    setEditingUser(user);
    if (user) {
      setForm({
        displayName: user.displayName,
        email: user.email,
        password: '', // Don't show the hashed password
        role: user.role,
        status: user.status
      });
    } else {
      setForm({
        displayName: '',
        email: '',
        password: '',
        role: 'VIEWER',
        status: 'ACTIVE'
      });
    }
    setErrors({});
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const filteredUsers = users.filter(u =>
    u.displayName.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">User Management</h2>
          <p className="text-slate-500">Manage team members and their permissions.</p>
        </div>
        <Button
          onClick={() => openModal()}
          disabled={isLoading}
          className="bg-black text-white hover:bg-black/90 h-11 px-6"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add User
        </Button>
      </div>

      <div className="flex items-center gap-4 bg-white p-3 rounded-lg border border-slate-200">
        <Search className="w-5 h-5 text-slate-400 ml-2" />
        <Input
          placeholder="Search user by name or email..."
          className="border-none shadow-none focus-visible:ring-0"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-slate-500">
                  <div className="flex items-center justify-center gap-2">
                    <span className="w-5 h-5 rounded-full border-2 border-slate-300 border-t-slate-900 animate-spin"></span>
                    Loading users...
                  </div>
                </TableCell>
              </TableRow>
            ) : filteredUsers.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="h-32 text-center text-slate-500">No users found.</TableCell></TableRow>
            ) : (
              filteredUsers.map((user) => (
                <TableRow key={user.uid}>
                  <TableCell className="font-medium">{user.displayName}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-semibold text-xs tracking-wider">
                      {user.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.status === 'ACTIVE' ? 'default' : 'secondary'} className={user.status === 'ACTIVE' ? 'bg-green-100 text-green-700 rounded-full hover:bg-green-100' : 'rounded-full'}>
                      {user.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon"><MoreVertical className="w-4 h-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" side="bottom">
                        <DropdownMenuItem onClick={() => openModal(user)}>
                          <Edit className="w-4 h-4 mr-2" /> Edit Details
                        </DropdownMenuItem>
                        {user.status === 'ACTIVE' ? (
                          <DropdownMenuItem onClick={() => updateStatus(user.uid, 'INACTIVE')} className="text-red-600">
                            <UserX className="w-4 h-4 mr-2" /> Deactivate
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem onClick={() => updateStatus(user.uid, 'ACTIVE')} className="text-green-600">
                            <CheckCircle2 className="w-4 h-4 mr-2" /> Activate
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => deleteUser(user.uid)} className="text-red-600">
                          <UserX className="w-4 h-4 mr-2" /> Delete User
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-lg p-8">
          <form onSubmit={handleSaveUser}>
            <DialogHeader>
              <DialogTitle className="text-2xl">{editingUser ? 'Edit User' : 'Create User'}</DialogTitle>
              <DialogDescription>
                {editingUser ? 'Update the details for this team member.' : 'Enter the details to add a new team member.'}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-8">
              <div className="grid gap-3">
                <Label htmlFor="displayName" className="text-base">Name</Label>
                <Input
                  id="displayName"
                  name="displayName"
                  placeholder="e.g. John Doe"
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                  className={`h-12 ${errors.displayName ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="email" className="text-base">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="john@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={`h-12 ${errors.email ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="password" className="text-base">
                  {editingUser ? 'New Password (Optional)' : 'Temporary Password'}
                </Label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className={`flex h-12 w-full rounded-lg border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 pr-10 ${errors.password ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="grid gap-3">
                  <Label htmlFor="role" className="text-base">Role</Label>
                  <Select
                    value={form.role}
                    onValueChange={(val) => setForm({ ...form, role: val })}
                  >
                    <SelectTrigger className="h-12 w-full">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent position="popper" side="bottom">
                      <SelectItem value="ADMIN">ADMIN</SelectItem>
                      <SelectItem value="BIDDER">BIDDER</SelectItem>
                      <SelectItem value="VIEWER">VIEWER</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-3">
                  <Label htmlFor="status" className="text-base">Status</Label>
                  <Select
                    value={form.status}
                    onValueChange={(val) => setForm({ ...form, status: val })}
                  >
                    <SelectTrigger className="h-12 w-full">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent position="popper" side="bottom">
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="INACTIVE">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter className="pt-6">
              <Button type="button" variant="ghost" disabled={isSubmitting} onClick={() => setIsModalOpen(false)} className="h-12 px-6">Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-black text-white hover:bg-black/90 h-12 px-8 min-w-[120px]">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save User'}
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
              This action cannot be undone. This will permanently delete the user's login access and their profile from the database.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting} variant="outline" size="default">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={isSubmitting}
              className="bg-red-600 hover:bg-red-700 min-w-[120px]"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete User'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default UsersPage;
