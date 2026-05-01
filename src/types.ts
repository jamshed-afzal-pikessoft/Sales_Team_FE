export type UserRole = 'ADMIN' | 'BIDDER' | 'VIEWER';
export type UserStatus = 'ACTIVE' | 'INACTIVE';

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
  password?: string;
  createdAt: string;
}

export interface Profile {
  id: string;
  name: string;
  platform: string;
  accountEmail: string;
  ownerId: string;
  ownerName?: string;
  type: 'Individual' | 'Agency';
  skills: string;
  description: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface Bid {
  id: string;
  date: string;
  bidderId: string;
  bidderName?: string;
  profileId: string;
  jobTitle: string;
  budget: number;
  invitationReceived: boolean;
  bidSubmitted: boolean;
  connectsUsed: number;
  connectCost: number;
  isFixedPrice: boolean;
  status: 'New' | 'Viewed' | 'Lead';
  createdAt: string;
}

export interface Lead {
  id: string;
  date: string;
  profileId: string;
  bidId?: string;
  previousStatus?: string;
  ownerId: string;
  leadOwner?: string;
  type: 'New Business' | 'Existing Client';
  bidInvite?: 'Bid' | 'Invite';
  clientName: string;
  location: string;
  projectTitle: string;
  description: string;
  status: string;
  meetingPerson?: string;
  companyName?: string;
  website?: string;
  companyLinkedIn?: string;
  personalLinkedIn?: string;
  phone?: string;
  notes?: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  date: string;
  leadId: string;
  personId: string;
  summary: string;
  clientResponse?: string;
}


export interface LeadComment {
  id: string;
  leadId: string;
  date: string;
  personName: string;
  content: string;
  createdAt?: string;
}

export interface Bidder {
  id: string;
  date: string;
  name: string;
  email: string;
  designation: string;
  status: 'Active' | 'Inactive';
  createdAt?: string;
}
