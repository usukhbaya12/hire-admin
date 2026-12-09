"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ConfigProvider, DatePicker, Input, Select, Table, Tag, message } from "antd";
import mnMN from "antd/lib/locale/mn_MN";
import dayjs from "dayjs";
import { NotesBoldDuotone } from "solar-icons";
import { getAuditLogs } from "@/app/api/constant";

const METHOD_COLOR = { POST: "green", PATCH: "blue", PUT: "blue", DELETE: "red", GET: "default" };
const ROLE = { 10: "Супер админ", 40: "Админ", 50: "Тестийн админ" };

// v1.5.0 №3: admin / tester / super admin-ийн өөрчлөлтүүд + тайлан харсан үйлдлүүд (core AuditInterceptor).
export default function AuditLog() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState({ current: 1, pageSize: 20 });
  const [f, setF] = useState({ email: "", method: undefined, path: "", range: [dayjs().subtract(7, "day"), dayjs().add(1, "day")] });
  const [messageApi, contextHolder] = message.useMessage();

  const load = useCallback(async () => {
    setLoading(true);
    const r = await getAuditLogs({
      page: page.current,
      limit: page.pageSize,
      email: f.email.trim(),
      method: f.method,
      path: f.path.trim(),
      startDate: f.range?.[0]?.format("YYYY-MM-DD"),
      endDate: f.range?.[1]?.format("YYYY-MM-DD"),
    });
    setLoading(false);
    if (!r.success) return messageApi.error(r.message || "Алдаа гарлаа");
    setRows(r.data?.data ?? []);
    setTotal(r.data?.count ?? 0);
  }, [page, f, messageApi]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (k) => (v) => {
    setPage((p) => ({ ...p, current: 1 }));
    setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }));
  };

  const columns = [
    { title: "Огноо", dataIndex: "createdAt", width: 160, render: (d) => dayjs(d).format("YYYY-MM-DD HH:mm:ss") },
    { title: "Хэн", dataIndex: "email", render: (e, r) => <div>{e}<div className="text-xs text-gray-400">{ROLE[r.role] ?? r.role}</div></div> },
    { title: "Үйлдэл", dataIndex: "method", width: 90, render: (m) => <Tag color={METHOD_COLOR[m]}>{m}</Tag> },
    { title: "Зам", dataIndex: "path", render: (p) => <code className="text-xs break-all">{p}</code> },
    {
      title: "Төлөв",
      dataIndex: "status",
      width: 120,
      render: (s, r) => <span className={s >= 400 ? "text-red-500" : ""} title={r.error ?? ""}>{s}{r.ms != null ? ` · ${r.ms}ms` : ""}</span>,
    },
  ];

  return (
    <ConfigProvider locale={mnMN}>
      {contextHolder}
      <div className="p-6">
        <div className="text-base font-bold flex items-center gap-2 mb-4">
          <NotesBoldDuotone className="text-main" />
          Үйлдлийн лог
        </div>
        <div className="flex flex-wrap gap-2 mb-4">
          <Input.Search allowClear placeholder="И-мэйл" style={{ width: 220 }} onSearch={set("email")} />
          <Select allowClear placeholder="Үйлдэл" style={{ width: 120 }} value={f.method} onChange={set("method")}
            options={["POST", "PATCH", "PUT", "DELETE", "GET"].map((m) => ({ value: m, label: m }))} />
          <Input.Search allowClear placeholder="Зам (жишээ: /exam)" style={{ width: 240 }} onSearch={set("path")} />
          <DatePicker.RangePicker value={f.range} onChange={set("range")} />
        </div>
        <Table
          rowKey="id"
          size="small"
          loading={loading}
          dataSource={rows}
          columns={columns}
          pagination={{ ...page, total, showSizeChanger: true }}
          onChange={(p) => setPage({ current: p.current, pageSize: p.pageSize })}
          expandable={{
            expandedRowRender: (r) => (
              <pre className="text-xs whitespace-pre-wrap">{JSON.stringify({ route: r.route, ...r.data, error: r.error ?? undefined }, null, 2)}</pre>
            ),
          }}
        />
      </div>
    </ConfigProvider>
  );
}
