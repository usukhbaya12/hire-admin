"use client";

import React from "react";
import Menu from "@/components/Menu";
import Announce from "@/components/Announce";

export default function AnnouncePage() {
  return (
    <>
      <div className="flex">
        <div className="fixed">
          <Menu />
        </div>
        <div className="flex-grow ml-[220px]">
          <Announce />
        </div>
      </div>
    </>
  );
}
