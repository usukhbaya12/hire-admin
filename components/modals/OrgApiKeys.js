"use client";

import React, { useEffect, useState } from "react";
import { Alert, Button, Checkbox, Form, Input, Modal, Popconfirm, Table, Tag, Typography, message } from "antd";
import dayjs from "dayjs";
import {
  createOrgApiKey,
  getOrgApiCatalog,
  listOrgApiKeys,
  revokeOrgApiKey,
  updateOrgApiKey,
} from "@/app/api/constant";

const toLines = (a) => (a ?? []).join("\n");
const fromLines = (s) => String(s ?? "").split(/[\s,]+/).map((x) => x.trim()).filter(Boolean);

// v1.5.0 №13: байгууллагын API түлхүүр (super admin). Түлхүүр зөвхөн үүсгэх үед нэг удаа харагдана.
export default function OrgApiKeys({ org, onClose }) {
  const [catalog, setCatalog] = useState({ scopes: {}, fields: {} });
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null); // null = хаалттай, {} = шинэ, row = засах
  const [shown, setShown] = useState(null); // шинэ түлхүүр (нэг л удаа)
  const [form] = Form.useForm();
  const [messageApi, contextHolder] = message.useMessage();

  const load = async () => {
    setLoading(true);
    const r = await listOrgApiKeys(org.id);
    setLoading(false);
    if (r.success) setKeys(r.data ?? []);
    else messageApi.error(r.message || "Алдаа гарлаа");
  };

  useEffect(() => {
    if (!org) return;
    getOrgApiCatalog().then((r) => r.success && setCatalog(r.data));
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org?.id]);

  const openForm = (row) => {
    setEditing(row ?? {});
    form.setFieldsValue({
      name: row?.name ?? "",
      ips: toLines(row?.ips),
      blockedScopes: row?.blockedScopes ?? [],
      blockedFields: row?.blockedFields ?? [],
    });
  };

  const save = async () => {
    const v = await form.validateFields();
    const body = { name: v.name, ips: fromLines(v.ips), blockedScopes: v.blockedScopes, blockedFields: v.blockedFields };
    const r = editing?.id ? await updateOrgApiKey(editing.id, body) : await createOrgApiKey({ ...body, orgId: org.id });
    if (!r.success) return messageApi.error(r.message || "Алдаа гарлаа");
    if (!editing?.id) setShown(r.data.key);
    setEditing(null);
    messageApi.success("Хадгалагдлаа");
    load();
  };

  const revoke = async (id) => {
    const r = await revokeOrgApiKey(id);
    if (!r.success) return messageApi.error(r.message || "Алдаа гарлаа");
    load();
  };

  const columns = [
    { title: "Түлхүүр", dataIndex: "prefix", render: (p, r) => <div><code>hk_{p}_…</code><div className="text-xs text-gray-400">{r.name}</div></div> },
    { title: "IP", dataIndex: "ips", render: (ips) => <span className="text-xs">{(ips ?? []).join(", ")}</span> },
    {
      title: "Хаасан",
      render: (_, r) => (
        <span className="text-xs">{[...(r.blockedScopes ?? []), ...(r.blockedFields ?? [])].join(", ") || "—"}</span>
      ),
    },
    { title: "Сүүлд", dataIndex: "lastUsedAt", render: (d) => (d ? dayjs(d).format("YYYY-MM-DD HH:mm") : "—") },
    {
      title: "",
      render: (_, r) =>
        r.revokedAt ? (
          <Tag>Цуцалсан</Tag>
        ) : (
          <div className="flex gap-1">
            <Button size="small" onClick={() => openForm(r)}>Засах</Button>
            <Popconfirm title="Түлхүүрийг цуцлах уу? Буцаах боломжгүй." okText="Цуцлах" cancelText="Болих" onConfirm={() => revoke(r.id)}>
              <Button size="small" danger>Цуцлах</Button>
            </Popconfirm>
          </div>
        ),
    },
  ];

  return (
    <Modal open={!!org} onCancel={onClose} footer={null} width={900} title={`API түлхүүр: ${org?.organizationName ?? org?.email ?? ""}`}>
      {contextHolder}
      {shown && (
        <Alert
          className="mb-4"
          type="warning"
          closable
          onClose={() => setShown(null)}
          message="Түлхүүрийг одоо хуулж, байгууллагад аюулгүй замаар дамжуулна уу — дахин харагдахгүй."
          description={<Typography.Paragraph copyable={{ text: shown }} className="mb-0!"><code>{shown}</code></Typography.Paragraph>}
        />
      )}
      <div className="flex justify-between mb-2">
        <span className="text-xs text-gray-500">Гарын авлага: api.hire.mn/docs/org-api</span>
        <Button type="primary" size="small" onClick={() => openForm(null)}>Шинэ түлхүүр</Button>
      </div>
      <Table rowKey="id" size="small" loading={loading} dataSource={keys} columns={columns} pagination={false} />

      <Modal
        open={!!editing}
        title={editing?.id ? `Засах: hk_${editing.prefix}_…` : "Шинэ түлхүүр"}
        onCancel={() => setEditing(null)}
        onOk={save}
        okText="Хадгалах"
        cancelText="Болих"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Нэр (жишээ: ERP интеграц)">
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item
            name="ips"
            label="Зөвшөөрөх IP / CIDR (мөр бүрт нэг; бүх IP бол 0.0.0.0/0)"
            rules={[{ required: true, message: "Дор хаяж нэг IP" }]}
          >
            <Input.TextArea rows={3} placeholder={"203.0.113.10\n198.51.100.0/24"} />
          </Form.Item>
          <Form.Item name="blockedScopes" label="Хаах endpoint (scope)">
            <Checkbox.Group className="flex flex-col gap-1" options={Object.entries(catalog.scopes).map(([value, label]) => ({ value, label: `${label} (${value})` }))} />
          </Form.Item>
          <Form.Item name="blockedFields" label="Хаах талбар (хариунаас хасна)">
            <Checkbox.Group className="flex flex-col gap-1" options={Object.entries(catalog.fields).map(([value, label]) => ({ value, label: `${label} (${value})` }))} />
          </Form.Item>
        </Form>
      </Modal>
    </Modal>
  );
}
