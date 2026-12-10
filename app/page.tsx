
"use client";

import { useMemo, useState } from "react";

const ranks = ["A","K","Q","J","10","9","8","7","6","5","4","3","2"];
const suits = ["♠","♥","♦","♣"];
const deck = ranks.flatMap(rank => suits.map(suit => rank + suit));

type Action = "FOLD" | "CALL" | "RAISE";

type LibraryFile = {
  id: string;
  filename: string;
  status: string;
  bytes: number;
  attributes?: { category?: string };
};

export default function Home() {
  const [tab, setTab] = useState<"hand"|"knowledge">("hand");

  const [hole, setHole] = useState<string[]>([]);
  const [board, setBoard] = useState<string[]>([]);
  const [mode, setMode] = useState<"hole"|"board">("hole");

  const [stack, setStack] = useState("75");
  const [opp, setOpp] = useState("100");
  const [position, setPosition] = useState("BTN");
  const [players, setPlayers] = useState("2");
  const [opponentAction, setOpponentAction] = useState("Raise");
  const [pot, setPot] = useState("50");
  const [call, setCall] = useState("25");
  const [notes, setNotes] = useState("");

  const [result, setResult] = useState<Action|null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Knowledge Library admin authentication
  const [adminPassword, setAdminPassword] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [files, setFiles] = useState<LibraryFile[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [libraryError, setLibraryError] = useState("");
  const [libraryMessage, setLibraryMessage] = useState("");

  const [category, setCategory] = useState("Fundamentals");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteText, setNoteText] = useState("");

  const [setupBusy, setSetupBusy] = useState(false);
  const [storeId, setStoreId] = useState("");

  const selected = useMemo(() => [...hole, ...board], [hole, board]);

  const street =
    board.length === 0 ? "Preflop" :
    board.length === 3 ? "Flop" :
    board.length === 4 ? "Turn" :
    board.length === 5 ? "River" : "Incomplete";

  const valid =
    hole.length === 2 &&
    [0,3,4,5].includes(board.length) &&
    new Set(selected).size === selected.length;

  const categories = [
    "Fundamentals",
    "Preflop",
    "Position & Range",
    "Pot Odds & Equity",
    "GTO",
    "Exploitative",
    "Bet Sizing",
    "Tournament / ICM",
    "Other"
  ];

  // Verify password and load library
  async function loadFiles(password = adminPassword) {
    setLibraryLoading(true);
    setPasswordError("");
    setLibraryError("");

    try {
      const r = await fetch("/api/knowledge/files", {
        headers: {
          "x-knowledge-password": password
        }
      });

      const d = await r.json();

      if (!r.ok) {
        throw new Error(d.error || "Password salah atau akses ditolak.");
      }

      setAdminPassword(password);
      setFiles(d.files || []);
      setPasswordInput("");
      setPasswordError("");
    } catch(e) {
      setPasswordError(
        e instanceof Error ? e.message : "Login gagal."
      );
    } finally {
      setLibraryLoading(false);
    }
  }

  function logoutAdmin() {
    setAdminPassword("");
    setPasswordInput("");
    setPasswordError("");
    setFiles([]);
    setLibraryMessage("");
    setLibraryError("");
    setStoreId("");
  }

  function toggle(card: string) {
    setResult(null);
    setError("");

    if (selected.includes(card)) {
      setHole(hole.filter(c => c !== card));
      setBoard(board.filter(c => c !== card));
      return;
    }

    if (mode === "hole" && hole.length < 2) {
      setHole([...hole, card]);
    }

    if (mode === "board" && board.length < 5) {
      setBoard([...board, card]);
    }
  }

  async function setupLibrary() {
    setSetupBusy(true);
    setLibraryError("");
    setLibraryMessage("");

    try {
      const r = await fetch("/api/knowledge/setup", {
        method: "POST",
        headers: {
          "x-knowledge-password": adminPassword
        }
      });

      const d = await r.json();

      if (!r.ok) {
        throw new Error(d.error || "Setup gagal.");
      }

      if (d.existing) {
        setStoreId(d.vectorStoreId);
        setLibraryMessage("Knowledge Library sudah terhubung.");
      } else {
        setStoreId(d.vectorStoreId);
        setLibraryMessage(
          "Vector Store berhasil dibuat. Tambahkan ID ini sebagai VECTOR_STORE_ID di Vercel, lalu redeploy."
        );
      }
    } catch(e) {
      setLibraryError(
        e instanceof Error ? e.message : "Setup gagal."
      );
    } finally {
      setSetupBusy(false);
    }
  }

  async function uploadFile(file: File) {
    setUploading(true);
    setLibraryError("");
    setLibraryMessage("");

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", category);

      const r = await fetch("/api/knowledge/files", {
        method: "POST",
        headers: {
          "x-knowledge-password": adminPassword
        },
        body: fd
      });

      const d = await r.json();

      if (!r.ok) {
        throw new Error(d.error || "Upload gagal.");
      }

      setLibraryMessage(
        `${d.filename} ditambahkan. Status indexing: ${d.status}.`
      );

      await loadFiles();
    } catch(e) {
      setLibraryError(
        e instanceof Error ? e.message : "Upload gagal."
      );
    } finally {
      setUploading(false);
    }
  }

  async function saveNote() {
    if (!noteTitle.trim() || !noteText.trim()) {
      setLibraryError("Isi judul dan catatan terlebih dahulu.");
      return;
    }

    const blob = new Blob(
      [`# ${noteTitle}\n\nCategory: ${category}\n\n${noteText}`],
      { type: "text/markdown" }
    );

    const file = new File(
      [blob],
      `${noteTitle.trim().replace(/[^a-z0-9-_ ]/gi,"").replace(/\s+/g,"-") || "poker-note"}.md`,
      { type: "text/markdown" }
    );

    await uploadFile(file);
    setNoteTitle("");
    setNoteText("");
  }

  async function deleteFile(id: string) {
    if (!confirm("Hapus materi ini dari Poker Knowledge Library?")) {
      return;
    }

    setLibraryError("");
    setLibraryMessage("");

    try {
      const r = await fetch("/api/knowledge/files", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-knowledge-password": adminPassword
        },
        body: JSON.stringify({ id })
      });

      const d = await r.json();

      if (!r.ok) {
        throw new Error(d.error || "Hapus gagal.");
      }

      setLibraryMessage("Materi berhasil dihapus.");
      await loadFiles();
    } catch(e) {
      setLibraryError(
        e instanceof Error ? e.message : "Hapus gagal."
      );
    }
  }

  async function analyze() {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          holeCards: hole,
          board,
          street,
          myStackBB: stack,
          opponentStackBB: opp,
          position,
          playersInHand: players,
          opponentAction,
          potBeforeActionBB: pot,
          amountToCallBB: call,
          notes
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Analysis failed");
      }

      setResult(data.action);
    } catch(e) {
      setError(
        e instanceof Error ? e.message : "Analysis failed"
      );
    } finally {
      setLoading(false);
    }
  }

  const cardColor = (card: string) =>
    card.endsWith("♥") || card.endsWith("♦") ? "red" : "black";

  return (
    <main className="shell">
      <header className="topbar">
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "18px"
        }}>
          <img
            src="/shyu-solver-icon-512.png"
            alt="SHYU-SOLVER Logo"
            style={{
              width: "88px",
              height: "88px",
              objectFit: "cover",
              borderRadius: "14px",
              border: "1px solid rgba(212,175,55,0.7)",
              boxShadow: "0 0 20px rgba(212,175,55,0.15)"
            }}
          />

          <div>
            <div className="eyebrow">PRIVATE STUDY TOOL</div>
            <h1>SHYU-SOLVER</h1>
            <div style={{
              fontSize: "12px",
              letterSpacing: "3px",
              color: "#c9a96e",
              marginTop: "5px"
            }}>
              POKER HAND ANALYZER
            </div>
          </div>
        </div>

        <span className="status">POST-HAND</span>
      </header>

      <nav className="mainTabs">
        <button
          className={tab==="hand" ? "mainTab active" : "mainTab"}
          onClick={() => setTab("hand")}
        >
          ♠ HAND ANALYZER
        </button>

        <button
          className={tab==="knowledge" ? "mainTab active" : "mainTab"}
          onClick={() => {
            setTab("knowledge");
            setLibraryError("");
            setPasswordError("");
          }}
        >
          ▤ KNOWLEDGE LIBRARY
        </button>
      </nav>

      {tab === "hand" ? (
        <>
          <section className="panel">
            <div className="sectionHead">
              <h2>01 / SELECT CARDS</h2>
              <span className="muted">{street}</span>
            </div>

            <div className="tabs">
              <button
                className={mode==="hole" ? "tab active" : "tab"}
                onClick={() => setMode("hole")}
              >
                HOLE CARDS <b>{hole.length}/2</b>
              </button>

              <button
                className={mode==="board" ? "tab active" : "tab"}
                onClick={() => setMode("board")}
              >
                BOARD <b>{board.length}/5</b>
              </button>
            </div>

            <div className="selectedRows">
              <div>
                <label>YOUR HAND</label>
                <div className="picked">
                  {hole.map(c => (
                    <span key={c} className={`playingCard ${cardColor(c)}`}>
                      {c}
                    </span>
                  ))}
                  {hole.length===0 && (
                    <span className="placeholder">Select 2 cards</span>
                  )}
                </div>
              </div>

              <div>
                <label>COMMUNITY CARDS</label>
                <div className="picked">
                  {board.map(c => (
                    <span key={c} className={`playingCard ${cardColor(c)}`}>
                      {c}
                    </span>
                  ))}
                  {board.length===0 && (
                    <span className="placeholder">No board cards</span>
                  )}
                </div>
              </div>
            </div>

            <div className="deck">
              {deck.map(card => (
                <button
                  key={card}
                  onClick={() => toggle(card)}
                  className={`deckCard ${cardColor(card)} ${selected.includes(card) ? "chosen" : ""}`}
                >
                  {card}
                </button>
              ))}
            </div>

            <div className="deckFooter">
              <span className="muted">
                Tap to select · tap again to remove
              </span>

              <button
                className="textButton"
                onClick={() => {
                  setHole([]);
                  setBoard([]);
                  setResult(null);
                  setError("");
                }}
              >
                CLEAR ALL
              </button>
            </div>
          </section>

          <section className="panel">
            <div className="sectionHead">
              <h2>02 / HAND DETAILS</h2>
              <span className="muted">All values in BB</span>
            </div>

            <div className="fields two">
              <div className="field">
                <label>MY STACK</label>
                <input
                  value={stack}
                  onChange={e => setStack(e.target.value)}
                  inputMode="decimal"
                />
              </div>

              <div className="field">
                <label>OPPONENT STACK</label>
                <input
                  value={opp}
                  onChange={e => setOpp(e.target.value)}
                  inputMode="decimal"
                />
              </div>

              <div className="field">
                <label>POSITION</label>
                <select
                  value={position}
                  onChange={e => setPosition(e.target.value)}
                >
                  {["UTG","MP","CO","BTN","SB","BB"].map(x => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>PLAYERS IN HAND</label>
                <select
                  value={players}
                  onChange={e => setPlayers(e.target.value)}
                >
                  {["2","3","4","5","6","7","8","9"].map(x => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </div>

              <div className="field full">
                <label>OPPONENT ACTION</label>
                <select
                  value={opponentAction}
                  onChange={e => setOpponentAction(e.target.value)}
                >
                  {["Check","Bet","Raise","All-in"].map(x => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>POT BEFORE ACTION</label>
                <input
                  value={pot}
                  onChange={e => setPot(e.target.value)}
                  inputMode="decimal"
                />
              </div>

              <div className="field">
                <label>AMOUNT TO CALL</label>
                <input
                  value={call}
                  onChange={e => setCall(e.target.value)}
                  inputMode="decimal"
                />
              </div>

              <div className="field full">
                <label>NOTES (OPTIONAL)</label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Opponent tendencies, previous action, tournament stage..."
                  rows={2}
                />
              </div>
            </div>
          </section>

          <button
            className="analyze"
            disabled={!valid || loading}
            onClick={analyze}
          >
            {loading ? "ANALYZING..." : "ANALYZE HAND →"}
          </button>

          {error && <div className="error">{error}</div>}

          {result && (
            <div className="result">
              <div className="eyebrow">RECOMMENDED ACTION</div>
              <div className={`action ${result.toLowerCase()}`}>
                {result}
              </div>
            </div>
          )}

          <p className="footnote">
            For retrospective study after the hand is complete.
            AI-generated and not solver-certified.
          </p>
        </>
      ) : !adminPassword ? (
        <section className="panel">
          <div className="sectionHead">
            <h2>ADMIN ACCESS</h2>
            <span className="muted">RESTRICTED</span>
          </div>

          <p className="intro">
            Knowledge Library hanya bisa diakses oleh admin.
            Masukkan password untuk melanjutkan.
          </p>

          <div className="field">
            <label>ADMIN PASSWORD</label>
            <input
              type="password"
              value={passwordInput}
              onChange={e => setPasswordInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" && passwordInput) {
                  loadFiles(passwordInput);
                }
              }}
              placeholder="Masukkan password admin"
            />
          </div>

          <button
            className="setup"
            disabled={libraryLoading || !passwordInput}
            onClick={() => loadFiles(passwordInput)}
          >
            {libraryLoading ? "CHECKING..." : "LOGIN TO KNOWLEDGE LIBRARY"}
          </button>

          {passwordError && (
            <div className="error">{passwordError}</div>
          )}
        </section>
      ) : (
        <>
          <section className="panel">
            <div className="sectionHead">
              <h2>POKER KNOWLEDGE LIBRARY</h2>
              <span className="muted">
                {files.length} MATERIALS
              </span>
            </div>

            <p className="intro">
              Tambahkan pelajaran dari PDF, ebook, transcript,
              atau catatan pribadi. Materi akan dicari saat kamu
              melakukan review hand setelah selesai.
            </p>

            <button
              className="setup"
              onClick={setupLibrary}
              disabled={setupBusy}
            >
              {setupBusy ? "PREPARING..." : "SET UP KNOWLEDGE LIBRARY"}
            </button>

            {storeId && (
              <div className="notice">
                Vector Store ID: <code>{storeId}</code>
                <br />
                Tambahkan sebagai environment variable
                <b> VECTOR_STORE_ID </b>
                di Vercel, lalu redeploy. Simpan ID ini secara privat.
              </div>
            )}

            <div className="field">
              <label>CATEGORY</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
              >
                {categories.map(c => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="uploadBox">
              <label className="filePicker">
                ＋ CHOOSE FILE (PDF / TXT / MD / DOCX / PPTX)
                <input
                  type="file"
                  accept=".pdf,.txt,.md,.docx,.pptx"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) uploadFile(f);
                    e.currentTarget.value = "";
                  }}
                />
              </label>

              <small>
                Maximum 25 MB per file. Indexing may take a short time.
              </small>
            </div>

            <div className="divider" />

            <h3>PERSONAL NOTES</h3>

            <div className="field">
              <label>NOTE TITLE</label>
              <input
                value={noteTitle}
                onChange={e => setNoteTitle(e.target.value)}
                placeholder="e.g. BTN vs BB 3-bet pot"
              />
            </div>

            <div className="field">
              <label>YOUR LESSON / STRATEGY</label>
              <textarea
                rows={5}
                value={noteText}
                onChange={e => setNoteText(e.target.value)}
                placeholder="Paste your poker lesson, hand-reading notes, rules, or examples..."
              />
            </div>

            <button
              className="setup"
              onClick={saveNote}
              disabled={uploading}
            >
              {uploading ? "SAVING..." : "SAVE PERSONAL NOTE"}
            </button>

            {libraryMessage && (
              <div className="successMsg">{libraryMessage}</div>
            )}

            {libraryError && (
              <div className="error">{libraryError}</div>
            )}
          </section>

          <section className="panel">
            <div className="sectionHead">
              <h2>YOUR MATERIALS</h2>

              <button
                className="textButton"
                onClick={() => loadFiles()}
              >
                REFRESH
              </button>
            </div>

            {libraryLoading ? (
              <p className="muted">Loading library...</p>
            ) : files.length===0 ? (
              <p className="muted">
                Belum ada materi. Setup library, lalu upload pelajaran pertama.
              </p>
            ) : (
              <div className="fileList">
                {files.map(f => (
                  <div className="fileRow" key={f.id}>
                    <div className="fileInfo">
                      <b>{f.filename}</b>
                      <small>
                        {f.attributes?.category || "General"} · {f.status} · {(f.bytes/1024).toFixed(0)} KB
                      </small>
                    </div>

                    <button
                      className="delete"
                      onClick={() => deleteFile(f.id)}
                    >
                      DELETE
                    </button>
                  </div>
                ))}
              </div>
            )}

            {libraryError && (
              <div className="error">{libraryError}</div>
            )}
          </section>

          <button
            className="textButton"
            onClick={logoutAdmin}
          >
            LOG OUT ADMIN
          </button>

          <p className="footnote">
            Materials are stored in your OpenAI Vector Store and used
            only for post-hand review. API and file-search usage may incur charges.
          </p>
        </>
      )}
    </main>
  );
}
