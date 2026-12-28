// v1.5.0 №3: admin / tester-ийн нарийн эрх. Жинхэнэ хаалт нь core (@Perm → 403); энд зөвхөн цэс нуух.
// Түлхүүрүүд core/src/auth/guards/role/permissions.ts-тэй ижил байх ёстой.
// permissions = null → бүх эрх (хуучин админууд), super admin (10) үргэлж бүх эрхтэй.
export const can = (user, perm) =>
  !perm || user?.role === 10 || !Array.isArray(user?.permissions) || user.permissions.includes(perm);

// Цэсний key → шаардах эрх.
export const MENU_PERM = {
  tests: "tests.edit",
  users: "users.manage",
  results: "reports.view",
  feedbacks: "content.manage",
  payments: "payments.manage",
  coupons: "payments.manage",
  supplier: "payments.manage",
  blogs: "content.manage",
  email: "messages.manage",
  templates: "messages.manage",
  sms: "messages.manage",
  announce: "messages.manage",
  contact: "content.manage",
};
