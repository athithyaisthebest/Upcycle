import type { RoleSlug } from "@/types/database";

export const STAFF_ROLES: RoleSlug[] = [
  "super_admin",
  "school_admin",
  "inventory_operator",
  "verification_operator",
  "pos_operator",
];

export const ADMIN_ROLES: RoleSlug[] = ["super_admin", "school_admin"];

export function isStaffRole(roles: RoleSlug[] = []): boolean {
  return roles.some((r) => STAFF_ROLES.includes(r));
}

export function isAdminRole(roles: RoleSlug[] = []): boolean {
  return roles.some((r) => ADMIN_ROLES.includes(r));
}

export function canVerifyRole(roles: RoleSlug[] = []): boolean {
  return roles.some((r) =>
    ["super_admin", "school_admin", "verification_operator", "inventory_operator"].includes(r)
  );
}

export function canOperatePOSRole(roles: RoleSlug[] = []): boolean {
  return roles.some((r) => ["super_admin", "school_admin", "pos_operator"].includes(r));
}

export const ROLE_LABELS: Record<RoleSlug, string> = {
  super_admin: "Super Administrator",
  school_admin: "School Administrator",
  inventory_operator: "Inventory Operator",
  verification_operator: "Verification Operator",
  pos_operator: "Physical Sales Operator",
  seller: "Student Seller",
  buyer: "Student Buyer",
  guardian: "Guardian",
};
