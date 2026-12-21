import { NextResponse } from "next/server";
import { apiInternal as api } from "@/utils/routes";
import { getAuthToken } from "@/utils/auth";

// «Prod-д шинэчлэх»: нийлүүлэгчийн орчноос татсан шинэ хувилбарын JSON-оор холбоостой тестийг (ID хэвээр)
// шинэчилнэ. import/route.js-тэй ижлээр биеийг шууд дамжуулна (server action-ий хэмжээний хязгаар).
export async function POST(req, context) {
  const { id } = await context.params;
  if (!/^\d+$/.test(String(id))) {
    return NextResponse.json({ success: false, message: "Тестийн ID буруу байна." }, { status: 400 });
  }
  const token = await getAuthToken();
  if (!token) {
    return NextResponse.json({ success: false, message: "Дахин нэвтэрнэ үү." }, { status: 401 });
  }
  let body;
  try {
    body = await req.text();
    JSON.parse(body);
  } catch {
    return NextResponse.json({ success: false, message: "JSON файл уншигдсангүй." }, { status: 400 });
  }
  try {
    const res = await fetch(`${api}assessment-transfer/${id}/update`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body,
      cache: "no-store",
    });
    const json = await res.json().catch(() => null);
    if (!json?.succeed) {
      return NextResponse.json(
        { success: false, message: json?.message || json?.payload?.message || "Шинэчлэхэд алдаа гарлаа." },
        { status: res.ok ? 400 : res.status },
      );
    }
    return NextResponse.json({ success: true, data: json.payload });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, message: "Сервертэй холбогдоход алдаа гарлаа." }, { status: 502 });
  }
}
