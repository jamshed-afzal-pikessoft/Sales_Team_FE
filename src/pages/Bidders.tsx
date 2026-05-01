import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Bidder } from '../types';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '../components/ui/table';
import { Button } from '../components/ui/button';
import { Plus, Search, MoreVertical, Edit, Trash2, Mail, User, Briefcase, Calendar, Loader2 } from 'lucide-react';
import { Input } from '../components/ui/input';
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

interface BidderFormState {
  date: string;
  name: string;
  email: string;
  designation: string;
  status: 'Active' | 'Inactive';
}

const defaultForm: BidderFormState = {
  date: new Date().toISOString().split('T')[0],
  name: '',
  email: '',
  designation: '',
  status: 'Active'
};

const BiddersPage: React.FC = () => {
  const { appUser } = useAuth();
  const [bidders, setBidders] = useState<Bidder[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBidder, setEditingBidder] = useState<Bidder | null>(null);
  const [form, setForm] = useState<BidderFormState>(defaultForm);
  const [errors, setErrors] = useState<Partial<Record<keyof BidderFormState, boolean>>>({});
  
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Bidder | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/bidders`);
      if (res.ok) setBidders(await res.json());
    } catch (e) {
      toast.error('Connection error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const validate = () => {
    const newErrors: Partial<Record<keyof BidderFormState, boolean>> = {};
    if (!form.name.trim()) newErrors.name = true;
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) newErrors.email = true;
    if (!form.designation.trim()) newErrors.designation = true;
    if (!form.date) newErrors.date = true;
    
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
      const url = editingBidder 
        ? `${import.meta.env.VITE_API_BASE_URL}/bidders/${editingBidder.id}`
        : `${import.meta.env.VITE_API_BASE_URL}/bidders`;
      
      const res = await fetch(url, {
        method: editingBidder ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });

      if (res.ok) {
        toast.success(editingBidder ? 'Bidder updated' : 'Bidder added');
        setIsModalOpen(false);
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || 'Failed to save');
      }
    } catch (e) {
      toast.error('Network error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (bidder: Bidder) => {
    setEditingBidder(bidder);
    setForm({
      date: bidder.date.split('T')[0],
      name: bidder.name,
      email: bidder.email,
      designation: bidder.designation,
      status: bidder.status
    });
    setErrors({});
    setIsModalOpen(true);
  };

  const handleDeleteClick = (bidder: Bidder) => {
    setDeleteTarget(bidder);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/bidders/${deleteTarget.id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Bidder removed');
        fetchData();
      } else {
        toast.error('Deletion failed');
      }
    } catch (e) {
      toast.error('Connection error');
    } finally {
      setIsDeleteDialogOpen(false);
      setDeleteTarget(null);
      setIsSubmitting(false);
    }
  };

  const filteredBidders = bidders.filter(b => 
    b.name.toLowerCase().includes(search.toLowerCase()) || 
    b.email.toLowerCase().includes(search.toLowerCase())
  );

  const isViewer = appUser?.role === 'VIEWER';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Bidder & Agent Administration</h2>
          <p className="text-slate-500">Manage internal bidders and agents for project assignments.</p>
        </div>
        {!isViewer && (
          <Button 
            disabled={isLoading}
            onClick={() => { 
              setEditingBidder(null); 
              setForm(defaultForm);
              setErrors({});
              setIsModalOpen(true); 
            }} 
            className="bg-black text-white hover:bg-black/90 h-11 px-6"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Bidder
          </Button>
        )}
      </div>

      <div className="flex items-center gap-4 bg-white p-3 rounded-lg border border-slate-200">
        <div className="flex-1 flex items-center gap-2">
          <Search className="w-5 h-5 text-slate-400 ml-2" />
          <Input 
            placeholder="Search by name or email..." 
            className="border-none shadow-none focus-visible:ring-0"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm overflow-x-auto">
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead className="font-bold">Date</TableHead>
              <TableHead className="font-bold">Name</TableHead>
              <TableHead className="font-bold">Email</TableHead>
              <TableHead className="font-bold">Designation</TableHead>
              <TableHead className="font-bold">Status</TableHead>
              <TableHead className="text-right font-bold">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="text-center py-10 text-slate-400">Loading bidders...</TableCell></TableRow>
            ) : filteredBidders.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center py-10 text-slate-400">No bidders found.</TableCell></TableRow>
            ) : (
              filteredBidders.map((bidder) => (
                <TableRow key={bidder.id} className="hover:bg-slate-50 transition-colors">
                  <TableCell className="text-sm">{new Date(bidder.date).toLocaleDateString()}</TableCell>
                  <TableCell className="font-medium">{bidder.name}</TableCell>
                  <TableCell className="text-slate-600 text-sm">{bidder.email}</TableCell>
                  <TableCell>{bidder.designation}</TableCell>
                  <TableCell>
                    <Badge variant={bidder.status === 'Active' ? 'default' : 'secondary'} className={bidder.status === 'Active' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100' : 'bg-slate-100 text-slate-700 hover:bg-slate-100'}>
                      {bidder.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {!isViewer && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0"><MoreVertical className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" side="bottom">
                          <DropdownMenuItem onClick={() => handleEdit(bidder)} className="cursor-pointer">
                            <Edit className="mr-2 h-4 w-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDeleteClick(bidder)} className="cursor-pointer text-red-600 focus:text-red-600">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete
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
        <DialogContent className="sm:max-w-lg p-8">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold">{editingBidder ? 'Edit Bidder' : 'Add New Bidder'}</DialogTitle>
              <DialogDescription>Fill in the details below to {editingBidder ? 'update' : 'register'} a bidder.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="grid gap-3">
                <Label htmlFor="date" className="text-base font-semibold">Date</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                  <Input 
                    id="date" 
                    type="date" 
                    className={`h-12 pl-10 ${errors.date ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                    value={form.date}
                    onChange={e => setForm({...form, date: e.target.value})}
                  />
                </div>
              </div>
              <div className="grid gap-3">
                <Label htmlFor="name" className="text-base font-semibold">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                  <Input 
                    id="name" 
                    placeholder="e.g. John Doe"
                    className={`h-12 pl-10 ${errors.name ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                    value={form.name}
                    onChange={e => setForm({...form, name: e.target.value})}
                  />
                </div>
              </div>
              <div className="grid gap-3">
                <Label htmlFor="email" className="text-base font-semibold">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                  <Input 
                    id="email" 
                    type="email"
                    placeholder="john@example.com"
                    className={`h-12 pl-10 ${errors.email ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                    value={form.email}
                    onChange={e => setForm({...form, email: e.target.value})}
                  />
                </div>
              </div>
              <div className="grid gap-3">
                <Label htmlFor="designation" className="text-base font-semibold">Designation</Label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                  <Input 
                    id="designation" 
                    placeholder="e.g. Senior Bidder"
                    className={`h-12 pl-10 ${errors.designation ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                    value={form.designation}
                    onChange={e => setForm({...form, designation: e.target.value})}
                  />
                </div>
              </div>
              <div className="grid gap-3">
                <Label htmlFor="status" className="text-base font-semibold">Status</Label>
                <Select 
                  value={form.status} 
                  onValueChange={(val: 'Active' | 'Inactive') => setForm({...form, status: val})}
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
            <DialogFooter>
              <Button type="button" variant="outline" disabled={isSubmitting} onClick={() => setIsModalOpen(false)} className="h-12 px-6">Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-black text-white hover:bg-black/90 h-12 px-8 min-w-[140px]">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (editingBidder ? 'Update Bidder' : 'Save Bidder')}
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
              This action cannot be undone. This will permanently remove the bidder from the system and they will no longer be available for new bids.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting} variant="outline" size="default">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete} 
              disabled={isSubmitting}
              className="bg-red-600 hover:bg-red-700 min-w-[130px]"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete Bidder'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default BiddersPage;
