import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "OPENAI_API_KEY belum dipasang di Vercel." }, { status: 503 });
    }

    const hand = await request.json();
    const allowed = ["FOLD", "CALL", "RAISE"];
    const prompt = `You are reviewing a poker hand AFTER it has ended. This is retrospective study only, never live-play assistance. Analyze the provided hand and choose exactly one primary action from FOLD, CALL, or RAISE as the best decision at the described decision point. If raising is not a sensible available action, choose between fold/call. Consider hand strength, board texture, pot odds, effective stack, position, number of players, and missing action history. Do not invent missing facts. If critical context is missing, still choose the most defensible action from the supplied information. Respond with ONLY one uppercase word: FOLD, CALL, or RAISE.\nHand data: ${JSON.stringify(hand)}`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1,
        max_tokens: 10
      })
    });

    if (!response.ok) {
      const detail = await response.text();
      return NextResponse.json({ error: `AI API error: ${detail.slice(0, 250)}` }, { status: 502 });
    }
    const data = await response.json();
    const answer = String(data.choices?.[0]?.message?.content || "").trim().toUpperCase();
    const action = allowed.find((a) => answer.includes(a));
    if (!action) return NextResponse.json({ error: "AI returned an unexpected response. Try again." }, { status: 502 });
    return NextResponse.json({ action });
  } catch {
    return NextResponse.json({ error: "Request gagal. Coba lagi." }, { status: 400 });
  }
}
