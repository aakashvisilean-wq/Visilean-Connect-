/**
 * VisiLean Connect — Service Layer
 *
 * Central abstraction for all data operations.
 * - When Supabase is configured → queries the real database
 * - When credentials are placeholder → uses mock data with in-memory session store
 *
 * Components call these functions instead of supabase directly.
 */

import { supabase, MOCK_MODE } from "./supabase";
import { hashPassword } from "./hash";
import * as mock from "./mock-data";
import type {
  User,
  UserRole,
  CreateUserParams,
  Deal,
  Content,
  ContentType,
  ContentFormat,
  ClientTier,
  StakeholderPersona,
  DealStage,
  ProjectType,
  ShareEvent,
  ShareChannel,
  EngagementEvent,
  ContentRequest,
  RequestStatus,
  RequestMessage,
  Notification,
  Folder,
  ContentTag,
  ContentVersion,
  ApprovalStatus,
  CoachingNote,
  CoachingCategory,
} from "../types";

// ── snake_case row → camelCase interface ──

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toCamel(row: Record<string, any>): Record<string, any> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(row)) {
    const camel = k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    out[camel] = v;
  }
  return out;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRow<T>(row: any): T {
  if (!row) return row;
  const mapped = toCamel(row);

  // Map nested relations (Supabase returns them as objects)
  if (mapped.owner && typeof mapped.owner === "object") {
    mapped.owner = toCamel(mapped.owner) as User;
  }
  if (mapped.uploader && typeof mapped.uploader === "object") {
    mapped.uploader = toCamel(mapped.uploader) as User;
  }
  if (mapped.rep && typeof mapped.rep === "object") {
    mapped.rep = toCamel(mapped.rep) as User;
  }
  if (mapped.requester && typeof mapped.requester === "object") {
    mapped.requester = toCamel(mapped.requester) as User;
  }
  if (mapped.assignee && typeof mapped.assignee === "object") {
    mapped.assignee = toCamel(mapped.assignee) as User;
  }
  if (mapped.author && typeof mapped.author === "object") {
    mapped.author = toCamel(mapped.author) as User;
  }
  if (mapped.deal && typeof mapped.deal === "object") {
    mapped.deal = toCamel(mapped.deal) as Deal;
  }
  if (mapped.content && typeof mapped.content === "object" && !Array.isArray(mapped.content)) {
    mapped.content = toCamel(mapped.content) as Content;
  }

  return mapped as T;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRows<T>(rows: any[]): T[] {
  return (rows || []).map((r) => mapRow<T>(r));
}

// ── Mock session store (persists within browser session) ──

let _mockUsers: User[] | null = null;
let _mockDeals: Deal[] | null = null;
let _mockContent: Content[] | null = null;
let _mockShareEvents: ShareEvent[] | null = null;
let _mockContentRequests: ContentRequest[] | null = null;
let _mockEngagementEvents: EngagementEvent[] | null = null;
let _mockCoachingNotes: CoachingNote[] | null = null;
let _mockContentVersions: ContentVersion[] | null = null;
let _mockNotifications: Notification[] | null = null;

function mockUsers(): User[] {
  if (!_mockUsers) _mockUsers = [...mock.users];
  return _mockUsers;
}
function mockDeals(): Deal[] {
  if (!_mockDeals) _mockDeals = [...mock.deals];
  return _mockDeals;
}
function mockContent(): Content[] {
  if (!_mockContent) _mockContent = [...mock.content];
  return _mockContent;
}
function mockShareEvents(): ShareEvent[] {
  if (!_mockShareEvents) _mockShareEvents = [...mock.shareEvents];
  return _mockShareEvents;
}
function mockContentRequests(): ContentRequest[] {
  if (!_mockContentRequests) _mockContentRequests = [...mock.contentRequests];
  return _mockContentRequests;
}
function mockEngagementEvents(): EngagementEvent[] {
  if (!_mockEngagementEvents) _mockEngagementEvents = [...mock.engagementEvents];
  return _mockEngagementEvents;
}
function mockCoachingNotes(): CoachingNote[] {
  if (!_mockCoachingNotes) _mockCoachingNotes = [...mock.coachingNotes];
  return _mockCoachingNotes;
}
function mockContentVersions(): ContentVersion[] {
  if (!_mockContentVersions) _mockContentVersions = [];
  return _mockContentVersions;
}
function mockNotifications(): Notification[] {
  if (!_mockNotifications) _mockNotifications = [...mock.notifications];
  return _mockNotifications;
}

function findUser(id: string): User {
  return mockUsers().find((u) => u.id === id) || mockUsers()[3];
}

/** Strip passwordHash from user before returning to components */
function sanitizeUser(u: User): User {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...safe } = u;
  return safe;
}

