"use client";

import { Card, CardContent } from "@/components/ui/card";
import { useDashboardStore } from "@/store/dashboardStore";

export default function HomePage() {
  const title = useDashboardStore((state) => state.title);

  return (
    <main className="min-h-screen flex items-center justify-center">
      <Card className="w-100">
        <CardContent className="p-6">
          <h1 className="text-3xl font-bold">
            {title}
          </h1>
        </CardContent>
      </Card>
    </main>
  );
}