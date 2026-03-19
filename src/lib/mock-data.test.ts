import { describe, it, expect } from "vitest";
import {
  users,
  deals,
  content,
  folders,
  shareEvents,
  engagementEvents,
  contentRequests,
  notifications,
  currentUser,
} from "./mock-data";

// ─── Non-empty arrays ───

describe("mock data arrays are non-empty", () => {
  it("users array is non-empty", () => {
    expect(users.length).toBeGreaterThan(0);
  });

  it("deals array is non-empty", () => {
    expect(deals.length).toBeGreaterThan(0);
  });

  it("content array is non-empty", () => {
    expect(content.length).toBeGreaterThan(0);
  });

  it("folders array is non-empty", () => {
    expect(folders.length).toBeGreaterThan(0);
  });

  it("shareEvents array is non-empty", () => {
    expect(shareEvents.length).toBeGreaterThan(0);
  });

  it("engagementEvents array is non-empty", () => {
    expect(engagementEvents.length).toBeGreaterThan(0);
  });

  it("contentRequests array is non-empty", () => {
    expect(contentRequests.length).toBeGreaterThan(0);
  });

  it("notifications array is non-empty", () => {
    expect(notifications.length).toBeGreaterThan(0);
  });

  it("currentUser is defined", () => {
    expect(currentUser).toBeDefined();
    expect(currentUser.id).toBeTruthy();
  });
});

// ─── No duplicate IDs ───

describe("no duplicate IDs", () => {
  function checkUniqueIds(items: { id: string }[], _label: string) {
    const ids = items.map((i) => i.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  }

  it("users have unique IDs", () => {
    checkUniqueIds(users, "users");
  });

  it("deals have unique IDs", () => {
    checkUniqueIds(deals, "deals");
  });

  it("content have unique IDs", () => {
    checkUniqueIds(content, "content");
  });

  it("shareEvents have unique IDs", () => {
    checkUniqueIds(shareEvents, "shareEvents");
  });

  it("engagementEvents have unique IDs", () => {
    checkUniqueIds(engagementEvents, "engagementEvents");
  });

  it("contentRequests have unique IDs", () => {
    checkUniqueIds(contentRequests, "contentRequests");
  });

  it("notifications have unique IDs", () => {
    checkUniqueIds(notifications, "notifications");
  });
});

// ─── Referential integrity ───

describe("referential integrity", () => {
  const userIds = new Set(users.map((u) => u.id));
  const contentIds = new Set(content.map((c) => c.id));
  const dealIds = new Set(deals.map((d) => d.id));
  const shareIds = new Set(shareEvents.map((s) => s.id));

  // Deal owner IDs reference valid users
  it("all deal ownerIds exist in users", () => {
    for (const deal of deals) {
      expect(userIds.has(deal.ownerId)).toBe(true);
    }
  });

  // Content uploader IDs reference valid users
  it("all content uploaderIds exist in users", () => {
    for (const c of content) {
      expect(userIds.has(c.uploaderId)).toBe(true);
    }
  });

  // ShareEvent references
  it("all shareEvent contentIds exist in content", () => {
    for (const s of shareEvents) {
      expect(contentIds.has(s.contentId)).toBe(true);
    }
  });

  it("all shareEvent dealIds exist in deals", () => {
    for (const s of shareEvents) {
      expect(dealIds.has(s.dealId)).toBe(true);
    }
  });

  it("all shareEvent repIds exist in users", () => {
    for (const s of shareEvents) {
      expect(userIds.has(s.repId)).toBe(true);
    }
  });

  // ContentRequest references
  it("all contentRequest dealIds exist in deals", () => {
    for (const r of contentRequests) {
      expect(dealIds.has(r.dealId)).toBe(true);
    }
  });

  it("all contentRequest requesterIds exist in users", () => {
    for (const r of contentRequests) {
      expect(userIds.has(r.requesterId)).toBe(true);
    }
  });

  it("all contentRequest assigneeIds exist in users", () => {
    for (const r of contentRequests) {
      if (r.assigneeId) {
        expect(userIds.has(r.assigneeId)).toBe(true);
      }
    }
  });

  it("all contentRequest deliveredContentIds exist in content", () => {
    for (const r of contentRequests) {
      if (r.deliveredContentId) {
        expect(contentIds.has(r.deliveredContentId)).toBe(true);
      }
    }
  });

  // EngagementEvent shareIds reference valid shares
  it("all engagementEvent shareIds exist in shareEvents", () => {
    for (const e of engagementEvents) {
      expect(shareIds.has(e.shareId)).toBe(true);
    }
  });

  // Notification userIds reference valid users
  it("all notification userIds exist in users", () => {
    for (const n of notifications) {
      expect(userIds.has(n.userId)).toBe(true);
    }
  });

  // User managerIds reference valid users
  it("all user managerIds exist in users", () => {
    for (const u of users) {
      if (u.managerId) {
        expect(userIds.has(u.managerId)).toBe(true);
      }
    }
  });
});
