import React, { useEffect, useRef, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { Lead, Profile, LeadComment } from '../types';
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
  History,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  MessageSquare,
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
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../components/ui/alert-dialog';
import { Textarea } from '../components/ui/textarea';

const LeadsPage: React.FC = () => {
  const { appUser } = useAuth();
  const location = useLocation();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Pre-fill state for bid conversion
  const [prefillData, setPrefillData] = useState<Partial<Lead> | null>(null);
  const prefillHandled = useRef(false);
  // Controlled state for profile and leadOwner
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [selectedLeadOwner, setSelectedLeadOwner] = useState<string>('');

  // Comment state
  const [isCommentModalOpen, setIsCommentModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [commentingLead, setCommentingLead] = useState<Lead | null>(null);
  const [editingComment, setEditingComment] = useState<LeadComment | null>(null);
  const [commentToDeleteId, setCommentToDeleteId] = useState<string | null>(null);
  const [isDeleteCommentDialogOpen, setIsDeleteCommentDialogOpen] = useState(false);
  const [leadComments, setLeadComments] = useState<LeadComment[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [leadsRes, profilesRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_BASE_URL}/leads`),
        fetch(`${import.meta.env.VITE_API_BASE_URL}/profiles`)
      ]);
      if (leadsRes.ok) {
        const leadsData = await leadsRes.json();
        const filtered = appUser?.role === 'ADMIN'
          ? leadsData
          : leadsData.filter((l: Lead) => l.ownerId === appUser?.uid || !l.ownerId); // Show own or unowned (for now)
        setLeads(filtered);
      }
      if (profilesRes.ok) {
        setProfiles(await profilesRes.json());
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

  // Auto-open form when redirected from Bid conversion
  useEffect(() => {
    if (prefillHandled.current) return;
    const state = location.state as any;
    const prefill = state?.prefillLead;
    if (prefill) {
      prefillHandled.current = true;
      setPrefillData(prefill);
      setSelectedProfileId(prefill.profileId || '');
      setSelectedLeadOwner(prefill.leadOwner || '');
      setEditingLead(null);
      setIsModalOpen(true);
      window.history.replaceState({}, '');
    }
  }, [location.state]);

  const validate = (data: any) => {
    const newErrors: Record<string, boolean> = {};
    if (!data.date) newErrors.date = true;
    if (!selectedProfileId) newErrors.profileId = true;
    if (!selectedLeadOwner || !selectedLeadOwner.trim()) newErrors.leadOwner = true;
    if (!data.clientName || !data.clientName.trim()) newErrors.clientName = true;
    if (!data.location || !data.location.trim()) newErrors.location = true;
    if (!data.projectTitle || !data.projectTitle.trim()) newErrors.projectTitle = true;
    if (!data.description || !data.description.trim()) newErrors.description = true;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    const leadData: Partial<Lead> = {
      ...data,
      date: data.date as string,
      ownerId: editingLead?.ownerId || appUser?.uid || null,
      profileId: selectedProfileId || editingLead?.profileId || null,
      bidId: editingLead?.bidId || prefillData?.bidId || null,
      previousStatus: editingLead?.previousStatus || prefillData?.previousStatus || null,
      leadOwner: selectedLeadOwner || (data.leadOwner as string) || '',
      status: data.status as string,
      createdAt: editingLead?.createdAt || new Date().toISOString()
    };

    if (!validate(leadData)) {
      toast.error('Please complete all mandatory fields');
      return;
    }

    setIsSubmitting(true);
    try {
      let res;
      if (editingLead) {
        res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/leads/${editingLead.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(leadData)
        });
      } else {
        res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/leads`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(leadData)
        });
      }

      if (res.ok) {
        toast.success(editingLead ? 'Lead updated' : 'Lead created successfully');
        // If this was converted from a bid, update the bid status to Lead now
        if (!editingLead && prefillData?.bidId) {
          try {
            await fetch(`${import.meta.env.VITE_API_BASE_URL}/bids/${prefillData.bidId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 'Lead' })
            });
          } catch (_) {
            // Non-critical; lead is already saved
          }
        }
        setIsModalOpen(false);
        setEditingLead(null);
        setPrefillData(null);
        fetchData();
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(`Error: ${errData.error || 'Failed to save'}`);
      }
    } catch (e) {
      toast.error('Connection error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fetchComments = async (leadId: string) => {
    setIsHistoryLoading(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/leads/${leadId}/comments`);
      if (res.ok) setLeadComments(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setIsHistoryLoading(false);
    }
  };

  const handleSaveComment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!commentingLead) return;

    const formData = new FormData(e.currentTarget);
    const data = {
      date: formData.get('date') as string,
      personName: formData.get('personName') as string,
      content: formData.get('content') as string
    };

    setIsSubmitting(true);
    try {
      let res;
      if (editingComment) {
        res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/leads/${commentingLead.id}/comments/${editingComment.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
      } else {
        res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/leads/${commentingLead.id}/comments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
      }

      if (res.ok) {
        toast.success(editingComment ? 'Comment updated' : 'Comment added');
        setIsCommentModalOpen(false);
        setEditingComment(null);
        if (isHistoryModalOpen) fetchComments(commentingLead.id); // Refresh history if open
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(`Error: ${errData.error || 'Failed to save comment'}`);
      }
    } catch (e) {
      toast.error('Connection error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async () => {
    if (!commentingLead || !commentToDeleteId) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/leads/${commentingLead.id}/comments/${commentToDeleteId}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        toast.success('Comment deleted');
        fetchComments(commentingLead.id);
      } else {
        toast.error('Failed to delete comment');
      }
    } catch (e) {
      toast.error('Connection error');
    } finally {
      setIsSubmitting(false);
      setIsDeleteCommentDialogOpen(false);
      setCommentToDeleteId(null);
    }
  };

  const filteredLeads = leads.filter(l => {
    const searchLower = search.toLowerCase();
    const clientMatch = l.clientName?.toLowerCase().includes(searchLower);
    const projectMatch = l.projectTitle?.toLowerCase().includes(searchLower);
    return clientMatch || projectMatch;
  });

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsSubmitting(true);
    try {
      // Revert bid status if this lead was converted from a bid
      if (deleteTarget.bidId) {
        await fetch(`${import.meta.env.VITE_API_BASE_URL}/bids/${deleteTarget.bidId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: deleteTarget.previousStatus || 'Viewed' })
        });
      }

      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/leads/${deleteTarget.id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Lead deleted and bid status reverted');
        fetchData();
      } else {
        toast.error('Failed to delete lead');
      }
    } catch (e) {
      toast.error('Connection error during deletion');
    } finally {
      setIsDeleteDialogOpen(false);
      setDeleteTarget(null);
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Closed Won': return 'bg-green-100 text-green-700';
      case 'Closed Lost': return 'bg-red-100 text-red-700';
      case 'Open Deal': return 'bg-indigo-100 text-indigo-700';
      case 'Meeting set':
      case 'Meeting Done': return 'bg-purple-100 text-purple-700';
      case 'Under conversation': return 'bg-amber-100 text-amber-700';
      case 'Not Responding': return 'bg-slate-100 text-slate-700';
      default: return 'bg-blue-100 text-blue-700';
    }
  };

  const isViewer = appUser?.role === 'VIEWER';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Leads</h2>
          <p className="text-slate-500">Track responses and active client negotiations.</p>
        </div>
        {!isViewer && (
          <Button
            disabled={isLoading}
            onClick={() => {
              setEditingLead(null);
              setPrefillData(null);
              setSelectedProfileId('');
              setSelectedLeadOwner('');
              setErrors({});
              setIsModalOpen(true);
            }}
            className="bg-black text-white hover:bg-black/90 h-11 px-6"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Lead
          </Button>
        )}
      </div>

      <div className="flex items-center gap-4 bg-white p-3 rounded-lg border border-slate-200">
        <Search className="w-5 h-5 text-slate-400 ml-2" />
        <Input
          placeholder="Search client or project..."
          className="border-none shadow-none focus-visible:ring-0"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Project Title</TableHead>
              <TableHead>Profile</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Bid / Invite</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Requirement</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={10} className="h-32 text-center text-slate-500">
                  <div className="flex items-center justify-center gap-2">
                    <span className="w-5 h-5 rounded-full border-2 border-slate-300 border-t-slate-900 animate-spin"></span>
                    Loading leads...
                  </div>
                </TableCell>
              </TableRow>
            ) : filteredLeads.length === 0 ? (
              <TableRow><TableCell colSpan={10} className="h-32 text-center text-slate-500">No leads found.</TableCell></TableRow>
            ) : (
              filteredLeads.map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell className="whitespace-nowrap">{format(new Date(lead.date), 'MMM dd, yyyy')}</TableCell>
                  <TableCell className="font-medium">
                    <Link to={`/leads/${lead.id}`} className="text-blue-600 hover:underline">
                      {lead.clientName}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-slate-600">
                      <MapPin className="w-3 h-3" /> {lead.location || 'N/A'}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[150px] truncate">{lead.projectTitle}</TableCell>
                  <TableCell>{profiles.find(p => p.id === lead.profileId)?.name || 'Unknown'}</TableCell>
                  <TableCell>{lead.leadOwner || 'N/A'}</TableCell>
                  <TableCell>{lead.type}</TableCell>
                  <TableCell>{lead.bidInvite}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={getStatusBadge(lead.status)}>
                      {lead.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate">{lead.description || 'N/A'}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon"><MoreVertical className="w-4 h-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" side="bottom">
                        {!isViewer && (
                          <>
                            <DropdownMenuItem onClick={() => {
                              setEditingLead(lead);
                              setSelectedProfileId(lead.profileId || '');
                              setSelectedLeadOwner(lead.leadOwner || '');
                              setErrors({});
                              setIsModalOpen(true);
                            }}><Edit className="w-4 h-4 mr-2" /> Edit Details</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setCommentingLead(lead); setIsCommentModalOpen(true); }}><MessageSquare className="w-4 h-4 mr-2" /> Add Comment</DropdownMenuItem>
                          </>
                        )}

                        {!isViewer && (
                          <DropdownMenuItem onClick={() => { setDeleteTarget(lead); setIsDeleteDialogOpen(true); }} className="text-red-600">
                            <Trash2 className="w-4 h-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isModalOpen} onOpenChange={(open) => { if (!open) setPrefillData(null); setIsModalOpen(open); }}>
        <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto p-8">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>{editingLead ? 'Edit Lead' : prefillData ? '🔁 New Lead from Bid' : 'Create New Lead'}</DialogTitle>
              <DialogDescription>Fill in all details for this business opportunity.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-8 py-6">
              {/* Required Fields Section */}
              <div className="space-y-6">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <h3 className="font-semibold text-slate-900">Required Information</h3>
                  <Badge variant="outline" className="text-[10px] uppercase tracking-wider">Required</Badge>
                </div>

                <div className="grid grid-cols-3 gap-6">
                  <div className="grid gap-3">
                    <Label htmlFor="date" className="text-base">Date</Label>
                    <Input id="date" name="date" type="date" defaultValue={
                      editingLead?.date ? editingLead.date.split('T')[0] :
                        prefillData?.date ? prefillData.date.split('T')[0] :
                          new Date().toISOString().split('T')[0]
                    } className={`h-11 ${errors.date ? 'border-red-500 focus-visible:ring-red-500' : ''}`} />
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
                    <Label htmlFor="leadOwner" className="text-base">Lead Owner</Label>
                    <Input
                      id="leadOwner"
                      name="leadOwner"
                      placeholder="e.g. John Smith"
                      className={`h-11 ${errors.leadOwner ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                      value={selectedLeadOwner}
                      onChange={(e) => setSelectedLeadOwner(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-6">
                  <div className="grid gap-3">
                    <Label htmlFor="type" className="text-base">Lead Type</Label>
                    <Select name="type" defaultValue={editingLead?.type || "New Business"} required>
                      <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
                      <SelectContent position="popper" side="bottom">
                        <SelectItem value="New Business">New Business</SelectItem>
                        <SelectItem value="Existing Client">Existing Client</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-3">
                    <Label htmlFor="bidInvite" className="text-base">Bid / Invite</Label>
                    <Select name="bidInvite" defaultValue={editingLead?.bidInvite || prefillData?.bidInvite || 'Bid'} required>
                      <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
                      <SelectContent position="popper" side="bottom">
                        <SelectItem value="Bid">Bid</SelectItem>
                        <SelectItem value="Invite">Invite</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-3">
                    <Label htmlFor="clientName" className="text-base">Client Name</Label>
                    <Input
                      id="clientName"
                      name="clientName"
                      defaultValue={editingLead?.clientName}
                      placeholder="Full name of client"
                      className={`h-11 ${errors.clientName ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-6">
                  <div className="grid gap-3">
                    <Label htmlFor="location" className="text-base">Location</Label>
                    <Input
                      id="location"
                      name="location"
                      defaultValue={editingLead?.location}
                      placeholder="Country / City"
                      className={`h-11 ${errors.location ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                    />
                  </div>
                  <div className="grid gap-3">
                    <Label htmlFor="projectTitle" className="text-base">Project Title</Label>
                    <Input
                      id="projectTitle"
                      name="projectTitle"
                      defaultValue={editingLead?.projectTitle || prefillData?.projectTitle}
                      placeholder="Name of project"
                      className={`h-11 ${errors.projectTitle ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                    />
                  </div>
                  <div className="grid gap-3">
                    <Label htmlFor="status" className="text-base">Lead Status</Label>
                    <Select name="status" defaultValue={editingLead?.status || "New"} required>
                      <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
                      <SelectContent position="popper" side="bottom">
                        <SelectItem value="New">New</SelectItem>
                        <SelectItem value="Under conversation">Under conversation</SelectItem>
                        <SelectItem value="Not Responding">Not Responding</SelectItem>
                        <SelectItem value="Meeting set">Meeting set</SelectItem>
                        <SelectItem value="Meeting Done">Meeting Done</SelectItem>
                        <SelectItem value="Open Deal">Open Deal</SelectItem>
                        <SelectItem value="Closed Won">Closed Won</SelectItem>
                        <SelectItem value="Closed Lost">Closed Lost</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid gap-3">
                  <Label htmlFor="description" className="text-base font-semibold">Requirement / Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    defaultValue={editingLead?.description}
                    placeholder="Enter project details or paste job link..."
                    rows={3}
                    className={`min-h-[100px] text-base ${errors.description ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                  />
                </div>
              </div>

              {/* Optional Fields Section */}
              <div className="space-y-6 pt-4">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <h3 className="font-semibold text-slate-900">Optional Details</h3>
                  <Badge variant="secondary" className="text-[10px] uppercase tracking-wider bg-slate-100">Secondary</Badge>
                </div>

                <div className="grid grid-cols-3 gap-6">
                  <div className="grid gap-3">
                    <Label htmlFor="meetingPerson" className="text-base text-slate-600">Meeting Person</Label>
                    <Input id="meetingPerson" name="meetingPerson" defaultValue={editingLead?.meetingPerson} placeholder="Internal resource" className="h-11" />
                  </div>
                  <div className="grid gap-3">
                    <Label htmlFor="companyName" className="text-base text-slate-600">Company Name</Label>
                    <Input id="companyName" name="companyName" defaultValue={editingLead?.companyName} className="h-11" />
                  </div>
                  <div className="grid gap-3">
                    <Label htmlFor="website" className="text-base text-slate-600">Website</Label>
                    <Input id="website" name="website" defaultValue={editingLead?.website} placeholder="https://..." className="h-11" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-6">
                  <div className="grid gap-3">
                    <Label htmlFor="companyLinkedIn" className="text-base text-slate-600">Company LinkedIn</Label>
                    <Input id="companyLinkedIn" name="companyLinkedIn" defaultValue={editingLead?.companyLinkedIn} placeholder="LinkedIn URL" className="h-11" />
                  </div>
                  <div className="grid gap-3">
                    <Label htmlFor="personalLinkedIn" className="text-base text-slate-600">Personal LinkedIn</Label>
                    <Input id="personalLinkedIn" name="personalLinkedIn" defaultValue={editingLead?.personalLinkedIn} placeholder="LinkedIn URL" className="h-11" />
                  </div>
                  <div className="grid gap-3">
                    <Label htmlFor="phone" className="text-base text-slate-600">Phone Number</Label>
                    <Input id="phone" name="phone" defaultValue={editingLead?.phone} className="h-11" />
                  </div>
                </div>

                <div className="grid gap-3">
                  <Label htmlFor="notes" className="text-base text-slate-600">Internal Notes</Label>
                  <Textarea id="notes" name="notes" defaultValue={editingLead?.notes} rows={2} className="min-h-[80px] text-base" />
                </div>
              </div>
            </div>
            <DialogFooter className="pt-6">
              <Button type="button" variant="ghost" disabled={isSubmitting} onClick={() => setIsModalOpen(false)} className="h-12 px-6">Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-black text-white hover:bg-black/90 h-12 px-8 min-w-[120px]">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Lead'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isCommentModalOpen} onOpenChange={(open) => {
        setIsCommentModalOpen(open);
        if (!open) setEditingComment(null);
      }}>
        <DialogContent className="sm:max-w-xl p-8">
          <form onSubmit={handleSaveComment}>
            <DialogHeader>
              <DialogTitle>{editingComment ? 'Edit Comment' : 'Add Comment'}</DialogTitle>
              <DialogDescription>
                {editingComment ? 'Update the details of this client interaction.' : `Record a client conversation for ${commentingLead?.clientName}`}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-3">
                  <Label htmlFor="date" className="text-base">Date</Label>
                  <Input id="date" name="date" type="date" defaultValue={editingComment ? editingComment.date.split('T')[0] : new Date().toISOString().split('T')[0]} required className="h-11" />
                </div>
                <div className="grid gap-3">
                  <Label htmlFor="personName" className="text-base">Communicator</Label>
                  <Input id="personName" name="personName" defaultValue={editingComment ? editingComment.personName : (appUser?.displayName || '')} placeholder="Who spoke to client?" required className="h-11" />
                </div>
              </div>
              <div className="grid gap-3">
                <Label htmlFor="content" className="text-base">Conversation Details</Label>
                <Textarea id="content" name="content" defaultValue={editingComment ? editingComment.content : ''} placeholder="Summarize the client interaction..." required rows={4} className="min-h-[120px] text-base" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" disabled={isSubmitting} onClick={() => setIsCommentModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-black text-white hover:bg-black/90 px-6 min-w-[140px]">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : editingComment ? 'Update Comment' : 'Save Comment'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* History Modal */}
      <Dialog open={isHistoryModalOpen} onOpenChange={setIsHistoryModalOpen}>
        <DialogContent className="sm:max-w-2xl p-8 max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Comment History</DialogTitle>
            <DialogDescription>Past communication for {commentingLead?.clientName}</DialogDescription>
          </DialogHeader>
          <div className="mt-6 flex-1 overflow-y-auto pr-2 space-y-4">
            {isHistoryLoading ? (
              <div className="py-12 text-center text-slate-500">Loading history...</div>
            ) : leadComments.length === 0 ? (
              <div className="py-12 text-center text-slate-500 border border-dashed rounded-lg bg-slate-50">No history found for this lead.</div>
            ) : (
              leadComments.map((comment) => (
                <div key={comment.id} className="p-4 border border-slate-200 rounded-lg bg-slate-50 space-y-2 group relative">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-900">{comment.personName}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">{format(new Date(comment.date), 'MMM dd, yyyy')}</span>
                      
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreVertical className="w-3.5 h-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => {
                            setEditingComment(comment);
                            setIsCommentModalOpen(true);
                          }}>
                            <Edit className="w-4 h-4 mr-2" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="text-red-600 focus:text-red-600"
                            onClick={() => {
                              setCommentToDeleteId(comment.id);
                              setIsDeleteCommentDialogOpen(true);
                            }}
                          >
                            <Trash2 className="w-4 h-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                  <p className="text-slate-700 whitespace-pre-wrap break-words text-sm leading-relaxed pr-8">{comment.content}</p>
                </div>
              ))
            )}
          </div>
          <DialogFooter className="mt-6">
            <Button variant="outline" onClick={() => setIsHistoryModalOpen(false)} className="w-full">Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Comment Confirmation */}
      <AlertDialog open={isDeleteCommentDialogOpen} onOpenChange={setIsDeleteCommentDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete this comment from the interaction history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline" size="default" onClick={() => setCommentToDeleteId(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteComment}
              className="bg-red-600 text-white hover:bg-red-700"
              disabled={isSubmitting}
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the lead record and revert the associated bid status to 'Viewed'.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting} variant="outline" size="default">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={isSubmitting}
              className="bg-red-600 hover:bg-red-700 min-w-[120px]"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete Lead'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default LeadsPage;
