import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Bid, Profile, Bidder } from '../types';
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
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  ArrowRight,
  Filter,
  Loader2
} from 'lucide-react';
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
import { format } from 'date-fns';
import { Checkbox } from '../components/ui/checkbox';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../components/ui/alert-dialog';

const BidsPage: React.FC = () => {
  const { appUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [bids, setBids] = useState<Bid[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [bidders, setBidders] = useState<Bidder[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBid, setEditingBid] = useState<Bid | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Lead Conversion State
  const [convertingBid, setConvertingBid] = useState<Bid | null>(null);
  const [isConvertDialogOpen, setIsConvertDialogOpen] = useState(false);

  // Form state for Select fields (not captured by FormData)
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [selectedBidderName, setSelectedBidderName] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('New');

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [bidsRes, profilesRes, biddersRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_BASE_URL}/bids`),
        fetch(`${import.meta.env.VITE_API_BASE_URL}/profiles`),
        fetch(`${import.meta.env.VITE_API_BASE_URL}/bidders`)
      ]);
      if (bidsRes.ok) {
        const bidsData = await bidsRes.json();
        setBids(bidsData);
      }
      if (profilesRes.ok) {
        const profilesData = await profilesRes.json();
        setProfiles(profilesData);
      }
      if (biddersRes.ok) {
        const biddersData = await biddersRes.json();
        // Only show active bidders in the selection
        setBidders(biddersData.filter((b: Bidder) => b.status === 'Active'));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [appUser, (location as any).key]);

  const validate = (data: any) => {
    const newErrors: Record<string, boolean> = {};
    if (!data.date) newErrors.date = true;
    if (!data.profileId) newErrors.profileId = true;
    if (!data.bidderName) newErrors.bidderName = true;
    if (!data.jobTitle || !data.jobTitle.trim()) newErrors.jobTitle = true;
    if (data.budget === undefined || data.budget === null || isNaN(data.budget)) newErrors.budget = true;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const bidData = {
      date: formData.get('date') as string,
      bidderId: appUser?.uid || null,
      bidderName: selectedBidderName || null,
      profileId: selectedProfileId || null,
      jobTitle: formData.get('jobTitle') as string,
      budget: Number(formData.get('budget')),
      invitationReceived: formData.get('bidInvite') === 'Invite',
      bidSubmitted: formData.get('bidInvite') === 'Bid',
      connectsUsed: Number(formData.get('connectsUsed')),
      connectCost: Number(formData.get('connectCost')),
      isFixedPrice: formData.get('pricingType') === 'Fixed Price',
      status: selectedStatus || 'New',
      createdAt: editingBid?.createdAt || new Date().toISOString()
    };

    if (!validate(bidData)) {
      toast.error('Please complete all mandatory fields');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingBid) {
        await fetch(`${import.meta.env.VITE_API_BASE_URL}/bids/${editingBid.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bidData)
        });
        toast.success('Bid updated');
      } else {
        await fetch(`${import.meta.env.VITE_API_BASE_URL}/bids`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bidData)
        });
        toast.success('Bid created');
      }
      setIsModalOpen(false);
      setEditingBid(null);
      fetchData(); // refresh
    } catch (err) {
      toast.error('Error saving bid');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (bid: Bid, newStatus: string) => {
    if (newStatus === 'Lead') {
      setConvertingBid(bid);
      setIsConvertDialogOpen(true);
      return;
    }
    await fetch(`${import.meta.env.VITE_API_BASE_URL}/bids/${bid.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });
    fetchData();
    toast.success('Status updated');
  };

  const confirmLeadConversion = async () => {
    if (!convertingBid) return;

    setIsConvertDialogOpen(false);

    // Navigate to Leads page with pre-filled data
    // Bid status will only update to 'Lead' after the form is saved
    navigate('/leads', {
      state: {
        prefillLead: {
          profileId: convertingBid.profileId,
          bidId: convertingBid.id,
          previousStatus: convertingBid.status,
          projectTitle: convertingBid.jobTitle,
          date: new Date().toISOString().split('T')[0],
          type: 'New Business',
          status: 'New',
          bidInvite: convertingBid.invitationReceived ? 'Invite' : 'Bid',
          leadOwner: convertingBid.bidderName || '',
        }
      }
    });
    setConvertingBid(null);
  };

  const filteredBids = bids.filter(b => {
    if (!search) return true;
    return b.jobTitle?.toLowerCase().includes(search.toLowerCase());
  });

  const isViewer = appUser?.role === 'VIEWER';

  const handleEdit = (bid: Bid) => {
    setEditingBid(bid);
    setSelectedProfileId(bid.profileId || '');
    setSelectedBidderName(bid.bidderName || '');
    setSelectedStatus(bid.status);
    setErrors({});
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    setDeleteId(id);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setIsSubmitting(true);
    try {
      await fetch(`${import.meta.env.VITE_API_BASE_URL}/bids/${deleteId}`, { method: 'DELETE' });
      fetchData();
      toast.success('Bid deleted');
    } catch (err) {
      toast.error('Failed to delete bid');
    } finally {
      setIsDeleteDialogOpen(false);
      setDeleteId(null);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Bid Management</h2>
          <p className="text-slate-500">Track your bidding performance and outcomes.</p>
        </div>
        {!isViewer && (
          <Button
            disabled={isLoading}
            onClick={() => {
              setEditingBid(null);
              setSelectedProfileId('');
              setSelectedBidderName('');
              setSelectedStatus('New');
              setIsModalOpen(true);
            }}
            className="bg-black text-white hover:bg-black/90 h-11 px-6"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Bid
          </Button>
        )}
      </div>

      <div className="flex items-center gap-4 bg-white p-3 rounded-lg border border-slate-200">
        <div className="flex-1 flex items-center gap-2">
          <Search className="w-5 h-5 text-slate-400 ml-2" />
          <Input
            placeholder="Search by job title..."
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
              <TableHead>Date</TableHead>
              <TableHead>Bidder</TableHead>
              <TableHead>Job Title</TableHead>
              <TableHead>Profile</TableHead>
              <TableHead>Budget</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Connects</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center text-slate-500">
                  <div className="flex items-center justify-center gap-2">
                    <span className="w-5 h-5 rounded-full border-2 border-slate-300 border-t-slate-900 animate-spin"></span>
                    Loading bids...
                  </div>
                </TableCell>
              </TableRow>
            ) : filteredBids.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="h-32 text-center text-slate-500">No bids tracked yet.</TableCell></TableRow>
            ) : (
              filteredBids.map((bid) => (
                <TableRow key={bid.id}>
                  <TableCell className="whitespace-nowrap">{format(new Date(bid.date), 'MMM dd, yyyy')}</TableCell>
                  <TableCell>{bid.bidderName || 'N/A'}</TableCell>
                  <TableCell className="font-medium max-w-[200px] truncate">{bid.jobTitle}</TableCell>
                  <TableCell>{profiles.find(p => p.id === bid.profileId)?.name || 'Unknown'}</TableCell>
                  <TableCell>${bid.budget}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{bid.isFixedPrice ? 'Fixed' : 'Hourly'}</Badge>
                  </TableCell>
                  <TableCell>{bid.connectsUsed}</TableCell>
                  <TableCell>
                    <Select
                      value={bid.status}
                      onValueChange={(val) => handleStatusChange(bid, val)}
                      disabled={isViewer}
                    >
                      <SelectTrigger className="w-[110px] h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent position="popper" side="bottom">
                        <SelectItem value="New">New</SelectItem>
                        <SelectItem value="Viewed">Viewed</SelectItem>
                        <SelectItem value="Lead">Lead</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-right">
                    {!isViewer && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon"><MoreVertical className="w-4 h-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" side="bottom">
                          <DropdownMenuItem onClick={() => handleEdit(bid)}><Edit className="w-4 h-4 mr-2" /> Edit</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(bid.id)} className="text-red-600"><Trash2 className="w-4 h-4 mr-2" /> Delete</DropdownMenuItem>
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
        <DialogContent className="sm:max-w-3xl p-8">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>{editingBid ? 'Edit Bid' : 'Log New Bid'}</DialogTitle>
              <DialogDescription>Enter the details of your bidding activity.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="grid gap-3">
                  <Label htmlFor="date" className="text-base">Date</Label>
                  <Input
                    id="date"
                    name="date"
                    type="date"
                    defaultValue={editingBid?.date ? editingBid.date.split('T')[0] : new Date().toISOString().split('T')[0]}
                    className={`h-11 ${errors.date ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                  />
                </div>
                <div className="grid gap-3">
                  <Label htmlFor="profileId" className="text-base">Profile</Label>
                  <select
                    id="profileId"
                    value={selectedProfileId}
                    onChange={(e) => setSelectedProfileId(e.target.value)}
                    className={`h-11 w-full rounded-lg border bg-transparent px-3 text-sm outline-none focus:border-ring ${errors.profileId ? 'border-red-500' : 'border-input'}`}
                  >
                    <option value="">-- Select Profile --</option>
                    {profiles.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-3">
                  <Label htmlFor="status" className="text-base">Initial Status</Label>
                  <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                    <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
                    <SelectContent position="popper" side="bottom">
                      <SelectItem value="New">New</SelectItem>
                      <SelectItem value="Viewed">Viewed</SelectItem>
                      <SelectItem value="Lead">Lead</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-3">
                  <Label htmlFor="bidderName" className="text-base">Bidder Name</Label>
                  <select
                    id="bidderName"
                    value={selectedBidderName}
                    onChange={(e) => setSelectedBidderName(e.target.value)}
                    className={`h-11 w-full rounded-lg border bg-transparent px-3 text-sm outline-none focus:border-ring ${errors.bidderName ? 'border-red-500' : 'border-input'}`}
                  >
                    <option value="">-- Select Bidder --</option>
                    {bidders.map(b => (
                      <option key={b.id} value={b.name}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3">
                <Label htmlFor="jobTitle" className="text-base">Job Title</Label>
                <Input
                  id="jobTitle"
                  name="jobTitle"
                  defaultValue={editingBid?.jobTitle}
                  placeholder="Full Stack Web Developer needed..."
                  className={`h-11 ${errors.jobTitle ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                />
              </div>

              <div className="grid grid-cols-3 gap-6">
                <div className="grid gap-3">
                  <Label htmlFor="budget" className="text-base">Project Budget ($)</Label>
                  <Input
                    id="budget"
                    name="budget"
                    type="number"
                    defaultValue={editingBid?.budget}
                    className={`h-11 ${errors.budget ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                  />
                </div>
                <div className="grid gap-3">
                  <Label htmlFor="connectsUsed" className="text-base">Connects Used</Label>
                  <Input id="connectsUsed" name="connectsUsed" type="number" defaultValue={editingBid?.connectsUsed || 0} className="h-11" />
                </div>
                <div className="grid gap-3">
                  <Label htmlFor="connectCost" className="text-base">Connect Cost ($)</Label>
                  <Input id="connectCost" name="connectCost" type="number" step="0.01" defaultValue={editingBid?.connectCost || 0} className="h-11" />
                </div>
              </div>

              <div className="flex items-end gap-8 py-2 border-t border-slate-100 pt-4">
                <div className="grid gap-3 min-w-[200px]">
                  <Label htmlFor="bidInvite" className="text-base font-semibold">Bid / Invite</Label>
                  <Select name="bidInvite" defaultValue={editingBid ? (editingBid.invitationReceived ? 'Invite' : 'Bid') : 'Bid'}>
                    <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
                    <SelectContent position="popper" side="bottom">
                      <SelectItem value="Bid">Bid</SelectItem>
                      <SelectItem value="Invite">Invite</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-3 min-w-[200px]">
                  <Label htmlFor="pricingType" className="text-base font-semibold">Pricing Type</Label>
                  <Select name="pricingType" defaultValue={editingBid ? (editingBid.isFixedPrice ? 'Fixed Price' : 'Hourly') : 'Fixed Price'}>
                    <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
                    <SelectContent position="popper" side="bottom">
                      <SelectItem value="Fixed Price">Fixed Price</SelectItem>
                      <SelectItem value="Hourly">Hourly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter className="pt-6">
              <Button type="button" variant="ghost" disabled={isSubmitting} onClick={() => setIsModalOpen(false)} className="h-11 px-6">Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-black text-white hover:bg-black/90 h-11 px-8 min-w-[140px]">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (editingBid ? 'Save Changes' : 'Create Bid')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isConvertDialogOpen} onOpenChange={(open) => {
        if (!open) { setConvertingBid(null); fetchData(); }
        setIsConvertDialogOpen(open);
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Convert into Lead?</AlertDialogTitle>
            <AlertDialogDescription>
              This will create a new lead record and allow you to track the conversation details.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline" size="default" disabled={isSubmitting} onClick={() => fetchData()}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmLeadConversion}
              disabled={isSubmitting}
              className="bg-green-600 hover:bg-green-700 min-w-[150px]"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm & Create Lead'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the bid record.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting} variant="outline" size="default">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={isSubmitting}
              className="bg-red-600 hover:bg-red-700 min-w-[120px]"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete Bid'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default BidsPage;
