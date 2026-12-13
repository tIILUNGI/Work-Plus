import { describe, expect, it } from "vitest";
import { can, canAssignTask } from "../../packages/domain/src/policies/rbac";

describe("RBAC", () => {
  it("allows managers to assign tasks to others", () => {
    expect(can("MANAGER", "task:assign_others")).toBe(true);
    expect(can("OWNER", "task:assign_others")).toBe(true);
    expect(can("ADMIN", "task:assign_others")).toBe(true);
  });

  it("does not allow members/guests to assign tasks to others", () => {
    expect(can("MEMBER", "task:assign_others")).toBe(false);
    expect(can("GUEST", "task:assign_others")).toBe(false);
  });

  it("allows members to self-assign but not assign others", () => {
    expect(canAssignTask({ actorRole: "MEMBER", actorUserId: "u1", targetUserId: "u1" })).toBe(true);
    expect(canAssignTask({ actorRole: "MEMBER", actorUserId: "u1", targetUserId: "u2" })).toBe(false);
  });

  it("allows managers to assign others", () => {
    expect(canAssignTask({ actorRole: "MANAGER", actorUserId: "m1", targetUserId: "u2" })).toBe(true);
  });

  it("enforces project creation rules", () => {
    expect(can("MEMBER", "project:create_personal")).toBe(true);
    expect(can("MEMBER", "project:create_shared")).toBe(false);
    expect(can("MANAGER", "project:create_shared")).toBe(true);
  });
});
