import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const key = process.env.OPENAI_API_KEY;
    const store = process.env.VECTOR_STORE_ID;

    if (!key) return NextResponse.json({ error: "OPENAI_API_KEY belum dipasang di Vercel." }, { status: 503 });
    if (!store) return NextResponse.json({ error: "Knowledge Library belum disiapkan. Buka tab Knowledge Library dan lakukan setup." }, { status: 503 });

    const hand = await request.json();

    const prompt = `You are reviewing a poker hand AFTER it has ended. This is retrospective study only, never live-play assistance.
Use the Poker Knowledge Library when relevant. Prioritize retrieved library principles, but apply them only in the context they support. Do not claim a source says something unless it was retrieved.
Consider hand strength, board texture, pot odds, effective stack, position, number of players, and the action history provided. Do not invent missing actions or facts.
Choose exactly one primary action from FOLD, CALL, or RAISE for the described decision point.
Your entire response must be exactly one of these words, with no punctuation or explanation: FOLD, CALL, or RAISE.

Hand data: ${JSON.stringify(hand)}`;

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        input: prompt,
        tools: [{ type: "file_search", vector_store_ids: [store], max_num_results: 5 }],
        tool_choice: "auto",
        max_output_tokens: 32
      })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("OpenAI API error:", data.error || data);
      return NextResponse.json({ error: data.error?.message || "AI analysis gagal." }, { status: 502 });
    }

    const nestedText = (data.output || [])
      .flatMap((item: any) => item.content || [])
      .filter((part: any) => part.type === "output_text" && typeof part.text === "string")
      .map((part: any) => part.text)
      .join(" ");

    const rawText = (typeof data.output_text === "string" && data.output_text.trim()) || nestedText || "";
    const match = rawText.toUpperCase().match(/\b(FOLD|CALL|RAISE)\b/);

    if (!match) {
      console.error("No valid poker action in model output:", rawText, data.output);
      return NextResponse.json({ error: "AI belum memberikan FOLD, CALL, atau RAISE. Coba sekali lagi." }, { status: 502 });
    }

    return NextResponse.json({ action: match[1] });
  } catch (error) {
    console.error("Analyze route error:", error);
    return NextResponse.json({ error: "Request gagal. Coba lagi." }, { status: 400 });
  }
}