function uid(): string {
  return crypto.randomUUID().slice(0, 8);
}

// ═══════════════════════════════════════════════
// USERS
// ═══════════════════════════════════════════════

export async function fetchUsers(): Promise<User[]> {
  // Always include mock users (demo users)
  const mocks = mockUsers().map(sanitizeUser);
  if (MOCK_MODE) return mocks;

  // Merge with Supabase users (admin-created), avoiding duplicates by ID
  try {
    const { data, error } = await supabase
      .from("users")
      .select("id, email, name, role, avatar_url, manager_id, created_at")
      .order("name");
    if (error || !data || data.length === 0) return mocks;
    const supaUsers = mapRows<User>(data);
    const mockIds = new Set(mocks.map((u) => u.id));
    const newUsers = supaUsers.filter((u) => !mockIds.has(u.id));
    return [...mocks, ...newUsers];
  } catch {
    return mocks;
  }
}

export async function fetchUserById(userId: string): Promise<User | null> {
  // Check mock users first (demo users always available)
  const mockU = mockUsers().find((u) => u.id === userId);
  if (mockU) return sanitizeUser(mockU);

  if (MOCK_MODE) return null;

  // Try Supabase for admin-created users
  try {
    const { data, error } = await supabase
      .from("users")
      .select("id, email, name, role, avatar_url, manager_id, created_at")
      .eq("id", userId)
      .single();
    if (error) return null;
    return mapRow<User>(data);
  } catch {
    return null;
  }
}

// ═══════════════════════════════════════════════
// AUTHENTICATION
// ═══════════════════════════════════════════════

export async function loginUser(
  email: string,
  password: string
): Promise<User | null> {
  const hashed = await hashPassword(password);

  // Always check mock users first (they have hardcoded password hashes for demo)
  const mockUser = mockUsers().find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.passwordHash === hashed
  );
  if (mockUser) return sanitizeUser(mockUser);

  if (MOCK_MODE) return null;

  // Try Supabase if not found in mock users (for admin-created users)
  try {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", email.toLowerCase())
      .single();
    if (error || !data) return null;
    if (data.password !== hashed) return null;
    return sanitizeUser(mapRow<User>(data));
  } catch {
    return null;
  }
}

export async function createUser(
  params: CreateUserParams,
  adminRole: UserRole
): Promise<User> {
  if (adminRole !== "ADMIN") {
    throw new Error("Only Admins can create users");
  }

  const hashed = await hashPassword(params.password);

  if (MOCK_MODE) {
    // Check for duplicate email
    if (mockUsers().some((u) => u.email.toLowerCase() === params.email.toLowerCase())) {
      throw new Error("A user with this email already exists");
    }
    const newUser: User = {
      id: `u_${uid()}`,
      email: params.email.toLowerCase(),
      name: params.name,
      role: params.role,
      managerId: params.managerId,
      passwordHash: hashed,
      createdAt: new Date().toISOString(),
    };
    mockUsers().push(newUser);
    return sanitizeUser(newUser);
  }

  const { data, error } = await supabase
    .from("users")
    .insert({
      id: `u_${uid()}`,
      email: params.email.toLowerCase(),
      name: params.name,
      role: params.role,
      manager_id: params.managerId || null,
      password: hashed,
    })
    .select("id, email, name, role, avatar_url, manager_id, created_at")
    .single();
  if (error) {
    if (error.code === "23505") throw new Error("A user with this email already exists");
    throw error;
  }
  return mapRow<User>(data);
}

export async function changePassword(
  userId: string,
  oldPassword: string,
  newPassword: string
): Promise<boolean> {
  const oldHash = await hashPassword(oldPassword);
  const newHash = await hashPassword(newPassword);

  // Check mock users first (demo users)
  const mockUser = mockUsers().find((u) => u.id === userId);
  if (mockUser) {
    if (mockUser.passwordHash !== oldHash) return false;
    mockUser.passwordHash = newHash;
    return true;
  }

  if (MOCK_MODE) throw new Error("User not found");

  // Supabase path for admin-created users
  const { data: current, error: fetchErr } = await supabase
    .from("users")
    .select("password")
    .eq("id", userId)
    .single();
  if (fetchErr || !current) throw new Error("User not found");
  if (current.password !== oldHash) return false;

  const { error } = await supabase
    .from("users")
    .update({ password: newHash })
    .eq("id", userId);
  if (error) throw error;
  return true;
}

