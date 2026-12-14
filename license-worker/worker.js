// ESMAIRO-Hub License Worker — جایگزین کد فعلی توی داشبورد
const VALID_KEYS = new Set([
  "ESMAIRO-DEMO-0000-0000-0000",
]);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "cache-control": "no-store",
    },
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    // آدرس اصلی و هر مسیر دیگه → همیشه جواب درست
    if (url.pathname === "/" || url.pathname === "/health") {
      return json({ ok: true, service: "esmairo-license", time: Date.now() });
    }

    // اگه بعداً کلید فرستادی، اینجا چک می‌شه
    const key =
      url.searchParams.get("key") ||
      url.searchParams.get("license") ||
      (url.pathname.split("/").filter(Boolean)[1] || null);

    if (!key) return json({ ok: true, note: "no key sent" });
    if (VALID_KEYS.has(key)) return json({ ok: true, plan: "pro", expires: null });
    return json({ ok: false, error: "Invalid or expired license key." }, 403);
  },
};
