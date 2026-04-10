"use client";

import { useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import { ToastProvider } from "@/components/ui/Toast";
import SetupScreen from "@/components/SetupScreen";
import { useRootFolder } from "@/hooks/useRootFolder";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isConfigured, isLoading, setRoot } = useRootFolder();
  const [setupComplete, setSetupComplete] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="text-muted text-sm animate-pulse">Loading...</div>
      </div>
    );
  }

  if (!isConfigured && !setupComplete) {
    return (
      <SetupScreen
        onComplete={(rootFolderId) => {
          setRoot(rootFolderId);
          setSetupComplete(true);
          // Force page reload to pick up the new cookie
          window.location.reload();
        }}
      />
    );
  }

  return (
    <ToastProvider>
      <div className="flex min-h-screen bg-bg">
        <Sidebar />
        <main className="flex-1 ml-60 flex flex-col">{children}</main>
      </div>
    </ToastProvider>
  );
}
