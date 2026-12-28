"use server";

import { getAuthToken } from "@/utils/auth";
import { apiInternal as api } from "@/utils/routes";

export const handlePasswordChange = async (data) => {
  try {
    const token = await getAuthToken();
    let res = await fetch(`${api}user/password`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: data,
    }).then((d) => d.json());
    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа.",
    };
  }
};

// purpose: R2 дээр ангилах зориулалт (question, answer-option, assessment, blog, avatar, misc …
// — core src/app/media/media-policy.ts). Өгөөгүй бол core "misc" гэж хадгална.
export async function imageUploader(images, purpose) {
  try {
    const token = await getAuthToken();
    const q = purpose ? `?purpose=${encodeURIComponent(purpose)}` : "";
    let res = await fetch(`${api}upload${q}`, {
      method: "POST",
      headers: {
        cache: "no-store",
        Authorization: `Bearer ${token ?? ""}`,
      },
      body: images,
    }).then((d) => d.json());
    images.delete("files");
    return res.payload.files;
  } catch (error) {
    console.log(error);
    return false;
  }
}

export const getFormula = async (id) => {
  try {
    const token = await getAuthToken();
    let res = await fetch(`${api}formule/find/${id}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }).then((d) => d.json());
    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа",
    };
  }
};

export const createNewFormula = async (data) => {
  try {
    const token = await getAuthToken();
    let res = await fetch(`${api}formule`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: data,
    }).then((d) => d.json());
    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа",
    };
  }
};

export const chargeAccount = async (values) => {
  const token = await getAuthToken();
  if (!token) return { token: false };
  try {
    const body = {
      id: values.id,
      amount: values.amount,
      method: values.method,
      message: values.message || "",
    };

    const res = await fetch(`${api}payment/charge`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }).then((d) => d.json());

    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа",
    };
  }
};

export const createUser = async (userData) => {
  try {
    const token = await getAuthToken();
    if (!token) return { token: false };

    const res = await fetch(`${api}user`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(userData),
    });

    const data = await res.json();
    return {
      success: data.succeed,
      message: data.message,
      data: data.payload,
    };
  } catch (error) {
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа",
    };
  }
};

export const getUsers = async ({
  limit = 10,
  page = 1,
  role,
  email,
  orgName,
  firstname,
  orgRegister,
  q,
} = {}) => {
  const token = await getAuthToken();
  if (!token) return { token: false };

  try {
    const params = new URLSearchParams();
    params.append("limit", limit);
    params.append("page", page);
    if (q) params.append("q", q);
    if (role) params.append("role", role);
    if (email) params.append("email", email);
    if (orgName) params.append("orgName", orgName);
    if (firstname) params.append("firstname", firstname);
    if (orgRegister) params.append("orgRegister", orgRegister);

    const res = await fetch(`${api}user?${params.toString()}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }).then((d) => d.json());

    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа.",
    };
  }
};

export async function changeUserRole(userId, newRole) {
  const token = await getAuthToken();
  if (!token) return { token: false };

  try {
    const res = await fetch(`${api}user/admin/${userId}/${newRole}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }).then((d) => d.json());

    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа.",
    };
  }
}

export const sendEmail = async (type, id) => {
  try {
    const token = await getAuthToken();
    let res = await fetch(`${api}email/send/${type}/${id}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }).then((d) => d.json());

    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа.",
    };
  }
};

export const getUserPaymentHistory = async (userId, page = 1, limit = 10) => {
  const token = await getAuthToken();
  if (!token) return { token: false };

  try {
    const url = new URL(`${api}payment/view`);
    url.searchParams.append("limit", limit);
    url.searchParams.append("page", page);
    url.searchParams.append("id", userId);

    const res = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }).then((d) => d.json());

    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return { success: false, message: "Сервертэй холбогдоход алдаа гарлаа" };
  }
};

