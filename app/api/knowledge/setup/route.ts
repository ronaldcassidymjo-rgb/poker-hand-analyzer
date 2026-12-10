
import { NextResponse } from "next/server";

function authorize(request: Request) {
  const password = process.env.KNOWLEDGE_PASSWORD;
  const supplied = request.headers.get("x-knowledge-password");

  if (!password) {
    return NextResponse.json(
      { error: "KNOWLEDGE_PASSWORD belum diatur di Vercel." },
      { status: 500 }
    );
  }

  if (supplied !== password) {
    return NextResponse.json(
      { error: "Password admin salah atau belum dimasukkan." },
      { status: 401 }
    );
  }

  return null;
}

export async function POST(request: Request) {
  const denied = authorize(request);
  if (denied) return denied;

  const key = process.env.OPENAI_API_KEY;

  if (!key) {
    return NextResponse.json(
      { error: "Tambahkan OPENAI_API_KEY di Vercel terlebih dahulu." },
      { status: 400 }
    );
  }

  if (process.env.VECTOR_STORE_ID) {
    return NextResponse.json({
      vectorStoreId: process.env.VECTOR_STORE_ID,
      existing: true
    });
  }

  const res = await fetch("https://api.openai.com/v1/vector_stores", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ name: "Poker Knowledge Library" })
  });

  const data = await res.json();

  if (!res.ok) {
    return NextResponse.json(
      { error: data.error?.message || "Gagal membuat knowledge library." },
      { status: 502 }
    );
  }

  return NextResponse.json({
    vectorStoreId: data.id,
    existing: false
  });
}
