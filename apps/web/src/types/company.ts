export type CompanyProfile = {
  workspaceId: string;
  legalName: string;
  taxId: string;
  sector: string;
  size: string;
  website: string;
  phone: string;
  address: string;
  city: string;
  state?: string;
  country: string;
  countryCode?: string;
  language?: string;
  description: string;
  configured: boolean;
  stats?: {
    members: number;
    departments: number;
    departmentsWithHead: number;
    announcements: number;
  };
};

export type Department = {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
  headUserId: string | null;
  headName?: string | null;
  headJobTitle?: string | null;
  color: string;
  memberCount?: number;
};

export type Member = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  jobTitle: string;
  departmentId: string | null;
  departmentName: string | null;
  departmentColor: string | null;
  phone: string;
  location: string;
  startDate: string | null;
  managerUserId: string | null;
  managerName: string | null;
  employmentType: string;
  notes: string;
};

export type Invite = {
  id: string;
  email: string;
  role: string;
  status: string;
  name?: string;
  departmentId?: string | null;
  jobTitle?: string;
};

export type Announcement = {
  id: string;
  workspaceId: string;
  title: string;
  body: string;
  authorUserId: string;
  audience: string;
  pinned: boolean;
  createdAt: string;
  authorName?: string;
  authorRole?: string;
  authorJobTitle?: string;
  audienceName?: string | null;
  commentCount?: number;
  canManage?: boolean;
};

export type AnnouncementComment = {
  id: string;
  announcementId: string;
  userId: string;
  body: string;
  createdAt: string;
  userName?: string;
  userJobTitle?: string;
};

export const ROLE_OPTIONS = [
  { value: "ADMIN", labelKey: "company.role.admin" },
  { value: "MANAGER", labelKey: "company.role.manager" },
  { value: "MEMBER", labelKey: "company.role.member" },
  { value: "GUEST", labelKey: "company.role.guest" },
] as const;

export const EMPLOYMENT_OPTIONS = [
  { value: "FULL_TIME", labelKey: "company.employment.fullTime" },
  { value: "PART_TIME", labelKey: "company.employment.partTime" },
  { value: "CONTRACT", labelKey: "company.employment.contract" },
  { value: "INTERN", labelKey: "company.employment.intern" },
] as const;

export const DEPT_COLORS = ["#2f6bff", "#8b5cf6", "#10b981", "#f59e0b", "#ec4899", "#06b6d4", "#ef4444", "#64748b"];