export async function resetUserPassword(
  userId: string,
  newPassword: string,
  adminRole: UserRole
): Promise<boolean> {
  if (adminRole !== "ADMIN") {
    throw new Error("Only Admins can reset passwords");
  }

  const newHash = await hashPassword(newPassword);

  // Check mock users first
  const mockUser = mockUsers().find((u) => u.id === userId);
  if (mockUser) {
    mockUser.passwordHash = newHash;
    return true;
  }

  if (MOCK_MODE) throw new Error("User not found");

  const { error } = await supabase
    .from("users")
    .update({ password: newHash })
    .eq("id", userId);
  if (error) throw error;
  return true;
}

export async function deleteUser(
  userId: string,
  adminRole: UserRole
): Promise<void> {
  if (adminRole !== "ADMIN") {
    throw new Error("Only Admins can delete users");
  }

  // Check mock users first
  const users = mockUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx !== -1) {
    users.splice(idx, 1);
    return;
  }

  if (MOCK_MODE) throw new Error("User not found");

  const { error } = await supabase
    .from("users")
    .delete()
    .eq("id", userId);
  if (error) throw error;
}

// ═══════════════════════════════════════════════
// FOLDERS
// ═══════════════════════════════════════════════

export async function fetchFolders(): Promise<Folder[]> {
  if (MOCK_MODE) return [...mock.folders];

  const { data, error } = await supabase
    .from("folders")
    .select("*")
    .order("name");
  if (error) throw error;

  const all = mapRows<Folder>(data);
  const byId = new Map(all.map((f) => [f.id, { ...f, children: [] as Folder[] }]));
  const roots: Folder[] = [];
  for (const f of byId.values()) {
    if (f.parentId && byId.has(f.parentId)) {
      byId.get(f.parentId)!.children!.push(f);
    } else if (!f.parentId) {
      roots.push(f);
    }
  }
  return roots;
}

// ═══════════════════════════════════════════════
// CONTENT
// ═══════════════════════════════════════════════

export async function fetchContent(): Promise<Content[]> {
  if (MOCK_MODE) return [...mockContent()];

  const { data, error } = await supabase
    .from("content")
    .select("*, uploader:users!uploader_id(*), tags:content_tags(*)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return mapRows<Content>(data).map((c) => ({
    ...c,
    tags: c.tags ? (c.tags as unknown as ContentTag[]).map((t) => toCamel(t) as ContentTag) : [],
  }));
}

