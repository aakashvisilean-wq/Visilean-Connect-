// ─── Enums as string unions ───

export type UserRole = "SALES_EXEC" | "SALES_MANAGER" | "MARKETING_LEAD" | "ADMIN";
export type ClientTier = "TIER_1" | "TIER_2" | "TIER_3";
export type DealStage = "PROSPECTING" | "QUALIFICATION" | "DISCOVERY" | "PROPOSAL" | "NEGOTIATION" | "CLOSED_WON" | "CLOSED_LOST";
export type ProjectType = "RESIDENTIAL" | "COMMERCIAL" | "INFRASTRUCTURE" | "INDUSTRIAL" | "MIXED_USE";
export type ContentType = "CASE_STUDY" | "BROCHURE" | "PROPOSAL_TEMPLATE" | "PRESENTATION" | "VIDEO" | "WHITEPAPER" | "DATASHEET" | "TESTIMONIAL" | "PRICING" | "DEMO" | "OTHER";
export type ContentFormat = "PDF" | "PPT" | "PPTX" | "DOC" | "DOCX" | "MP4" | "MOV" | "PNG" | "JPG" | "SVG" | "ZIP";
export type ShareChannel = "EMAIL" | "WHATSAPP" | "COPY_LINK" | "SALESFORCE";
export type EngagementType = "OPENED" | "VIEWED" | "ENGAGED" | "SCROLLED" | "PAGE_VIEW" | "DOWNLOADED" | "REVISITED";
export type RequestStatus = "SUBMITTED" | "ACKNOWLEDGED" | "IN_PROGRESS" | "REVIEW" | "DELIVERED" | "CLOSED";
export type StakeholderPersona = "C_LEVEL" | "VP_DIRECTOR" | "PROJECT_MANAGER" | "SITE_ENGINEER" | "PROCUREMENT" | "IT_ADMIN";
export type ApprovalStatus = "PENDING_APPROVAL" | "APPROVED" | "REJECTED";

// ─── Models ───

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl?: string;
  managerId?: string;
  /** SHA-256 hashed password — internal only, never displayed in UI */
  passwordHash?: string;
  createdAt?: string;
}

export interface CreateUserParams {
  name: string;
  email: string;
  role: UserRole;
  password: string;
  managerId?: string;
}

export interface Deal {
  id: string;
  name: string;
  client: string;
  tier: ClientTier;
  stage: DealStage;
  projectType: ProjectType;
  value?: number;
  ownerId: string;
  owner?: User;
  approvalStatus: ApprovalStatus;
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Folder {
  id: string;
  name: string;
  parentId?: string;
  children?: Folder[];
}

export interface Content {
  id: string;
  name: string;
  contentType: ContentType;
  format: ContentFormat;
  description?: string;
  fileUrl: string;
  fileSize: number;
  thumbnailUrl?: string;
  tiers: ClientTier[];
  personas: StakeholderPersona[];
  stages: DealStage[];
  folderId?: string;
  uploaderId: string;
  uploader?: User;
  tags?: ContentTag[];
  createdAt: string;
  updatedAt: string;
}

export interface ContentTag {
  id: string;
  key: string;
  value: string;
}

export interface ContentVersion {
  id: string;
  version: number;
  contentId: string;
  fileUrl: string;
  fileSize: number;
  notes?: string;
  uploaderId: string;
  uploader?: User;
  createdAt: string;
}

export interface ShareEvent {
  id: string;
  trackedUrl: string;
  contentId: string;
  content?: Content;
  dealId: string;
  deal?: Deal;
  repId: string;
  rep?: User;
  channel: ShareChannel;
  recipientEmail?: string;
  recipientName?: string;
  totalViews: number;
  uniqueViewers: number;
  avgTimeSpent: number;
  downloaded: boolean;
  createdAt: string;
}

export interface EngagementEvent {
  id: string;
  shareId: string;
  type: EngagementType;
  duration?: number;
  page?: number;
  scrollDepth?: number;
  device?: string;
  location?: string;
  timestamp: string;
}

export interface ContentRequest {
  id: string;
  dealId: string;
  deal?: Deal;
  requesterId: string;
  requester?: User;
  contentType: string;
  description: string;
  targetPersona?: StakeholderPersona;
  deadline: string;
  status: RequestStatus;
  assigneeId?: string;
  assignee?: User;
  deliveredContentId?: string;
  messages?: RequestMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface RequestMessage {
  id: string;
  requestId: string;
  authorId: string;
  author?: User;
  body: string;
  attachmentUrl?: string;
  createdAt: string;
}

export interface CoachingNote {
  id: string;
  repId: string;
  rep?: User;
  managerId: string;
  manager?: User;
  dealId?: string;
  deal?: Deal;
  note: string;
  category: CoachingCategory;
  createdAt: string;
  updatedAt: string;
}

export type CoachingCategory = "FEEDBACK" | "GOAL" | "OBSERVATION" | "ACTION_ITEM" | "PRAISE";

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  link?: string;
  read: boolean;
  createdAt: string;
}