export const getAssessmentExams = async (
  assessment = 0,
  limit = 20,
  page = 1,
  email = "",
  startDate = null,
  endDate = null,
) => {
  try {
    const token = await getAuthToken();
    if (!token) return { token: false };

    const params = new URLSearchParams({
      limit: limit.toString(),
      page: page.toString(),
    });

    if (assessment) params.append("assessment", assessment.toString());
    if (email) params.append("email", email);
    if (startDate) params.append("startDate", startDate);
    if (endDate) params.append("endDate", endDate);

    const res = await fetch(
      `${api}exam/all/${limit}/${page}?${params.toString()}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    ).then((d) => d.json());

    return {
      data: res.payload,
      total: res.total,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message:
        error.response?.data?.message || "Сервертэй холбогдоход алдаа гарлаа.",
    };
  }
};

export const getAssessmentExamsNew = async (
  assessment = 0,
  buyer = null,
  email = "",
  examstatus = null,
  startDate = null,
  endDate = null,
  sortBy = "createdAt",
  sortDir = "DESC",
  limit = 20,
  page = 1,
) => {
  try {
    const token = await getAuthToken();
    if (!token) return { token: false };

    const params = new URLSearchParams({
      limit: String(limit),
      page: String(page),
      sortBy: String(sortBy),
      sortDir: String(sortDir),
    });

    if (assessment) params.append("assessment", String(assessment));
    if (buyer) params.append("buyer", String(buyer));
    if (email?.trim()) params.append("email", email.trim());
    if (examstatus) params.append("examstatus", String(examstatus));
    if (startDate) params.append("startDate", String(startDate));
    if (endDate) params.append("endDate", String(endDate));

    const res = await fetch(`${api}exam/allNew?${params.toString()}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    }).then((d) => d.json());

    const payload = res?.payload || res;

    return {
      success: !!(res?.succeed ?? true),
      data: payload?.data || [],
      pagination: payload?.pagination || {
        page,
        limit,
        total: 0,
        totalPages: 0,
      },
      meta: payload?.meta || {
        assessments: [],
        buyers: [],
        counts: {
          today: 0,
          yesterday: 0,
          thisWeek: 0,
          lastWeek: 0,
          thisMonth: 0,
          lastMonth: 0,
        },
      },
      message: res?.message,
      status: res?.status,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      data: [],
      pagination: {
        page,
        limit,
        total: 0,
        totalPages: 0,
      },
      meta: {
        assessments: [],
        buyers: [],
        counts: {
          today: 0,
          yesterday: 0,
          thisWeek: 0,
          lastWeek: 0,
          thisMonth: 0,
          lastMonth: 0,
        },
      },
      message: "Сервертэй холбогдоход алдаа гарлаа.",
    };
  }
};

export const getFeedback = async ({
  type,
  page = 1,
  limit = 20,
  assessment,
}) => {
  try {
    const token = await getAuthToken();
    if (!token) return { token: false };

    const params = new URLSearchParams();
    params.append("page", page);
    params.append("limit", limit);
    if (type) params.append("type", type);
    if (assessment) params.append("assessment", assessment);

    const response = await fetch(`${api}feedback/all?${params.toString()}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }).then((d) => d.json());

    return {
      data: response.payload,
      token: true,
      message: response?.message,
      status: response?.status,
      success: response.succeed,
    };
  } catch (error) {
    console.error("Error fetching feedback:", error);
    return {
      data: null,
      token: true,
      message: "Сервертэй холбогдоход алдаа гарлаа",
      status: 500,
      success: false,
    };
  }
};

export const getPaymentHistory = async (
  page,
  limit,
  startDate,
  endDate,
  role,
  assessmentId,
  method,
  assessmentName,
) => {
  const token = await getAuthToken();
  if (!token) return { token: false };

  try {
    const params = new URLSearchParams();

    if (limit) params.append("limit", limit);
    if (page) params.append("page", page);
    if (role) params.append("role", role);
    if (assessmentId) params.append("assessmentId", assessmentId);
    if (assessmentName) params.append("assessmentName", assessmentName);
    if (method) params.append("method", method);
    if (startDate) params.append("startDate", startDate);
    if (endDate) params.append("endDate", endDate);

    const res = await fetch(`${api}payment/all?${params.toString()}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }).then((d) => d.json());

    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error("Error fetching payment history:", error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа",
    };
  }
};

export const getBlogs = async (limit = 10, page = 1, type = 0) => {
  const token = await getAuthToken();
  if (!token) return { token: false };

  try {
    const params = new URLSearchParams();
    params.append("limit", limit);
    params.append("page", page);
    if (type && type !== 0) {
      params.append("type", type);
    }

    const res = await fetch(`${api}blog/all?${params.toString()}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }).then((d) => d.json());

    return {
      data: res.payload?.data,
      count: res.payload?.count,
      total: res.payload?.total,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа.",
    };
  }
};

export const getBlogById = async (id) => {
  const token = await getAuthToken();
  if (!token) return { token: false };
  try {
    const res = await fetch(`${api}blog/${id}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }).then((d) => d.json());

    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа.",
    };
  }
};

