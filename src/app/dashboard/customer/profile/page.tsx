"use client";

import { DashboardProfileSettings } from "@/components/dashboard/DashboardProfileSettings";

export default function CustomerProfilePage() {
  return (
    <DashboardProfileSettings
      eyebrow="Customer"
      heading="Customer Profile"
      roleLabel="Customer"
    />
  );
}
