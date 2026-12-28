"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Button, Checkbox, ConfigProvider, DatePicker, Input, Popconfirm, Select, Table, Tag, message } from "antd";
import mnMN from "antd/lib/locale/mn_MN";
import dayjs from "dayjs";
import { BellBoldDuotone } from "solar-icons";
import { getAssessments } from "@/app/api/assessment";
import { announceTest, listAnnouncements } from "@/app/api/constant";

const STATUS = { pending: "default", sending: "processing", done: "green", failed: "red", cancelled: "default" };
const ROLES = [
  { label: "Хувь хүн", value: 20 },
  { label: "Байгууллага", value: 30 },
];

// v1.5.0 №5: шинэ тестийн мэдэгдэл (и-мэйл / SMS). Татгалзсан хэрэглэгчид явахгүй (core шүүнэ).
export default function Announce() {
  const [tests, setTests] = useState([]);
  const [f, setF] = useState({ assessmentId: undefined, email: true, sms: false, roles: [20, 30], subject: "", text: "", smsText: "", sendAt: null });
  const [dry, setDry] = useState(null);
  const [busy, setBusy] = useState("");
  const [rows, setRows] = useState([]);
  const [messageApi, contextHolder] = message.useMessage();
  const set = (k) => (v) => {
    setDry(null);
    setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }));
  };
  const body = () => ({ ...f, sendAt: f.sendAt ? f.sendAt.toISOString() : undefined });

  const loadRows = useCallback(async () => {
    const r = await listAnnouncements();
    if (r.success) setRows(r.data ?? []);
  }, []);

  useEffect(() => {
    getAssessments({ limit: 500 }).then((r) => {
      const d = r?.data;
      // Мөр бүр { data: { id, name } } хэлбэртэй (Payment.js-тэй ижил) — шууд a.name уншвал сонголт хоосон болж байсан (12-25).
      setTests((Array.isArray(d) ? d : d?.data ?? []).map((x) => x?.data ?? x).map((a) => ({ label: a.name, value: a.id })));
    });
    loadRows();
  }, [loadRows]);

  const check = async () => {
    setBusy("dry");
    const r = await announceTest({ ...body(), dryRun: true });
    setBusy("");
    if (!r.success) return messageApi.error(r.message || "Алдаа гарлаа");
    setDry(r.data);
  };
  const send = async () => {
    setBusy("send");
    const r = await announceTest(body());
    setBusy("");
    if (!r.success) return messageApi.error(r.message || "Алдаа гарлаа");
    messageApi.success(`Товлогдлоо: ${dayjs(r.data.sendAt).format("MM/DD HH:mm")}. Нэг минутын дотор илгээж эхэлнэ.`);
    setDry(null);
    loadRows();
  };

  const n = dry ? dry.recipients.email + dry.recipients.sms : 0;

  return (
    <ConfigProvider locale={mnMN}>
      {contextHolder}
      <div className="px-5 py-6 max-w-5xl">
        <h1 className="text-lg font-extrabold flex items-center gap-2 mb-4">
          <BellBoldDuotone width={20} /> Шинэ тестийн мэдэгдэл
        </h1>
        <div className="grid gap-3 bg-white rounded-2xl p-5 shadow-sm">
          <label className="grid gap-1">
            <span className="text-sm font-semibold">Тест</span>
            <Select showSearch optionFilterProp="label" options={tests} value={f.assessmentId} onChange={set("assessmentId")} placeholder="Тест сонгох" />
          </label>
          <div className="flex flex-wrap gap-6">
            <div className="grid gap-1">
              <span className="text-sm font-semibold">Суваг</span>
              <div>
                <Checkbox checked={f.email} onChange={(e) => set("email")(e.target.checked)}>И-мэйл</Checkbox>
                <Checkbox checked={f.sms} onChange={(e) => set("sms")(e.target.checked)}>SMS</Checkbox>
              </div>
            </div>
            <div className="grid gap-1">
              <span className="text-sm font-semibold">Хүлээн авагч</span>
              <Checkbox.Group options={ROLES} value={f.roles} onChange={set("roles")} />
            </div>
            <label className="grid gap-1">
              <span className="text-sm font-semibold">Илгээх цаг (хоосон бол одоо)</span>
              <DatePicker showTime={{ format: "HH:mm" }} format="YYYY-MM-DD HH:mm" value={f.sendAt} onChange={set("sendAt")} disabledDate={(d) => d && d.isBefore(dayjs(), "day")} />
            </label>
          </div>
          {f.email && (
            <>
              <label className="grid gap-1">
                <span className="text-sm font-semibold">И-мэйлийн гарчиг</span>
                <Input value={f.subject} onChange={set("subject")} maxLength={150} placeholder="Хоосон бол: Шинэ тест: <тестийн нэр>" />
              </label>
              <label className="grid gap-1">
                <span className="text-sm font-semibold">И-мэйлийн текст</span>
                <Input.TextArea value={f.text} onChange={set("text")} maxLength={2000} rows={4} placeholder="Хоосон бол: Hire.mn дээр <тест> тест шинээр нэмэгдлээ." />
              </label>
            </>
          )}
          {f.sms && (
            <label className="grid gap-1">
              <span className="text-sm font-semibold">SMS (кирилл латин болно, 160 тэмдэгт)</span>
              <Input value={f.smsText} onChange={set("smsText")} maxLength={160} showCount placeholder='Хоосон бол: Hire.mn: Shine test "<тест>". <холбоос>' />
            </label>
          )}
          <div className="flex gap-2">
            <Button onClick={check} loading={busy === "dry"} disabled={!f.assessmentId}>
              Шалгах
            </Button>
            <Popconfirm
              title={`${dry?.recipients.email ?? 0} и-мэйл, ${dry?.recipients.sms ?? 0} SMS илгээх үү?`}
              okText="Илгээх"
              cancelText="Болих"
              disabled={!dry || !n}
              onConfirm={send}
            >
              <Button type="primary" loading={busy === "send"} disabled={!dry || !n}>
                {f.sendAt ? "Товлох" : "Илгээх"}
              </Button>
            </Popconfirm>
          </div>
          {dry && (
            <div className="grid gap-2 border-t pt-3" role="status">
              <div className="text-sm">
                Хүлээн авагч: <b>{dry.recipients.email}</b> и-мэйл, <b>{dry.recipients.sms}</b> SMS (татгалзсан, баталгаажаагүй хаяг, буруу утсыг хассан).
              </div>
              {f.email && <iframe title="И-мэйлийн жишээ" srcDoc={dry.preview.html} sandbox="" className="w-full h-64 border rounded-lg" />}
              {dry.preview.sms && <div className="text-sm font-mono bg-slate-50 rounded-lg p-2">{dry.preview.sms}</div>}
            </div>
          )}
        </div>

        <h2 className="text-base font-bold mt-8 mb-3">Сүүлийн мэдэгдлүүд</h2>
        <Table
          rowKey="id"
          size="small"
          dataSource={rows}
          pagination={false}
          columns={[
            { title: "Тест", dataIndex: ["payload", "name"] },
            { title: "Илгээх цаг", dataIndex: "sendAt", render: (v) => dayjs(v).format("YYYY-MM-DD HH:mm") },
            { title: "Суваг", render: (_, r) => [r.payload?.email && "и-мэйл", r.payload?.sms && "SMS"].filter(Boolean).join(", ") },
            { title: "Төлөв", dataIndex: "status", render: (s) => <Tag color={STATUS[s]}>{s}</Tag> },
            {
              title: "Үр дүн",
              dataIndex: "result",
              render: (r) => (r ? (r.error ? r.error : `${r.email} и-мэйл, ${r.sms} SMS${r.failed ? `, ${r.failed} алдаа` : ""}`) : "-"),
            },
          ]}
        />
      </div>
    </ConfigProvider>
  );
}
