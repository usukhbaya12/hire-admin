"use client";

import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import {
  Button,
  ConfigProvider,
  DatePicker,
  Form,
  InputNumber,
  Modal,
  Popconfirm,
  Radio,
  Select,
  Table,
  Tag,
  message,
} from "antd";
import mnMN from "antd/lib/locale/mn_MN";
import dayjs from "dayjs";
import { TicketBoldDuotone } from "solar-icons";
import {
  cancelCoupon,
  createCoupon,
  getUsers,
  listCoupons,
  listDrafts,
  mailCoupon,
} from "@/app/api/constant";
import { getAssessmentsNew } from "@/app/api/assessment";
import { customLocale } from "@/utils/values";

const STATUS = {
  active: { color: "green", label: "Идэвхтэй" },
  used: { color: "default", label: "Дууссан" },
  expired: { color: "orange", label: "Хугацаа дууссан" },
  cancelled: { color: "red", label: "Цуцалсан" },
};

const ownerName = (u) =>
  u.organizationName ||
  [u.lastname, u.firstname].filter(Boolean).join(" ") ||
  u.email ||
  `#${u.id}`;

const OWNER_PAGE = 50;

const Coupons = () => {
  const [form] = Form.useForm();
  const [messageApi, contextHolder] = message.useMessage();
  const [coupons, setCoupons] = useState([]);
  const [tests, setTests] = useState([]);
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  // Мэйл илгээх цонх: { id, email }
  const [mail, setMail] = useState(null);
  const [drafts, setDrafts] = useState([]);
  const [draft, setDraft] = useState();
  const searchTimer = useRef(null);
  const searchSeq = useRef(0);
  // Сүүлийн хайлт { role, q, page, more }; ачаалж байхад more байхгүй → давхар татахгүй.
  const ownerQuery = useRef({});
  const ownerEmail = useRef();
  const [ownersLoading, setOwnersLoading] = useState(false);

  const role = Form.useWatch("role", form) ?? 30;
  const shared = Form.useWatch("shared", form) ?? false;
  const selected = Form.useWatch("tests", form) ?? [];

  const fetchCoupons = async () => {
    setLoading(true);
    const res = await listCoupons();
    if (res.success) setCoupons(res.data);
    else messageApi.error(res.message || "Өгөгдөл татахад алдаа гарлаа.");
    setLoading(false);
  };

  const loadOwners = async (query) => {
    const seq = ++searchSeq.current;
    ownerQuery.current = query;
    setOwnersLoading(true);
    const res = await getUsers({ ...query, limit: OWNER_PAGE });
    if (seq !== searchSeq.current) return;
    setOwnersLoading(false);
    if (!res.success) {
      messageApi.error(res.message || "Жагсаалт татахад алдаа гарлаа.");
      return;
    }
    const rows = res.data?.data ?? [];
    ownerQuery.current = { ...query, more: rows.length === OWNER_PAGE };
    setOwners((prev) => (query.page === 1 ? rows : [...prev, ...rows]));
  };

  const searchOwners = (role, text = "") => loadOwners({ role, q: text.trim(), page: 1 });

  const onOwnerScroll = ({ target: t }) => {
    const { more, ...query } = ownerQuery.current;
    if (more && t.scrollTop + t.clientHeight >= t.scrollHeight - 100)
      loadOwners({ ...query, page: query.page + 1 });
  };

  useEffect(() => {
    fetchCoupons();
    getAssessmentsNew({ limit: 500, sortBy: "createdAt" }).then((res) =>
      setTests((res.data?.data ?? []).filter((t) => t.status !== 20)),
    );
    return () => clearTimeout(searchTimer.current);
  }, []);

  const openModal = () => {
    form.resetFields();
    setOpen(true);
    searchOwners(30);
  };

  const submit = async (v) => {
    setSaving(true);
    const res = await createCoupon({
      owner: v.owner,
      items: v.tests.map((id) => ({
        assessment: id,
        ...(v.shared ? {} : { count: v.counts[id] }),
      })),
      total: v.shared ? v.total : null,
      expiresAt: v.expiresAt ? v.expiresAt.endOf("day").toISOString() : null,
    });
    setSaving(false);
    if (!res.success) {
      messageApi.error(res.message || "Купон үүсгэхэд алдаа гарлаа.");
      return;
    }
    messageApi.success("Купон олголоо.");
    setOpen(false);
    fetchCoupons();
    openMail(res.data.id, ownerEmail.current);
  };

  const openMail = async (id, email) => {
    setDraft(undefined);
    setMail({ id, email });
    const res = await listDrafts();
    setDrafts((res.data?.drafts ?? []).filter((d) => d.type === "couponEmail"));
  };

  const sendMail = async () => {
    setSaving(true);
    const res = await mailCoupon(mail.id, draft);
    setSaving(false);
    if (!res.success) {
      messageApi.error(res.message || "Мэйл илгээхэд алдаа гарлаа.");
      return;
    }
    messageApi.success(`${res.data.email} хаяг руу мэйл илгээлээ.`);
    setMail(null);
  };

  const cancel = async (id) => {
    const res = await cancelCoupon(id);
    if (!res.success) messageApi.error(res.message || "Алдаа гарлаа.");
    fetchCoupons();
  };

  const testName = (id) => tests.find((t) => t.id === id)?.name ?? `#${id}`;

  const columns = [
    { title: "№", dataIndex: "id", width: 70 },
    {
      title: "Эзэмшигч",
      dataIndex: "owner",
      render: (u) => (
        <div className="leading-4">
          <div className="font-bold">{ownerName(u)}</div>
          <div className="text-gray-700 text-sm">{u.email}</div>
        </div>
      ),
    },
    {
      title: "Тест (ашигласан / олгосон)",
      dataIndex: "items",
      render: (items, c) => (
        <div>
          {items.map((i) => (
            <div key={i.assessment}>
              {i.assessment} · {i.name}:{" "}
              <b>{c.total != null ? i.used : `${i.used} / ${i.limit}`}</b>
            </div>
          ))}
          {c.total != null && (
            <div className="text-main font-semibold">
              Нийт: {items.reduce((s, i) => s + i.used, 0)} / {c.total}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Дуусах хугацаа",
      dataIndex: "expiresAt",
      render: (d) => (d ? dayjs(d).format("YYYY-MM-DD HH:mm") : "Хугацаагүй"),
    },
    {
      title: "Төлөв",
      dataIndex: "status",
      filters: Object.entries(STATUS).map(([value, s]) => ({ value, text: s.label })),
      onFilter: (value, c) => c.status === value,
      render: (s) => <Tag color={STATUS[s].color}>{STATUS[s].label}</Tag>,
    },
    {
      title: "Олгосон",
      dataIndex: "createdAt",
      render: (d) => dayjs(d).format("YYYY-MM-DD"),
    },
    {
      title: "",
      key: "action",
      render: (_, c) =>
        c.status === "active" && (
          <div className="flex gap-2">
          <Button size="small" onClick={() => openMail(c.id, c.owner.email)}>
            Мэйл илгээх
          </Button>
          <Popconfirm
            title="Купоныг цуцлах уу?"
            description="Аль хэдийн ашигласан эрх хэвээр үлдэнэ."
            okText="Цуцлах"
            cancelText="Болих"
            onConfirm={() => cancel(c.id)}
          >
            <Button danger size="small">
              Цуцлах
            </Button>
          </Popconfirm>
          </div>
        ),
    },
  ];

  return (
    <ConfigProvider locale={mnMN}>
      {contextHolder}
      <div className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="text-base font-bold flex items-center gap-2">
            <TicketBoldDuotone className="text-main" />
            Купон
          </div>
          <Button className="the-btn" onClick={openModal}>
            Купон олгох
          </Button>
        </div>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={coupons}
          loading={loading}
          locale={customLocale}
          pagination={{ size: "small", showSizeChanger: true }}
        />
      </div>

      <Modal
        title="Купоны мэйл илгээх"
        open={!!mail}
        onCancel={() => setMail(null)}
        onOk={sendMail}
        okText="Илгээх"
        cancelText="Болих"
        confirmLoading={saving}
      >
        <p className="mb-3">
          <b>{mail?.email}</b> хаяг руу купоны хуудасны холбоостой мэйл илгээнэ.
        </p>
        <Select
          className="w-full"
          allowClear
          aria-label="Мэйлийн загвар"
          value={draft}
          onChange={setDraft}
          placeholder={`Анхдагч: ${drafts.find((d) => d.active)?.name ?? "үндсэн текст"}`}
          options={drafts.map((d) => ({ value: d.id, label: d.name }))}
        />
        <div className="text-xs text-gray-500 mt-2">
          Загварыг{" "}
          <Link href="/templates" className="text-main underline">
            Мэйлийн загвар
          </Link>{" "}
          цэснээс засаж, шинээр нэмнэ.
        </div>
      </Modal>

      <Modal
        title="Купон олгох"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        okText="Олгох"
        cancelText="Болих"
        confirmLoading={saving}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={submit}
          initialValues={{ role: 30, shared: false }}
        >
          <Form.Item name="role" label="Хэнд олгох">
            <Radio.Group
              onChange={(e) => {
                form.setFieldValue("owner", undefined);
                setOwners([]);
                searchOwners(e.target.value);
              }}
              options={[
                { value: 30, label: "Байгууллага" },
                { value: 20, label: "Хэрэглэгч" },
              ]}
            />
          </Form.Item>
          <Form.Item
            name="owner"
            label={role === 30 ? "Байгууллага" : "Хэрэглэгч"}
            rules={[{ required: true, message: "Эзэмшигчийг сонгоно уу." }]}
          >
            <Select
              showSearch
              filterOption={false}
              placeholder="Нэр, и-мэйл, утсаар хайх"
              loading={ownersLoading}
              notFoundContent={ownersLoading ? "Ачаалж байна…" : "Олдсонгүй"}
              onPopupScroll={onOwnerScroll}
              onChange={(_, option) => {
                ownerEmail.current = option?.email;
              }}
              onSearch={(text) => {
                clearTimeout(searchTimer.current);
                searchTimer.current = setTimeout(() => searchOwners(role, text), 400);
              }}
              options={owners.map((u) => ({
                value: u.id,
                label: `${ownerName(u)} (${u.email})`,
                email: u.email,
              }))}
            />
          </Form.Item>
          <Form.Item
            name="tests"
            label="Тест"
            rules={[{ required: true, message: "Тест сонгоно уу." }]}
          >
            <Select
              mode="multiple"
              optionFilterProp="label"
              placeholder="ID эсвэл нэрээр хайх"
              options={tests.map((t) => ({ value: t.id, label: `${t.id} · ${t.name}` }))}
            />
          </Form.Item>
          <Form.Item name="shared" label="Тоо">
            <Radio.Group
              options={[
                { value: false, label: "Тест тус бүрээс" },
                { value: true, label: "Бүх тестээс нийт" },
              ]}
            />
          </Form.Item>
          {shared ? (
            <Form.Item
              name="total"
              label="Нийт эрхийн тоо"
              rules={[{ required: true, message: "Тоог оруулна уу." }]}
            >
              <InputNumber min={1} max={100000} precision={0} className="w-full" />
            </Form.Item>
          ) : (
            selected.map((id) => (
              <Form.Item
                key={id}
                name={["counts", id]}
                label={`${id} · ${testName(id)}`}
                rules={[{ required: true, message: "Тоог оруулна уу." }]}
              >
                <InputNumber min={1} max={100000} precision={0} className="w-full" />
              </Form.Item>
            ))
          )}
          <Form.Item
            name="expiresAt"
            label="Дуусах өдөр"
            extra="Хоосон орхивол хугацаагүй. Сонгосон өдрийн эцэс хүртэл хүчинтэй."
          >
            <DatePicker
              className="w-full"
              disabledDate={(d) => d.isBefore(dayjs().startOf("day"))}
            />
          </Form.Item>
        </Form>
      </Modal>
    </ConfigProvider>
  );
};

export default Coupons;
