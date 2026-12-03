import type { ServicePlan } from "@/types/api";

export type AdminPlan = ServicePlan & {
  isActive: boolean;
  isPublic: boolean;
  _count: { entitlements: number };
};
