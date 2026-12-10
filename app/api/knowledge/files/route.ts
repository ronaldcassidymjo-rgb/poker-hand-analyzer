
import { NextResponse } from "next/server";

const headers = (key: string) => ({
  Authorization: `Bearer ${key}`
});

// Password khusus Knowledge Library
function authorize(request: Request) {
  const password = process.env.KNOWLEDGE_PASSWORD;

  if (!password) {
    return NextResponse.json(
      { error: "KNOWLEDGE_PASSWORD belum diatur di Vercel." },
      { status: 500 }
    );
  }

  const supplied = request.headers.get("x-knowledge-password");

  if (supplied !== password) {
    return NextResponse.json(
      { error: "Password Knowledge Library salah atau belum dimasukkan." },
      { status: 401 }
    );
  }

  return null;
}

export async function GET(request: Request) {
  const denied = authorize(request);
  if (denied) return denied;

  const key = process.env.OPENAI_API_KEY;
  const store = process.env.VECTOR_STORE_ID;

  if (!key || !store) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY dan VECTOR_STORE_ID harus diatur di Vercel." },
      { status: 400 }
    );
  }

  const res = await fetch(
    `https://api.openai.com/v1/vector_stores/${store}/files?limit=100`,
    { headers: headers(key), cache: "no-store" }
  );

  const data = await res.json();

  if (!res.ok) {
    return NextResponse.json(
      { error: data.error?.message || "Gagal mengambil daftar materi." },
      { status: 502 }
    );
  }

  const files = await Promise.all(
    (data.data || []).map(async (item: any) => {
      const f = await fetch(
        `https://api.openai.com/v1/files/${item.id}`,
        { headers: headers(key), cache: "no-store" }
      );

      const fd = await f.json();

      return {
        id: item.id,
        status: item.status,
        filename: fd.filename || item.id,
        bytes: fd.bytes || 0,
        attributes: item.attributes || {}
      };
    })
  );

  return NextResponse.json({ files });
}

export async function POST(request: Request) {
  const denied = authorize(request);
  if (denied) return denied;

  const key = process.env.OPENAI_API_KEY;
  const store = process.env.VECTOR_STORE_ID;

  if (!key || !store) {
    return NextResponse.json(
      { error: "Konfigurasi API belum lengkap." },
      { status: 400 }
    );
  }

  const form = await request.formData();
  const uploaded = form.get("file");
  const category = String(form.get("category") || "General");

  if (!(uploaded instanceof File)) {
    return NextResponse.json(
      { error: "Pilih file terlebih dahulu." },
      { status: 400 }
    );
  }

  const allowed = [".pdf", ".txt", ".md", ".docx", ".pptx"];
  const ext = uploaded.name.toLowerCase().slice(
    uploaded.name.lastIndexOf(".")
  );

  if (!allowed.includes(ext)) {
    return NextResponse.json(
      { error: "Format yang didukung: PDF, TXT, MD, DOCX, PPTX." },
      { status: 400 }
    );
  }

  if (uploaded.size > 25 * 1024 * 1024) {
    return NextResponse.json(
      { error: "Ukuran file maksimal 25 MB." },
      { status: 400 }
    );
  }

  const body = new FormData();
  body.append("file", uploaded, uploaded.name);
  body.append("purpose", "assistants");

  const uploadRes = await fetch("https://api.openai.com/v1/files", {
    method: "POST",
    headers: headers(key),
    body
  });

  const uploadData = await uploadRes.json();

  if (!uploadRes.ok) {
    return NextResponse.json(
      { error: uploadData.error?.message || "Upload file gagal." },
      { status: 502 }
    );
  }

  const attachRes = await fetch(
    `https://api.openai.com/v1/vector_stores/${store}/files`,
    {
      method: "POST",
      headers: {
        ...headers(key),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        file_id: uploadData.id,
        attributes: {
          category,
          source: "Poker Knowledge Library"
        }
      })
    }
  );

  const attachData = await attachRes.json();

  if (!attachRes.ok) {
    return NextResponse.json(
      {
        error:
          attachData.error?.message ||
          "File terupload tetapi gagal dimasukkan ke library."
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    id: uploadData.id,
    filename: uploaded.name,
    status: attachData.status || "in_progress"
  });
}

export async function DELETE(request: Request) {
  const denied = authorize(request);
  if (denied) return denied;

  const key = process.env.OPENAI_API_KEY;
  const store = process.env.VECTOR_STORE_ID;

  if (!key || !store) {
    return NextResponse.json(
      { error: "Konfigurasi API belum lengkap." },
      { status: 400 }
    );
  }

  const { id } = await request.json();

  if (!id || typeof id !== "string") {
    return NextResponse.json(
      { error: "File ID tidak valid." },
      { status: 400 }
    );
  }

  const detach = await fetch(
    `https://api.openai.com/v1/vector_stores/${store}/files/${id}`,
    {
      method: "DELETE",
      headers: headers(key)
    }
  );

  if (!detach.ok) {
    return NextResponse.json(
      { error: "Gagal menghapus materi dari library." },
      { status: 502 }
    );
  }

  await fetch(`https://api.openai.com/v1/files/${id}`, {
    method: "DELETE",
    headers: headers(key)
  });

  return NextResponse.json({ deleted: true });
}
