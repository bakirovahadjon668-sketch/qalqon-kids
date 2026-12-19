export default async (req) => {
    const ESKI_BAZA_URL = "https://" + "qalqon-kids.netlify.app/api/baza";
    const url = new URL(req.url);

    // 1. Yangi parol tekshiruvi
    if (url.searchParams.get("action") === "login_admin") {
        const { login, password } = await req.json();
        const ok = (login === "cyber" && password === "security");
        return new Response(JSON.stringify({ ok }), {
            headers: { "Content-Type": "application/json" }
        });
    }

    // 2. Eski bazadan o'qish (GET)
    if (req.method === "GET") {
        const res = await fetch(ESKI_BAZA_URL + url.search);
        return new Response(await res.text(), {
            headers: { "Content-Type": "application/json" }
        });
    }

    // 3. Eski bazaga qo'shish yoki o'chirish (POST / DELETE)
    const bodyText = await req.text();
    const res = await fetch(ESKI_BAZA_URL + url.search, {
        method: req.method,
        body: bodyText || undefined
    });
    return new Response(await res.text(), {
        headers: { "Content-Type": "application/json" }
    });
};

export const config = { path: "/api/baza" };
