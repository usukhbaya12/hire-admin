"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Button, Input, InputNumber, Popconfirm, Select, Table, Tag, Tooltip } from "antd";
import { MoneyBagBoldDuotone } from "solar-icons";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  addSupplierPayout,
  closeSupplierMonth,
  removeSupplierPayout,
  reopenSupplierMonth,
  supplierLedger,
  supplierList,
  supplierStats,
} from "@/app/api/constant";

export const REVIEW = {
  draft: { label: "Ноорог", color: "default" },
  review: { label: "Хянагдаж буй", color: "processing" },
  approved: { label: "Батлагдсан", color: "green" },
  rejected: { label: "Буцаагдсан", color: "red" },
};
const mnt = (v) => `${Number(v || 0).toLocaleString("mn-MN")}₮`;
const pad = (n) => String(n).padStart(2, "0");
const prevMonth = () => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

function Cards({ items }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
      {items.map(([k, v]) => (
        <div key={k} className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="text-xs text-slate-500">{k}</div>
          <div className="text-xl font-extrabold mt-1">{v}</div>
        </div>
      ))}
    </div>
  );
}

// v1.5.0 №7: тест нийлүүлэгчийн самбар — тест бүрийн урилга, тест өгсөн хүн, орлого, ногдох хэсэг,
// мөн тооцоо: сарын дүн (хаасан бол хадгалсан), шилжүүлэг (зарлага), үлдэгдэл.
// Нийлүүлэгч зөвхөн өөрийнхийгөө харна; admin нийлүүлэгч сонгож, сар хааж, шилжүүлэг бүртгэнэ.
export default function SupplierDashboard() {
  const { data: session } = useSession();
  const isSupplier = session?.user?.role === 60;
  const isAdmin = session?.user && !isSupplier;
  const [suppliers, setSuppliers] = useState([]);
  const [supplier, setSupplier] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [month, setMonth] = useState(prevMonth);
  const [ledger, setLedger] = useState(null);
  const [payout, setPayout] = useState({ amount: null, paidAt: today(), note: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    supplierList().then((r) => (r.success ? setSuppliers(r.data ?? []) : setError(r.message || "Нийлүүлэгчдийг ачаалж чадсангүй.")));
  }, [isAdmin]);

  const target = isSupplier ? undefined : supplier;
  const ready = isSupplier || (isAdmin && supplier);

  useEffect(() => {
    if (!ready) return;
    setData(null);
    supplierStats(target).then((r) => (r.success ? setData(r.data) : setError(r.message || "Ачаалж чадсангүй.")));
  }, [ready, target]);

  const loadLedger = useCallback(() => {
    if (!ready || !/^\d{4}-\d{2}$/.test(month)) return;
    supplierLedger(month, target).then((r) => (r.success ? setLedger(r.data) : toast.error(r.message || "Тооцоо ачаалж чадсангүй.")));
  }, [ready, month, target]);
  useEffect(loadLedger, [loadLedger]);

  const run = async (fn, ok) => {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (!r.success) {
      toast.error(r.message || "Алдаа гарлаа.");
      return false;
    }
    toast.success(ok);
    loadLedger();
    return true;
  };

  const t = data?.total;
  const b = ledger?.balance;
  return (
    <div className="px-5 py-6 max-w-6xl">
      <h1 className="text-lg font-extrabold flex items-center gap-2 mb-4">
        <MoneyBagBoldDuotone width={20} /> {isSupplier ? "Нийлүүлэгчийн самбар" : "Нийлүүлэгчийн тооцоо"}
      </h1>
      {error && <p role="alert" className="text-red-600 text-sm mb-3">{error}</p>}
      {isAdmin && (
        <div className="mb-5">
          <label className="text-xs text-slate-500 block mb-1" htmlFor="supplier-select">
            Нийлүүлэгч
          </label>
          <Select
            id="supplier-select"
            className="w-96"
            showSearch
            optionFilterProp="label"
            placeholder="Нийлүүлэгч сонгох"
            value={supplier}
            onChange={setSupplier}
            options={suppliers.map((s) => ({
              value: s.id,
              label: `${[s.lastname, s.firstname].filter(Boolean).join(" ") || "—"} (${s.email})`,
            }))}
          />
        </div>
      )}
      {!ready ? null : (
        <>
          {t && (
            <Cards
              items={[
                ["Илгээсэн урилга", t.invited],
                ["Тест өгсөн хүн", t.completed],
                ["Нийт борлуулалт", mnt(t.revenue)],
                [isSupplier ? "Танд ногдох" : "Нийлүүлэгчид ногдох", mnt(t.supplierAmount)],
              ]}
            />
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
              { title: "Ногдох", dataIndex: "supplierAmount", align: "right", render: mnt },
            ]}
          />
          <p className="text-xs text-slate-500 mt-3">
            Тоо нь үндсэн (prod) системийн өгөгдөл. Борлуулалт = төлөгдсөн багцын үнэ. Хувийг admin тест батлахдаа тогтооно.
          </p>

          <h2 className="text-base font-extrabold mt-8 mb-3">Тооцоо</h2>
          {b && (
            <Cards
              items={[
                ["Хаасан саруудын нийт ногдох", mnt(b.earned)],
                ["Шилжүүлсэн", mnt(b.paid)],
                ["Үлдэгдэл (төлөх)", mnt(b.due)],
              ]}
            />
          )}
          <div className="flex flex-wrap items-end gap-3 mb-3">
            <div>
              <label className="text-xs text-slate-500 block mb-1" htmlFor="ledger-month">
                Сар
              </label>
              <Input id="ledger-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-44" />
            </div>
            {ledger?.closed ? (
              <Tag color="green">Хаасан · {String(ledger.closed.closedAt).slice(0, 10)}</Tag>
            ) : (
              <Tag>Урьдчилсан — сар хаагдаагүй (одоогийн хувиар)</Tag>
            )}
            {isAdmin && ledger && !ledger.closed && (
              <Popconfirm
                title={`${month}-ийг хаах уу?`}
                description="Хаасны дараа энэ сарын дүн, хувь өөрчлөгдөхгүй."
                okText="Хаах"
                cancelText="Болих"
                onConfirm={() => run(() => closeSupplierMonth(supplier, month), `${month} хаагдлаа.`)}
              >
                <Button type="primary" loading={busy}>
                  Сарыг хаах
                </Button>
              </Popconfirm>
            )}
            {isAdmin && ledger?.closed && (
              <Popconfirm
                title={`${month}-ийг дахин нээх үү?`}
                description="Хадгалсан дүн устаж, одоогийн хувиар дахин бодогдоно. Дараа нь дахин хаана."
                okText="Нээх"
                cancelText="Болих"
                onConfirm={() => run(() => reopenSupplierMonth(supplier, month), `${month} дахин нээгдлээ.`)}
              >
                <Button loading={busy}>Сарыг дахин нээх</Button>
              </Popconfirm>
            )}
          </div>
          <Table
            rowKey="assessmentId"
            dataSource={ledger?.lines ?? []}
            loading={!ledger}
            pagination={false}
            locale={{ emptyText: "Энэ сард борлуулалт алга." }}
            columns={[
              { title: "Тест", dataIndex: "name" },
              { title: "Борлуулалт", dataIndex: "revenue", align: "right", render: mnt },
              { title: "Хувь", dataIndex: "share", align: "right", render: (v) => `${v}%` },
              { title: "Ногдох", dataIndex: "amount", align: "right", render: mnt },
            ]}
            summary={() =>
              ledger?.lines?.length ? (
                <Table.Summary.Row>
                  <Table.Summary.Cell index={0}>Нийт</Table.Summary.Cell>
                  <Table.Summary.Cell index={1} align="right">{mnt(ledger.total.revenue)}</Table.Summary.Cell>
                  <Table.Summary.Cell index={2} />
                  <Table.Summary.Cell index={3} align="right">{mnt(ledger.total.amount)}</Table.Summary.Cell>
                </Table.Summary.Row>
              ) : null
            }
          />

          <div className="grid md:grid-cols-2 gap-6 mt-6">
            <div>
              <h3 className="text-sm font-bold mb-2">Шилжүүлэг (зарлага)</h3>
              {isAdmin && (
                <form
                  className="flex flex-wrap gap-2 mb-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(() => addSupplierPayout(supplier, payout), "Шилжүүлэг бүртгэгдлээ.").then(
                      (ok) => ok && setPayout({ amount: null, paidAt: today(), note: "" }),
                    );
                  }}
                >
                  <InputNumber
                    aria-label="Дүн"
                    placeholder="Дүн ₮"
                    min={1}
                    precision={0}
                    value={payout.amount}
                    onChange={(v) => setPayout((p) => ({ ...p, amount: v }))}
                    className="w-36"
                  />
                  <Input
                    aria-label="Огноо"
                    type="date"
                    value={payout.paidAt}
                    onChange={(e) => setPayout((p) => ({ ...p, paidAt: e.target.value }))}
                    className="w-40"
                  />
                  <Input
                    aria-label="Тэмдэглэл"
                    placeholder="Тэмдэглэл"
                    maxLength={500}
                    value={payout.note}
                    onChange={(e) => setPayout((p) => ({ ...p, note: e.target.value }))}
                    className="w-48"
                  />
                  <Button htmlType="submit" loading={busy} disabled={!payout.amount}>
                    Бүртгэх
                  </Button>
                </form>
              )}
              <Table
                rowKey="id"
                size="small"
                dataSource={ledger?.payouts ?? []}
                pagination={false}
                locale={{ emptyText: "Шилжүүлэг алга." }}
                columns={[
                  { title: "Огноо", dataIndex: "paidAt" },
                  { title: "Дүн", dataIndex: "amount", align: "right", render: mnt },
                  { title: "Тэмдэглэл", dataIndex: "note" },
                  ...(isAdmin
                    ? [
                        {
                          title: "",
                          key: "x",
                          render: (_, r) => (
                            <Popconfirm
                              title="Энэ шилжүүлгийг устгах уу?"
                              okText="Устгах"
                              cancelText="Болих"
                              onConfirm={() => run(() => removeSupplierPayout(r.id), "Устгалаа.")}
                            >
                              <Button size="small" danger type="link">
                                Устгах
                              </Button>
                            </Popconfirm>
                          ),
                        },
                      ]
                    : []),
                ]}
              />
            </div>
            <div>
              <h3 className="text-sm font-bold mb-2">Хаасан сарууд</h3>
              <Table
                rowKey="month"
                size="small"
                dataSource={ledger?.months ?? []}
                pagination={false}
                locale={{ emptyText: "Хаасан сар алга." }}
                onRow={(r) => ({ onClick: () => setMonth(r.month), className: "cursor-pointer" })}
                columns={[
                  { title: "Сар", dataIndex: "month" },
                  { title: "Борлуулалт", dataIndex: "revenue", align: "right", render: mnt },
                  { title: "Ногдох", dataIndex: "amount", align: "right", render: mnt },
                ]}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
