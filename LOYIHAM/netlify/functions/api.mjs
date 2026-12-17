import { getStore } from "@netlify/blobs";

// Xavfsizlik parollari (xohlasangiz o'zgartirishingiz mumkin)
const ADMIN_LOGIN = "admin";
const ADMIN_PASS = "qalqon2026";
const USER_PASS = "12345";

export default async (req) => {
    const store = getStore("qalqon_baza");
    const url = new URL(req.url);
    const action = url.searchParams.get("action");

    if (req.method === "POST") {
        const body = await req.json();

        // 1. Kirish parollarini tekshirish
        if (action === "login_admin") {
            const ok = body.login === ADMIN_LOGIN && body.password === ADMIN_PASS;
            return Response.json({ ok });
        }
        if (action === "login_user") {
            const ok = body.password === USER_PASS;
            return Response.json({ ok });
        }

        // 2. Bazaga yangi shaxs qo'shish
        if (action === "add") {
            let list = (await store.get("shaxslar", { type: "json" })) || [];
            body.id = Date.now();
            list.unshift(body);
            await store.setJSON("shaxslar", list);
            return Response.json({ ok: true });
        }

        // 3. Shaxsni o'chirish
        if (action === "delete") {
            let list = (await store.get("shaxslar", { type: "json" })) || [];
            list = list.filter(p => p.id !== body.id);
            await store.setJSON("shaxslar", list);
            return Response.json({ ok: true });
        }
    }

    // 4. Barcha shaxslarni olish
    const list = (await store.get("shaxslar", { type: "json" })) || [];
    return Response.json(list);
};

export const config = {
    path: "/api/baza"
};
