"use client";

import { DashboardProfileSettings } from "@/components/dashboard/DashboardProfileSettings";

export default function AdminProfilePage() {
  return (
    <DashboardProfileSettings
      eyebrow="Admin"
      heading="Admin Profile"
      roleLabel="Admin"
    />
  );
}