export const createBlog = async (values) => {
  const token = await getAuthToken();
  if (!token) return { token: false };
  try {
    const body = {
      title: values.title,
      image: values.image,
      content: values.content,
      minutes: values.minutes,
      category: values.category,
      pinned: values.pinned,
    };
    const res = await fetch(`${api}blog/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    }).then((d) => d.json());

    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа.",
    };
  }
};

export const updateBlogById = async (id, values) => {
  const token = await getAuthToken();
  if (!token) return { token: false };

  try {
    const res = await fetch(`${api}blog/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(values),
    }).then((d) => d.json());

    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа.",
    };
  }
};

export const deleteBlogById = async (id) => {
  try {
    const token = await getAuthToken();
    if (!token) return { token: false };
    const res = await fetch(`${api}blog/${id}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    }).then((d) => d.json());

    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа.",
    };
  }
};

export const getEmails = async ({
  page = 1,
  limit = 20,
  user = null,
  status = null,
  type = null,
  startDate = null,
  endDate = null,
  email = null,
}) => {
  const token = await getAuthToken();
  if (!token) return { token: false };

  try {
    const params = new URLSearchParams();
    params.append("page", page);
    params.append("limit", limit);
    if (user) params.append("user", user);
    if (email) params.append("email", email);
    if (status) params.append("status", status);
    if (type) params.append("type", type);
    if (startDate) params.append("startDate", startDate);
    if (endDate) params.append("endDate", endDate);
    const res = await fetch(`${api}email_log/all?${params.toString()}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }).then((d) => d.json());

    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error("Error fetching emails:", error);
    return {
      data: null,
      token: true,
      message: "Сервертэй холбогдоход алдаа гарлаа",
      status: 500,
      success: false,
    };
  }
};

export const getContact = async (page = 1, limit = 10, type = null) => {
  const token = await getAuthToken();
  if (!token) return { token: false };

  try {
    let url = `${api}feedback/contact?page=${page}&limit=${limit}`;
    if (type) {
      url += `&type=${type}`;
    }

    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }).then((d) => d.json());

    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа.",
    };
  }
};

export const deleteBarimtById = async (id) => {
  try {
    const token = await getAuthToken();
    if (!token) return { token: false };
    const res = await fetch(`${api}userService/ebarimt/${id}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    }).then((d) => d.json());

    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа.",
    };
  }
};

export const ebarimt = async (serviceId) => {
  try {
    const token = await getAuthToken();
    if (!token) return { token: false };

    const response = await fetch(`${api}userService/ebarimt/${serviceId}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    const result = await response.json();

    return {
      data: result.payload,
      token: true,
      message: result.message,
      status: result.status,
      success: result.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа.",
    };
  }
};

export const sendEbarimt = async () => {
  const token = await getAuthToken();
  if (!token) return { token: false };
  try {
    const res = await fetch(`${api}barimt/send`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }).then((d) => d.json());
    return {
      data: res.payload,
      token: true,
      message: res?.message,
      status: res?.status,
      success: res.succeed,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "Сервертэй холбогдоход алдаа гарлаа",
    };
  }
};

