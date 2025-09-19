"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Dashboard } from "@/components/dashboard";
import { TooltipProvider } from "@/components/ui/tooltip";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to playground by default
    router.replace('/playground');
  }, [router]);

  return (
    <div suppressHydrationWarning>
      <TooltipProvider>
        <Dashboard />
      </TooltipProvider>
    </div>
  );
}