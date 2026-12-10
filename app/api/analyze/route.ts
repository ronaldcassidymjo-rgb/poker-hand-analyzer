import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const key = process.env.OPENAI_API_KEY;
    const store = process.env.VECTOR_STORE_ID;
    if (!key) return NextResponse.json({ error: "OPENAI_API_KEY belum dipasang di Vercel." }, { status: 503 });
    if (!store) return NextResponse.json({ error: "Knowledge Library belum disiapkan. Buka tab Knowledge dan lakukan setup terlebih dahulu." }, { status: 503 });

    const hand = await request.json();
    const prompt = `You are reviewing a poker hand AFTER it has ended. This is retrospective study only, never live-play assistance. Use the provided Poker Knowledge Library when relevant, prioritizing its documented principles. Do not claim a source says something unless retrieved. Consider hand strength, board texture, pot odds, effective stack, position, players, and missing action history. The hand history may be incomplete; do not invent actions. Choose exactly one primary action from FOLD, CALL, or RAISE as the most defensible action at the described decision point. If raising is not sensible, choose fold or call. Respond with ONLY one uppercase word: FOLD, CALL, or RAISE.\nHand data: ${JSON.stringify(hand)}`;

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        input: prompt,
        tools: [{ type: "file_search", vector_store_ids: [store], max_num_results: 5 }],
        tool_choice: "auto",
        max_output_tokens: 12
      })
    });
    const data = await response.json();
    if (!response.ok) return NextResponse.json({ error: data.error?.message || "AI analysis gagal." }, { status: 502 });
    const output = (data.output || []).flatMap((item: any) => item.content || []).filter((c: any) => c.type === "output_text").map((c: any) => c.text).join(" ").trim().toUpperCase();
    const action = ["FOLD", "CALL", "RAISE"].find(a => output === a || output.startsWith(a + " "));
    if (!action) return NextResponse.json({ error: "AI tidak mengembalikan action yang valid. Coba lagi." }, { status: 502 });
    return NextResponse.json({ action });
  } catch {
    return NextResponse.json({ error: "Request gagal. Coba lagi." }, { status: 400 });
  }
}