// userService: "Мэйлийн загвар" (урилга / сануулгын драфт), масс SMS.
const serviceFetch = async (path = "", method = "GET", body, base = "userService") => {
  const token = await getAuthToken();
  if (!token) return { token: false };
  try {
    const res = await fetch(`${api}${base}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    }).then((d) => d.json());
    return { data: res.payload, message: res?.message, success: res.succeed };
  } catch (error) {
    console.error(error);
    return { success: false, message: "Сервертэй холбогдоход алдаа гарлаа." };
  }
};

export const listCoupons = async () => serviceFetch("", "GET", undefined, "coupon");
/** { owner, items: [{ assessment, count? }], total?, expiresAt? } — total өгвөл бүх тестээс нийлээд. */
export const createCoupon = async (coupon) =>
  serviceFetch("", "POST", coupon, "coupon");
/** emailDraft өгөөгүй бол "Мэйлийн загвар"-ын идэвхтэй (эсвэл үндсэн) купон загвар. */
export const mailCoupon = async (id, emailDraft) =>
  serviceFetch(`/coupon/${id}/mail`, "POST", { emailDraft });
export const cancelCoupon = async (id) => serviceFetch(`/${id}`, "DELETE", undefined, "coupon");

export const listDrafts = async () => serviceFetch("/templates");
export const createDraft = async (draft) => serviceFetch("/templates", "POST", draft);
export const updateDraft = async (id, draft) =>
  serviceFetch(`/templates/${id}`, "PATCH", draft);
export const deleteDraft = async (id) => serviceFetch(`/templates/${id}`, "DELETE");
export const previewDraft = async (draft) =>
  serviceFetch("/templates/preview", "POST", draft);

/** Масс SMS: { text, recipients: [{ phone, ...багана }], dryRun } — нэг удаад 50 хүртэл. */
export const bulkSms = async (body) => serviceFetch("/sms", "POST", body);

/** v1.5.0 №3 (super admin): admin-ийн эрх, үйлдлийн лог. */
/** №7: тест нийлүүлэгч — хянуулахаар илгээх, admin батлах / буцаах, самбар. */
export const submitAssessment = async (id) => serviceFetch(`/${Number(id)}/submit`, "POST", {}, "assessment");
export const reviewAssessment = async (id, body) => serviceFetch(`/${Number(id)}/review`, "POST", body, "assessment");
/** Нийлүүлэгчийн орчин: батлагдсан тестээ дахин засахаар нээнэ (approved → draft). */
export const reopenAssessment = async (id) => serviceFetch(`/${Number(id)}/reopen`, "POST", {}, "assessment");
export const supplierStats = async (supplier) =>
  serviceFetch(`/supplier/stats${supplier ? `?supplier=${Number(supplier)}` : ""}`, "GET", undefined, "assessment");
/** Нийлүүлэгчийн тооцоо: сарын дүн (хаасан бол хадгалсан), шилжүүлэг, үлдэгдэл. supplier — admin-д л. */
export const supplierLedger = async (month, supplier) =>
  serviceFetch(
    `/supplier/ledger?month=${encodeURIComponent(month)}${supplier ? `&supplier=${Number(supplier)}` : ""}`,
    "GET",
    undefined,
    "assessment",
  );
export const supplierList = async () => serviceFetch("/supplier/list", "GET", undefined, "assessment");
export const closeSupplierMonth = async (supplier, month) =>
  serviceFetch("/supplier/close", "POST", { supplier: Number(supplier), month }, "assessment");
export const addSupplierPayout = async (supplier, body) =>
  serviceFetch("/supplier/payout", "POST", { ...body, supplier: Number(supplier) }, "assessment");
export const reopenSupplierMonth = async (supplier, month) =>
  serviceFetch("/supplier/reopen", "POST", { supplier: Number(supplier), month }, "assessment");
export const removeSupplierPayout = async (id) => serviceFetch(`/supplier/payout/${Number(id)}`, "DELETE", undefined, "assessment");

/** №5: шинэ тестийн мэдэгдэл. dryRun → { recipients, preview }; эс бөгөөс → { id, sendAt, recipients } */
export const announceTest = async (body) => serviceFetch("/announce", "POST", body);
export const listAnnouncements = async () => serviceFetch("/announce");

/** №4: шалгалт устгах (soft). → { deleted, seatReturned } */
export const deleteExam = async (code) => serviceFetch(`/exam/${encodeURIComponent(code)}`, "DELETE");
export const restoreExam = async (code) => serviceFetch(`/exam/${encodeURIComponent(code)}/restore`, "POST");

export const getPermissionCatalog = async () => serviceFetch("/permissions/catalog", "GET", undefined, "user");
export const setUserPermissions = async (id, permissions) =>
  serviceFetch(`/${id}/permissions`, "PATCH", { permissions }, "user");
export const getAuditLogs = async (filters = {}) => {
  const q = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => v !== undefined && v !== null && v !== ""),
  );
  return serviceFetch(`?${q}`, "GET", undefined, "audit-log");
};

/** v1.5.0 №13 (super admin): байгууллагын API түлхүүр. */
export const getOrgApiCatalog = async () => serviceFetch("/catalog", "GET", undefined, "org-api-keys");
export const listOrgApiKeys = async (orgId) => serviceFetch(`?orgId=${+orgId}`, "GET", undefined, "org-api-keys");
export const createOrgApiKey = async (body) => serviceFetch("", "POST", body, "org-api-keys");
export const updateOrgApiKey = async (id, body) => serviceFetch(`/${+id}`, "PATCH", body, "org-api-keys");
export const revokeOrgApiKey = async (id) => serviceFetch(`/${+id}`, "DELETE", undefined, "org-api-keys");