export async function uploadContent(
  file: File,
  metadata: {
    name: string;
    contentType: ContentType;
    format: ContentFormat;
    description?: string;
    tiers: ClientTier[];
    personas: StakeholderPersona[];
    stages: DealStage[];
    folderId?: string;
    uploaderId: string;
  }
): Promise<Content> {
  if (MOCK_MODE) {
    const newContent: Content = {
      id: `c_${uid()}`,
      name: metadata.name,
      contentType: metadata.contentType,
      format: metadata.format,
      description: metadata.description || "",
      fileUrl: `mock://${metadata.uploaderId}/${file.name}`,
      fileSize: file.size,
      thumbnailUrl: `https://placehold.co/200x260/e8f4fd/1793E6?text=${metadata.format}`,
      tiers: metadata.tiers,
      personas: metadata.personas,
      stages: metadata.stages,
      folderId: metadata.folderId,
      uploaderId: metadata.uploaderId,
      uploader: findUser(metadata.uploaderId),
      tags: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockContent().unshift(newContent);
    return newContent;
  }

  // 1. Upload file to Supabase Storage
  const filePath = `${metadata.uploaderId}/${Date.now()}_${file.name}`;
  const { error: uploadError } = await supabase.storage
    .from("content")
    .upload(filePath, file);
  if (uploadError) throw uploadError;

  // 2. Insert metadata row
  const { data, error } = await supabase
    .from("content")
    .insert({
      name: metadata.name,
      content_type: metadata.contentType,
      format: metadata.format,
      description: metadata.description || null,
      file_url: filePath,
      file_size: file.size,
      tiers: metadata.tiers,
      personas: metadata.personas,
      stages: metadata.stages,
      folder_id: metadata.folderId || null,
      uploader_id: metadata.uploaderId,
    })
    .select("*, uploader:users!uploader_id(*)")
    .single();
  if (error) throw error;
  return mapRow<Content>(data);
}

export async function getDownloadUrl(filePath: string): Promise<string> {
  if (MOCK_MODE) {
    throw new Error("Downloads are not available in mock mode. Connect Supabase to enable file downloads.");
  }

  if (filePath.startsWith("http") || filePath === "#") {
    throw new Error("This content has no downloadable file yet. It uses placeholder data.");
  }
  const { data, error } = await supabase.storage
    .from("content")
    .createSignedUrl(filePath, 60 * 60);
  if (error) throw error;
  return data.signedUrl;
}

// ═══════════════════════════════════════════════
// DEALS
// ═══════════════════════════════════════════════

export async function fetchDeals(
  userId: string,
  role: UserRole
): Promise<Deal[]> {
  if (MOCK_MODE) {
    const all = mockDeals();
    if (role === "SALES_EXEC") return all.filter((d) => d.ownerId === userId);
    return [...all];
  }

  let query = supabase
    .from("deals")
    .select("*, owner:users!owner_id(*)")
    .order("updated_at", { ascending: false });

  if (role === "SALES_EXEC") {
    query = query.eq("owner_id", userId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return mapRows<Deal>(data);
}

export async function createDeal(params: {
  name: string;
  client: string;
  tier: ClientTier;
  stage: DealStage;
  projectType: ProjectType;
  value?: number;
  ownerId: string;
}): Promise<Deal> {
  if (MOCK_MODE) {
    const newDeal: Deal = {
      id: `d_${uid()}`,
      name: params.name,
      client: params.client,
      tier: params.tier,
      stage: params.stage,
      projectType: params.projectType,
      value: params.value || 0,
      ownerId: params.ownerId,
      owner: findUser(params.ownerId),
      approvalStatus: "PENDING_APPROVAL",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockDeals().unshift(newDeal);
    return newDeal;
  }

  const { data, error } = await supabase
    .from("deals")
    .insert({
      name: params.name,
      client: params.client,
      tier: params.tier,
      stage: params.stage,
      project_type: params.projectType,
      value: params.value || null,
      owner_id: params.ownerId,
      approval_status: "PENDING_APPROVAL",
    })
    .select("*, owner:users!owner_id(*)")
    .single();
  if (error) throw error;
  return mapRow<Deal>(data);
}

export async function updateDeal(
  dealId: string,
  updates: {
    name?: string;
    client?: string;
    tier?: ClientTier;
    stage?: DealStage;
    projectType?: ProjectType;
    value?: number;
  },
  userRole: UserRole
): Promise<Deal> {
  if (userRole !== "SALES_MANAGER" && userRole !== "ADMIN") {
    throw new Error("Only Sales Managers and Admins can edit deals");
  }

  if (MOCK_MODE) {
    const deals = mockDeals();
    const idx = deals.findIndex((d) => d.id === dealId);
    if (idx === -1) throw new Error("Deal not found");
    const updated: Deal = {
      ...deals[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    deals[idx] = updated;
    return updated;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const payload: Record<string, any> = {};
  if (updates.name !== undefined) payload.name = updates.name;
  if (updates.client !== undefined) payload.client = updates.client;
  if (updates.tier !== undefined) payload.tier = updates.tier;
  if (updates.stage !== undefined) payload.stage = updates.stage;
  if (updates.projectType !== undefined) payload.project_type = updates.projectType;
  if (updates.value !== undefined) payload.value = updates.value;

  const { data, error } = await supabase
    .from("deals")
    .update(payload)
    .eq("id", dealId)
    .select("*, owner:users!owner_id(*)")
    .single();
  if (error) throw error;
  return mapRow<Deal>(data);
}

export async function approveDeal(
  dealId: string,
  approverId: string
): Promise<Deal> {
  if (MOCK_MODE) {
    const deals = mockDeals();
    const idx = deals.findIndex((d) => d.id === dealId);
    if (idx === -1) throw new Error("Deal not found");
    deals[idx] = { ...deals[idx], approvalStatus: "APPROVED" as ApprovalStatus, approvedBy: approverId, updatedAt: new Date().toISOString() };
    return deals[idx];
  }

  const { data, error } = await supabase
    .from("deals")
    .update({ approval_status: "APPROVED" as ApprovalStatus, approved_by: approverId })
    .eq("id", dealId)
    .select("*, owner:users!owner_id(*)")
    .single();
  if (error) throw error;
  return mapRow<Deal>(data);
}

export async function rejectDeal(
  dealId: string,
  approverId: string
): Promise<Deal> {
  if (MOCK_MODE) {
    const deals = mockDeals();
    const idx = deals.findIndex((d) => d.id === dealId);
    if (idx === -1) throw new Error("Deal not found");
    deals[idx] = { ...deals[idx], approvalStatus: "REJECTED" as ApprovalStatus, approvedBy: approverId, updatedAt: new Date().toISOString() };
    return deals[idx];
  }

  const { data, error } = await supabase
    .from("deals")
    .update({ approval_status: "REJECTED" as ApprovalStatus, approved_by: approverId })
    .eq("id", dealId)
    .select("*, owner:users!owner_id(*)")
    .single();
  if (error) throw error;
  return mapRow<Deal>(data);
}

export async function reassignDeal(
  dealId: string,
  newOwnerId: string,
  userRole: UserRole
): Promise<Deal> {
  if (userRole !== "SALES_MANAGER" && userRole !== "ADMIN") {
    throw new Error("Only Sales Managers and Admins can reassign deals");
  }

  if (MOCK_MODE) {
    const deals = mockDeals();
    const idx = deals.findIndex((d) => d.id === dealId);
    if (idx === -1) throw new Error("Deal not found");
    const newOwner = mock.users.find((u) => u.id === newOwnerId);
    if (!newOwner) throw new Error("User not found");
    const updated: Deal = {
      ...deals[idx],
      ownerId: newOwnerId,
      owner: newOwner,
      updatedAt: new Date().toISOString(),
    };
    deals[idx] = updated;
    return updated;
  }

  const { data, error } = await supabase
    .from("deals")
    .update({ owner_id: newOwnerId })
    .eq("id", dealId)
    .select("*, owner:users!owner_id(*)")
    .single();
  if (error) throw error;
  return mapRow<Deal>(data);
}

// ═══════════════════════════════════════════════
// COACHING NOTES
// ═══════════════════════════════════════════════

export async function fetchCoachingNotes(
  repId?: string
): Promise<CoachingNote[]> {
  if (MOCK_MODE) {
    const all = mockCoachingNotes();
    if (repId) return all.filter((n) => n.repId === repId);
    return [...all];
  }

  let query = supabase
    .from("coaching_notes")
    .select("*, rep:users!rep_id(*), manager:users!manager_id(*), deal:deals!deal_id(*)")
    .order("created_at", { ascending: false });

  if (repId) {
    query = query.eq("rep_id", repId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return mapRows<CoachingNote>(data);
}

export async function createCoachingNote(params: {
  repId: string;
  managerId: string;
  dealId?: string;
  note: string;
  category: CoachingCategory;
}): Promise<CoachingNote> {
  if (MOCK_MODE) {
    const rep = mock.users.find((u) => u.id === params.repId);
    const manager = mock.users.find((u) => u.id === params.managerId);
    const deal = params.dealId ? mockDeals().find((d) => d.id === params.dealId) : undefined;
    const newNote: CoachingNote = {
      id: `cn_${uid()}`,
      repId: params.repId,
      rep,
      managerId: params.managerId,
      manager,
      dealId: params.dealId,
      deal,
      note: params.note,
      category: params.category,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockCoachingNotes().unshift(newNote);
    return newNote;
  }

  const { data, error } = await supabase
    .from("coaching_notes")
    .insert({
      rep_id: params.repId,
      manager_id: params.managerId,
      deal_id: params.dealId || null,
      note: params.note,
      category: params.category,
    })
    .select("*, rep:users!rep_id(*), manager:users!manager_id(*), deal:deals!deal_id(*)")
    .single();
  if (error) throw error;
  return mapRow<CoachingNote>(data);
}

export async function deleteCoachingNote(noteId: string): Promise<void> {
  if (MOCK_MODE) {
    const notes = mockCoachingNotes();
    const idx = notes.findIndex((n) => n.id === noteId);
    if (idx !== -1) notes.splice(idx, 1);
    return;
  }

  const { error } = await supabase
    .from("coaching_notes")
    .delete()
    .eq("id", noteId);
  if (error) throw error;
}

// ═══════════════════════════════════════════════
// SHARE EVENTS
// ═══════════════════════════════════════════════

export async function fetchShareEvents(dealId?: string): Promise<ShareEvent[]> {
  if (MOCK_MODE) {
    const all = mockShareEvents();
    if (dealId) return all.filter((s) => s.dealId === dealId);
    return [...all];
  }

  let query = supabase
    .from("share_events")
    .select("*, content(*), deal:deals!deal_id(*), rep:users!rep_id(*)")
    .order("created_at", { ascending: false });

  if (dealId) {
    query = query.eq("deal_id", dealId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return mapRows<ShareEvent>(data);
}

export async function createShareEvent(params: {
  contentId: string;
  dealId: string;
  repId: string;
  channel: ShareChannel;
  recipientEmail?: string;
  recipientName?: string;
}): Promise<ShareEvent> {
  const trackingCode = crypto.randomUUID().slice(0, 8);
  const trackedUrl = `https://share.visilean.com/s/${trackingCode}`;

  if (MOCK_MODE) {
    const contentItem = mockContent().find((c) => c.id === params.contentId);
    const deal = mockDeals().find((d) => d.id === params.dealId);
    const newShare: ShareEvent = {
      id: `s_${uid()}`,
      trackedUrl,
      contentId: params.contentId,
      content: contentItem,
      dealId: params.dealId,
      deal,
      repId: params.repId,
      rep: findUser(params.repId),
      channel: params.channel,
      recipientEmail: params.recipientEmail,
      recipientName: params.recipientName,
      totalViews: 0,
      uniqueViewers: 0,
      avgTimeSpent: 0,
      downloaded: false,
      createdAt: new Date().toISOString(),
    };
    mockShareEvents().unshift(newShare);
    return newShare;
  }

  const { data, error } = await supabase
    .from("share_events")
    .insert({
      tracked_url: trackedUrl,
      content_id: params.contentId,
      deal_id: params.dealId,
      rep_id: params.repId,
      channel: params.channel,
      recipient_email: params.recipientEmail || null,
      recipient_name: params.recipientName || null,
    })
    .select("*, content(*), deal:deals!deal_id(*), rep:users!rep_id(*)")
    .single();
  if (error) throw error;
  return mapRow<ShareEvent>(data);
}

// ═══════════════════════════════════════════════
// ENGAGEMENT EVENTS
// ═══════════════════════════════════════════════

export async function fetchEngagementEvents(
  shareId?: string
): Promise<EngagementEvent[]> {
  if (MOCK_MODE) {
    const all = mockEngagementEvents();
    if (shareId) return all.filter((e) => e.shareId === shareId);
    return [...all];
  }

  let query = supabase
    .from("engagement_events")
    .select("*")
    .order("timestamp", { ascending: true });

  if (shareId) {
    query = query.eq("share_id", shareId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return mapRows<EngagementEvent>(data);
}

// ═══════════════════════════════════════════════
// CONTENT REQUESTS
// ═══════════════════════════════════════════════

export async function fetchContentRequests(
  dealId?: string
): Promise<ContentRequest[]> {
  if (MOCK_MODE) {
    const all = mockContentRequests();
    if (dealId) return all.filter((r) => r.dealId === dealId);
    return [...all];
  }

  let query = supabase
    .from("content_requests")
    .select(
      "*, deal:deals!deal_id(*), requester:users!requester_id(*), assignee:users!assignee_id(*), messages:request_messages(*, author:users!author_id(*))"
    )
    .order("created_at", { ascending: false });

  if (dealId) {
    query = query.eq("deal_id", dealId);
  }

  const { data, error } = await query;
  if (error) throw error;

  return mapRows<ContentRequest>(data).map((r) => ({
    ...r,
    messages: r.messages
      ? (r.messages as unknown as RequestMessage[]).map((m) => mapRow<RequestMessage>(m))
      : [],
  }));
}

export async function createContentRequest(params: {
  dealId: string;
  requesterId: string;
  contentType: string;
  description: string;
  targetPersona?: string;
  deadline: string;
}): Promise<ContentRequest> {
  if (MOCK_MODE) {
    const deal = mockDeals().find((d) => d.id === params.dealId);
    const newReq: ContentRequest = {
      id: `r_${uid()}`,
      dealId: params.dealId,
      deal,
      requesterId: params.requesterId,
      requester: findUser(params.requesterId),
      contentType: params.contentType as ContentType,
      description: params.description,
      targetPersona: params.targetPersona as StakeholderPersona | undefined,
      deadline: params.deadline,
      status: "SUBMITTED",
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockContentRequests().unshift(newReq);
    return newReq;
  }

  const { data, error } = await supabase
    .from("content_requests")
    .insert({
      deal_id: params.dealId,
      requester_id: params.requesterId,
      content_type: params.contentType,
      description: params.description,
      target_persona: params.targetPersona || null,
      deadline: params.deadline,
      status: "SUBMITTED",
    })
    .select(
      "*, deal:deals!deal_id(*), requester:users!requester_id(*), assignee:users!assignee_id(*)"
    )
    .single();
  if (error) throw error;
  return { ...mapRow<ContentRequest>(data), messages: [] };
}

// ═══════════════════════════════════════════════
// REQUEST MESSAGES
// ═══════════════════════════════════════════════

export async function fetchMessages(
  requestId: string
): Promise<RequestMessage[]> {
  if (MOCK_MODE) {
    const req = mockContentRequests().find((r) => r.id === requestId);
    return req?.messages || [];
  }

  const { data, error } = await supabase
    .from("request_messages")
    .select("*, author:users!author_id(*)")
    .eq("request_id", requestId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return mapRows<RequestMessage>(data);
}

export async function sendMessage(params: {
  requestId: string;
  authorId: string;
  body: string;
}): Promise<RequestMessage> {
  if (MOCK_MODE) {
    const newMsg: RequestMessage = {
      id: `m_${uid()}`,
      requestId: params.requestId,
      authorId: params.authorId,
      author: findUser(params.authorId),
      body: params.body,
      createdAt: new Date().toISOString(),
    };
    // Also persist in the request's messages array
    const req = mockContentRequests().find((r) => r.id === params.requestId);
    if (req && req.messages) {
      req.messages.push(newMsg);
    }
    return newMsg;
  }

  const { data, error } = await supabase
    .from("request_messages")
    .insert({
      request_id: params.requestId,
      author_id: params.authorId,
      body: params.body,
    })
    .select("*, author:users!author_id(*)")
    .single();
  if (error) throw error;
  return mapRow<RequestMessage>(data);
}

// ═══════════════════════════════════════════════
// NOTIFICATIONS
// ═══════════════════════════════════════════════

export async function fetchNotifications(
  userId: string
): Promise<Notification[]> {
  if (MOCK_MODE) {
    return mockNotifications().filter((n) => n.userId === userId);
  }

  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return mapRows<Notification>(data);
}

// ═══════════════════════════════════════════════
// CONTENT REQUEST — STATUS & ASSIGNMENT
// ═══════════════════════════════════════════════

export async function updateContentRequestStatus(
  requestId: string,
  status: RequestStatus
): Promise<ContentRequest> {
  if (MOCK_MODE) {
    const reqs = mockContentRequests();
    const idx = reqs.findIndex((r) => r.id === requestId);
    if (idx === -1) throw new Error("Request not found");
    reqs[idx] = { ...reqs[idx], status, updatedAt: new Date().toISOString() };
    return reqs[idx];
  }

  const { data, error } = await supabase
    .from("content_requests")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", requestId)
    .select(
      "*, deal:deals!deal_id(*), requester:users!requester_id(*), assignee:users!assignee_id(*), messages:request_messages(*, author:users!author_id(*))"
    )
    .single();
  if (error) throw error;
  return {
    ...mapRow<ContentRequest>(data),
    messages: data.messages
      ? data.messages.map((m: Record<string, unknown>) => mapRow<RequestMessage>(m))
      : [],
  };
}

export async function assignContentRequest(
  requestId: string,
  assigneeId: string
): Promise<ContentRequest> {
  if (MOCK_MODE) {
    const reqs = mockContentRequests();
    const idx = reqs.findIndex((r) => r.id === requestId);
    if (idx === -1) throw new Error("Request not found");
    const assignee = mock.users.find((u) => u.id === assigneeId);
    reqs[idx] = {
      ...reqs[idx],
      assigneeId,
      assignee,
      status: reqs[idx].status === "SUBMITTED" ? "ACKNOWLEDGED" as RequestStatus : reqs[idx].status,
      updatedAt: new Date().toISOString(),
    };
    return reqs[idx];
  }

  // If still SUBMITTED, auto-advance to ACKNOWLEDGED on assignment
  const { data: current } = await supabase
    .from("content_requests")
    .select("status")
    .eq("id", requestId)
    .single();

  const updates: Record<string, unknown> = {
    assignee_id: assigneeId,
    updated_at: new Date().toISOString(),
  };
  if (current?.status === "SUBMITTED") {
    updates.status = "ACKNOWLEDGED";
  }

  const { data, error } = await supabase
    .from("content_requests")
    .update(updates)
    .eq("id", requestId)
    .select(
      "*, deal:deals!deal_id(*), requester:users!requester_id(*), assignee:users!assignee_id(*), messages:request_messages(*, author:users!author_id(*))"
    )
    .single();
  if (error) throw error;
  return {
    ...mapRow<ContentRequest>(data),
    messages: data.messages
      ? data.messages.map((m: Record<string, unknown>) => mapRow<RequestMessage>(m))
      : [],
  };
}

// ═══════════════════════════════════════════════
// CONTENT — UPDATE METADATA
// ═══════════════════════════════════════════════

export async function updateContent(
  contentId: string,
  updates: {
    name?: string;
    contentType?: ContentType;
    description?: string;
    tiers?: ClientTier[];
    personas?: StakeholderPersona[];
    stages?: DealStage[];
    folderId?: string | null;
  }
): Promise<Content> {
  if (MOCK_MODE) {
    const items = mockContent();
    const idx = items.findIndex((c) => c.id === contentId);
    if (idx === -1) throw new Error("Content not found");
    // Convert null folderId to undefined for type compatibility
    const cleanUpdates = { ...updates, folderId: updates.folderId ?? undefined };
    items[idx] = { ...items[idx], ...cleanUpdates, updatedAt: new Date().toISOString() };
    return items[idx];
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const payload: Record<string, any> = {};
  if (updates.name !== undefined) payload.name = updates.name;
  if (updates.contentType !== undefined) payload.content_type = updates.contentType;
  if (updates.description !== undefined) payload.description = updates.description;
  if (updates.tiers !== undefined) payload.tiers = updates.tiers;
  if (updates.personas !== undefined) payload.personas = updates.personas;
  if (updates.stages !== undefined) payload.stages = updates.stages;
  if (updates.folderId !== undefined) payload.folder_id = updates.folderId;

  const { data, error } = await supabase
    .from("content")
    .update(payload)
    .eq("id", contentId)
    .select("*, uploader:users!uploader_id(*), tags:content_tags(*)")
    .single();
  if (error) throw error;
  return mapRow<Content>(data);
}

// ═══════════════════════════════════════════════
// CONTENT VERSIONS
// ═══════════════════════════════════════════════

export async function fetchContentVersions(
  contentId: string
): Promise<ContentVersion[]> {
  if (MOCK_MODE) {
    return mockContentVersions().filter((v) => v.contentId === contentId);
  }

  const { data, error } = await supabase
    .from("content_versions")
    .select("*")
    .eq("content_id", contentId)
    .order("version", { ascending: false });
  if (error) throw error;
  return mapRows<ContentVersion>(data);
}

export async function createContentVersion(params: {
  contentId: string;
  file: File;
  notes?: string;
  uploaderId: string;
}): Promise<ContentVersion> {
  if (MOCK_MODE) {
    const versions = mockContentVersions();
    const existing = versions.filter((v) => v.contentId === params.contentId);
    const nextVersion = existing.length > 0 ? Math.max(...existing.map((v) => v.version)) + 1 : 2;

    const newVersion: ContentVersion = {
      id: `cv_${uid()}`,
      version: nextVersion,
      contentId: params.contentId,
      fileUrl: `mock://${params.uploaderId}/${params.file.name}`,
      fileSize: params.file.size,
      notes: params.notes,
      uploaderId: params.uploaderId,
      createdAt: new Date().toISOString(),
    };
    versions.unshift(newVersion);

    // Also update the parent content's file info
    const items = mockContent();
    const parentIdx = items.findIndex((c) => c.id === params.contentId);
    if (parentIdx !== -1) {
      items[parentIdx] = {
        ...items[parentIdx],
        fileUrl: newVersion.fileUrl,
        fileSize: newVersion.fileSize,
        updatedAt: new Date().toISOString(),
      };
    }

    return newVersion;
  }

  // 1. Get current max version
  const { data: latest } = await supabase
    .from("content_versions")
    .select("version")
    .eq("content_id", params.contentId)
    .order("version", { ascending: false })
    .limit(1);
  const nextVersion = latest && latest.length > 0 ? latest[0].version + 1 : 2;

  // 2. Upload file
  const filePath = `${params.uploaderId}/${Date.now()}_${params.file.name}`;
  const { error: uploadError } = await supabase.storage
    .from("content")
    .upload(filePath, params.file);
  if (uploadError) throw uploadError;

  // 3. Create version row
  const { data, error } = await supabase
    .from("content_versions")
    .insert({
      content_id: params.contentId,
      version: nextVersion,
      file_url: filePath,
      file_size: params.file.size,
      notes: params.notes || null,
      uploader_id: params.uploaderId,
    })
    .select("*")
    .single();
  if (error) throw error;

  // 4. Update parent content file URL
  await supabase
    .from("content")
    .update({ file_url: filePath, file_size: params.file.size })
    .eq("id", params.contentId);

  return mapRow<ContentVersion>(data);
}
