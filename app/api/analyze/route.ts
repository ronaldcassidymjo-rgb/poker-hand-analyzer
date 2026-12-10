import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const key = process.env.OPENAI_API_KEY;
    const store = process.env.VECTOR_STORE_ID;

    if (!key) {
      return NextResponse.json({ error: "OPENAI_API_KEY belum dipasang di Vercel." }, { status: 503 });
    }
    if (!store) {
      return NextResponse.json({ error: "VECTOR_STORE_ID belum dipasang di Vercel." }, { status: 503 });
    }

    const hand = await request.json();

    const prompt = `You are reviewing a poker hand AFTER it has ended. This is retrospective study only, never live-play assistance.
Search and use the Poker Knowledge Library when relevant. Apply retrieved principles only in their stated context. Do not claim a source says something unless the search results support it.
Consider the supplied hand information and do not invent missing facts.
Choose exactly one primary action for the described decision point.
Return exactly one word: FOLD, CALL, or RAISE. No punctuation or explanation.

Hand data: ${JSON.stringify(hand)}`;

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        input: prompt,
        tools: [
          {
            type: "file_search",
            vector_store_ids: [store],
            max_num_results: 5,
          },
        ],
        tool_choice: "auto",
        include: ["file_search_call.results"],
        max_output_tokens: 256,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenAI API error:", data.error || data);
      return NextResponse.json(
        { error: data.error?.message || "AI analysis gagal." },
        { status: 502 }
      );
    }

    const output = Array.isArray(data.output) ? data.output : [];
    const searchCalls = output.filter((item: any) => item.type === "file_search_call");
    const searchSummary = searchCalls.map((item: any) => ({
      status: item.status,
      resultCount: Array.isArray(item.results) ? item.results.length : null,
    }));

    const nestedText = output
      .flatMap((item: any) => Array.isArray(item.content) ? item.content : [])
      .filter((part: any) => part.type === "output_text" && typeof part.text === "string")
      .map((part: any) => part.text)
      .join(" ");

    const rawText =
      (typeof data.output_text === "string" && data.output_text.trim()) ||
      nestedText ||
      "";

    const match = rawText.toUpperCase().match(/\b(FOLD|CALL|RAISE)\b/);

    if (!match) {
      console.error("No valid poker action in model output:", {
        status: data.status,
        incomplete_details: data.incomplete_details,
        output_types: output.map((item: any) => item.type),
        searchSummary,
        rawText,
        output,
      });
      return NextResponse.json(
        { error: "AI belum menyelesaikan keputusan akhir. Coba lagi nanti; periksa log untuk status pencarian materi." },
        { status: 502 }
      );
    }

    console.info("Poker analysis completed:", {
      action: match[1],
      searchSummary,
    });

    return NextResponse.json({ action: match[1] });
  } catch (error) {
    console.error("Analyze route error:", error);
    return NextResponse.json(
      { error: "Request gagal. Coba lagi." },
      { status: 400 }
    );
  }
}
