"use client";

import React from "react";
import Menu from "@/components/Menu";
import Coupons from "@/components/Coupons";

export default function CouponsPage() {
  return (
    <>
      <div className="flex">
        <div className="fixed">
          <Menu />
        </div>
        <div className="flex-grow ml-[220px]">
          <Coupons />
        </div>
      </div>
    </>
  );
}
