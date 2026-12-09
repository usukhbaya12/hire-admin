"use client";

import React from "react";
import Menu from "@/components/Menu";
import SupplierDashboard from "@/components/SupplierDashboard";

export default function SupplierPage() {
  return (
    <>
      <div className="flex">
        <div className="fixed">
          <Menu />
        </div>
        <div className="flex-grow ml-[220px]">
          <SupplierDashboard />
        </div>
      </div>
    </>
  );
}
