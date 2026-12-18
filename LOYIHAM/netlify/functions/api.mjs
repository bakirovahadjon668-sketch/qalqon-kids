export default async (req) => {
    const ESKI_BAZA_URL = "https://" + "qalqon-kids.netlify.app/api/baza";
    
    if (req.method === "GET") {
        const res = await fetch(ESKI_BAZA_URL);
        const data = await res.text();
        return new Response(data, {
            headers: { "Content-Type": "application/json" }
        });
    }

    return new Response(JSON.stringify({ ok: true }), {
        headers: { "Content-Type": "application/json" }
    });
};

export const config = { path: "/api/baza" };
