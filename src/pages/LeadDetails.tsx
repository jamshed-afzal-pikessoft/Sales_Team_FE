import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Lead, LeadComment, Profile } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft,
  Calendar,
  User,
  MapPin,
  Briefcase,
  Target,
  Phone,
  Globe,
  Linkedin,
  FileText,
  MessageSquare,
  History,
  Loader2,
  ExternalLink,
  Plus,
  Clock,
  Layout,
  Edit,
  Trash2,
  MoreVertical
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Textarea } from '../components/ui/textarea';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../components/ui/alert-dialog";
import { toast } from 'sonner';
import { format } from 'date-fns';

const LeadDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { appUser } = useAuth();
  const [lead, setLead] = useState<Lead | null>(null);
  const [comments, setComments] = useState<LeadComment[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingComment, setEditingComment] = useState<LeadComment | null>(null);
  const [isDeletingComment, setIsDeletingComment] = useState(false);
  const [isDeleteCommentDialogOpen, setIsDeleteCommentDialogOpen] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState<string | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [leadRes, commentsRes, profilesRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_BASE_URL}/leads/${id}`),
        fetch(`${import.meta.env.VITE_API_BASE_URL}/leads/${id}/comments`),
        fetch(`${import.meta.env.VITE_API_BASE_URL}/profiles`)
      ]);

      if (leadRes.ok) {
        setLead(await leadRes.json());
      } else {
        toast.error('Failed to load lead details');
        navigate('/leads');
      }

      if (commentsRes.ok) {
        setComments(await commentsRes.json());
      }

      if (profilesRes.ok) {
        setProfiles(await profilesRes.json());
      }
    } catch (error) {
      console.error(error);
      toast.error('Connection error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleSaveComment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!lead) return;

    const formData = new FormData(e.currentTarget);
    const data = {
      date: formData.get('date') as string,
      personName: formData.get('personName') as string,
      content: formData.get('content') as string
    };

    setIsSubmittingComment(true);
    try {
      let res;
      if (editingComment) {
        res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/leads/${lead.id}/comments/${editingComment.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
      } else {
        res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/leads/${lead.id}/comments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
      }

      if (res.ok) {
        toast.success(editingComment ? 'Comment updated' : 'Comment added');
        setIsModalOpen(false);
        setEditingComment(null);
        await fetchData();
      } else {
        toast.error(editingComment ? 'Failed to update comment' : 'Failed to add comment');
      }
    } catch (error) {
      toast.error('Connection error');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleDeleteComment = async () => {
    if (!lead || !commentToDelete) return;

    setIsDeletingComment(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/leads/${lead.id}/comments/${commentToDelete}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        toast.success('Comment deleted');
        await fetchData();
      } else {
        toast.error('Failed to delete comment');
      }
    } catch (error) {
      toast.error('Connection error');
    } finally {
      setIsDeletingComment(false);
      setIsDeleteCommentDialogOpen(false);
      setCommentToDelete(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Closed Won': return 'secondary';
      case 'Closed Lost': return 'destructive';
      case 'Open Deal': return 'secondary';
      case 'Meeting set':
      case 'Meeting Done': return 'outline';
      case 'Not Responding': return 'ghost';
      default: return 'outline';
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!lead) return null;

  const profileName = profiles.find(p => p.id === lead.profileId)?.name || 'N/A';

  return (
    <div className="container mx-auto py-10 space-y-8 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/leads')} className="rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{lead.clientName}</h1>
            <p className="text-muted-foreground text-sm flex items-center gap-2 mt-1">
              <Calendar className="w-4 h-4" /> Added on {format(new Date(lead.createdAt), 'PPP')}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* Card 1: Lead Information */}
        <Card className="shadow-sm">
          <CardHeader className="border-b bg-muted/30">
            <div className="flex items-center gap-2">
              <Layout className="w-5 h-5 text-primary" />
              <CardTitle>Lead Information</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <InfoItem label="Project Title" value={lead.projectTitle} />
              <InfoItem label="Client Name" value={lead.clientName} />
              <InfoItem label="Status" value={lead.status} />
              <InfoItem label="Lead Profile" value={profileName} />
              <InfoItem label="Lead Owner" value={lead.leadOwner} />
              <InfoItem label="Location" value={lead.location} />
              <InfoItem label="Date" value={lead.createdAt ? format(new Date(lead.createdAt), 'MMM dd, yyyy') : 'N/A'} />
              <InfoItem label="Type" value={lead.type} />
              <InfoItem label="Bid / Invite" value={lead.bidInvite} />
              <InfoItem label="Contact Phone" value={lead.phone} />
              <InfoItem label="Company" value={lead.companyName} />
              <div className="space-y-1.5 font-sans">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Website</span>
                <div className="flex items-center gap-2">
                  {lead.website ? (
                    <a href={lead.website} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline flex items-center gap-1.5">
                      <Globe className="w-4 h-4" /> {lead.website.replace(/^https?:\/\//, '')} <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-sm font-medium text-muted-foreground italic flex items-center gap-1.5">
                      <Globe className="w-4 h-4 opacity-50" /> N/A
                    </span>
                  )}
                </div>
              </div>
              <InfoItem label="Meeting Person" value={lead.meetingPerson} />

              <div className="space-y-1.5 font-sans">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Company LinkedIn</span>
                <div className="flex items-center gap-2">
                  {lead.companyLinkedIn ? (
                    <a href={lead.companyLinkedIn} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline flex items-center gap-1.5">
                      <Linkedin className="w-4 h-4" /> View Profile <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-sm font-medium text-muted-foreground italic flex items-center gap-1.5 opacity-50">
                      N/A
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5 font-sans">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Personal LinkedIn</span>
                <div className="flex items-center gap-2">
                  {lead.personalLinkedIn ? (
                    <a href={lead.personalLinkedIn} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline flex items-center gap-1.5">
                      <Linkedin className="w-4 h-4" /> View Profile <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-sm font-medium text-muted-foreground italic flex items-center gap-1.5 opacity-50">
                      N/A
                    </span>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Requirement */}
        <Card className="shadow-sm">
          <CardHeader className="border-b bg-muted/30">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              <CardTitle>Requirement</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-8">
            <div className="prose prose-sm max-w-none dark:prose-invert">
              <p className="text-foreground leading-relaxed whitespace-pre-wrap font-medium">
                {lead.description || 'N/A - No requirement description provided.'}
              </p>
            </div>
            {lead.notes && (
              <div className="mt-8 pt-8 border-t border-muted">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5" /> Internal Notes
                </h4>
                <div className="bg-muted/50 rounded-lg p-5 border italic text-sm text-muted-foreground">
                  "{lead.notes}"
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Card 3: Communication Log */}
        <Card className="shadow-sm overflow-hidden">
          <CardHeader className="border-b bg-muted/30 flex flex-row items-center justify-between space-y-0 py-4">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-primary" />
              <CardTitle>Communication Log</CardTitle>
            </div>

            {/* Add Comment Dialog */}
            <Dialog open={isModalOpen} onOpenChange={(open) => {
              setIsModalOpen(open);
              if (!open) setEditingComment(null);
            }}>
              <DialogTrigger asChild>
                <Button size="default" className="gap-2 font-bold uppercase tracking-widest text-xs px-4 h-11" onClick={() => setEditingComment(null)}>
                  <Plus className="w-4 h-4" /> Add Comment
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold">{editingComment ? 'Edit Interaction' : 'Add New Interaction'}</DialogTitle>
                  <DialogDescription>
                    {editingComment ? 'Update the details of this client interaction.' : 'Record a new client touchpoint or update for this lead.'}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSaveComment} className="space-y-6 pt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="date" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Date</Label>
                      <Input id="date" name="date" type="date" defaultValue={editingComment ? editingComment.date.split('T')[0] : new Date().toISOString().split('T')[0]} required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="personName" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Communicated By</Label>
                      <Input id="personName" name="personName" defaultValue={editingComment ? editingComment.personName : appUser?.displayName} required />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="content" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Notes / Summary</Label>
                    <Textarea id="content" name="content" defaultValue={editingComment ? editingComment.content : ''} required placeholder="What was discussed?" className="min-h-[150px] resize-none" />
                  </div>
                  <DialogFooter className="pt-4">
                    <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={isSubmittingComment} className="min-w-[120px]">
                      {isSubmittingComment ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : editingComment ? "Update Interaction" : "Save Interaction"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {comments.length === 0 ? (
                <div className="py-16 px-8 text-center bg-muted/5">
                  <MessageSquare className="w-10 h-10 mx-auto text-muted mb-4 opacity-50" />
                  <p className="text-muted-foreground text-sm font-medium italic">No client interactions recorded yet.</p>
                </div>
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className="p-8 hover:bg-muted/5 transition-colors">
                    <div className="flex items-center justify-between gap-4 mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-[10px] font-bold text-primary-foreground">
                          {comment.personName.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-bold text-sm">{comment.personName}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-xs text-muted-foreground font-medium flex items-center gap-1.5 uppercase tracking-wider">
                          <Clock className="w-3.5 h-3.5" /> {format(new Date(comment.date), 'MMM dd, yyyy')}
                        </span>
                        
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => {
                              setEditingComment(comment);
                              setIsModalOpen(true);
                            }}>
                              <Edit className="w-4 h-4 mr-2" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              className="text-destructive focus:text-destructive"
                              onClick={() => {
                                setCommentToDelete(comment.id);
                                setIsDeleteCommentDialogOpen(true);
                              }}
                            >
                              <Trash2 className="w-4 h-4 mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                    <p className="text-sm text-foreground/90 font-medium leading-relaxed pl-11">
                      {comment.content}
                    </p>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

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
            <AlertDialogCancel variant="outline" size="default" onClick={() => setCommentToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteComment}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isDeletingComment}
            >
              {isDeletingComment ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

// Helper Components
const InfoItem = ({ label, value }: { label: string; value: string | undefined | null }) => (
  <div className="space-y-1.5 font-sans">
    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{label}</span>
    <p className={`text-sm font-medium ${!value && 'text-muted-foreground italic opacity-50'}`}>
      {value || 'N/A'}
    </p>
  </div>
);

export default LeadDetails;
