"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Menu from "@/components/Menu";
import AuditLog from "@/components/AuditLog";

// Зөвхөн super admin. Жинхэнэ хаалт core `/audit-log` (403) + middleware.js.
export default function AuditPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const isSuper = session?.user?.role === 10;

  useEffect(() => {
    if (status === "authenticated" && !isSuper) router.replace("/");
  }, [status, isSuper, router]);

  return (
    <div className="flex">
      <div className="fixed">
        <Menu />
      </div>
      <div className="flex-grow ml-[220px]">{isSuper ? <AuditLog /> : null}</div>
    </div>
  );
}
