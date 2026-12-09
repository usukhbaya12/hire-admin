"use client";

import React, { useEffect, useState } from "react";
import { Table, Tag, Tooltip } from "antd";
import { MoneyBagBoldDuotone } from "solar-icons";
import { supplierStats } from "@/app/api/constant";

export const REVIEW = {
  draft: { label: "Ноорог", color: "default" },
  review: { label: "Хянагдаж буй", color: "processing" },
  approved: { label: "Батлагдсан", color: "green" },
  rejected: { label: "Буцаагдсан", color: "red" },
};
const mnt = (v) => `${Number(v || 0).toLocaleString("mn-MN")}₮`;

// v1.5.0 №7: тест нийлүүлэгчийн самбар — тест бүрийн урилга, тест өгсөн хүн, орлого, ногдох хэсэг.
export default function SupplierDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    supplierStats().then((r) => (r.success ? setData(r.data) : setError(r.message || "Ачаалж чадсангүй.")));
  }, []);

  const t = data?.total;
  return (
    <div className="px-5 py-6 max-w-6xl">
      <h1 className="text-lg font-extrabold flex items-center gap-2 mb-4">
        <MoneyBagBoldDuotone width={20} /> Нийлүүлэгчийн самбар
      </h1>
      {error && <p role="alert" className="text-red-600 text-sm mb-3">{error}</p>}
      {t && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          {[
            ["Илгээсэн урилга", t.invited],
            ["Тест өгсөн хүн", t.completed],
            ["Нийт борлуулалт", mnt(t.revenue)],
            ["Танд ногдох", mnt(t.supplierAmount)],
          ].map(([k, v]) => (
            <div key={k} className="bg-white rounded-2xl p-4 shadow-sm">
              <div className="text-xs text-slate-500">{k}</div>
              <div className="text-xl font-extrabold mt-1">{v}</div>
            </div>
          ))}
        </div>
      )}
      <Table
        rowKey="id"
        loading={!data && !error}
        dataSource={data?.tests ?? []}
        pagination={false}
        columns={[
          { title: "Тест", dataIndex: "name" },
          {
            title: "Төлөв",
            dataIndex: "reviewStatus",
            render: (s, r) => {
              const m = REVIEW[s] ?? { label: "—", color: "default" };
              return r.reviewNote ? (
                <Tooltip title={r.reviewNote}>
                  <Tag color={m.color}>{m.label} ⓘ</Tag>
                </Tooltip>
              ) : (
                <Tag color={m.color}>{m.label}</Tag>
              );
            },
          },
          { title: "Урилга", dataIndex: "invited", align: "right" },
          { title: "Тест өгсөн", dataIndex: "completed", align: "right" },
          { title: "Борлуулалт", dataIndex: "revenue", align: "right", render: mnt },
          { title: "Хувь", dataIndex: "supplierShare", align: "right", render: (v) => `${v}%` },
          { title: "Танд ногдох", dataIndex: "supplierAmount", align: "right", render: mnt },
        ]}
      />
      <p className="text-xs text-slate-500 mt-3">
        Тоо нь үндсэн (prod) системийн өгөгдөл. Борлуулалт = төлөгдсөн багцын үнэ. Хувийг admin тест батлахдаа тогтооно.
      </p>
    </div>
  );
}
