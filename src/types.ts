export interface AdminProfile {
  id: string;
  name: string;
  email: string;
  department: string;
  avatar?: string;
}

export interface CustomerUser {
  id: string;
  name: string;
  email: string;
  mobile: string;
  emirate: string;
  verified: boolean;
  createdAt: string;
}

export interface PolicyRecord {
  id: string;
  userId: string;
  name: string;
  type: string;
  kind: 'motor' | 'health' | 'travel' | 'home';
  insuredItem: string;
  holderName: string;
  emirate: string;
  expiry: string;
  premium: string;
  premiumAmount: number;
  status: string;
  brokerId?: string;
}

export interface ClaimRecord {
  id: string;
  userId: string;
  policyId?: string;
  type: string;
  date: string;
  emirate: string;
  referenceNo?: string;
  description: string;
  status: 'Submitted' | 'Under review' | 'Assessment' | 'Settled';
  step: number;
  amount: string;
  assignedTo?: string;
  files: string[];
  notes?: { author: string; date: string; text: string }[];
}

export interface CommissionRecord {
  id: string;
  dbId?: string;
  brokerId: string;
  policyId: string;
  clientName: string;
  clientMobile: string;
  product: string;
  premiumAmount: number;
  rate: number;
  commissionAmount: number;
  status: 'Pending' | 'Approved' | 'Paid';
  date: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  subject: string;
  category: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  user_id?: string;
  event_type: string;
  detail: string;
  created_at: string;
}

export interface BrokerSummary {
  id: string;
  name: string;
  agency: string;
  email?: string;
  quotesCount: number;
  policiesSold: number;
  totalGwp: number;
  totalCommission: number;
  paidCommission: number;
  status: 'Active' | 'Suspended';
}

export interface PaymentRecord {
  id: string;
  userId: string;
  policyId?: string;
  title?: string;
  method?: string;
  amount: string;
  amountValue: number;
  date: string;
  status: string;
}
