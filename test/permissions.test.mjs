// `node test/permissions.test.mjs` — v1.5.0 №3: цэс нуух эрхийн логик (core @Perm-тэй ижил дүрэм).
import assert from "node:assert/strict";
import { can, MENU_PERM } from "../utils/permissions.js";

assert.equal(can({ role: 40, permissions: null }, "reports.view"), true, "null = бүх эрх");
assert.equal(can({ role: 40, permissions: ["tests.edit"] }, "reports.view"), false);
assert.equal(can({ role: 50, permissions: ["reports.view"] }, "reports.view"), true);
assert.equal(can({ role: 10, permissions: [] }, "payments.manage"), true, "super үргэлж");
assert.equal(can({ role: 40, permissions: [] }, undefined), true, "эрх шаардахгүй цэс");
const keys = new Set(["reports.view", "tests.edit", "users.manage", "payments.manage", "messages.manage", "content.manage"]);
for (const [menu, p] of Object.entries(MENU_PERM)) assert.ok(keys.has(p), `${menu}: ${p} core-д байхгүй`);
console.log("✅ permissions: 6 шалгалт");
