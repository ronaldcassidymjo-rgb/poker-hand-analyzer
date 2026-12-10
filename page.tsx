"use client";

import { useMemo, useState } from "react";

const ranks = ["A","K","Q","J","10","9","8","7","6","5","4","3","2"];
const suits = ["♠","♥","♦","♣"];
const deck = ranks.flatMap(rank => suits.map(suit => rank + suit));
type Action = "FOLD" | "CALL" | "RAISE";

export default function Home() {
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

  const selected = useMemo(() => [...hole, ...board], [hole, board]);
  const street = board.length === 0 ? "Preflop" : board.length === 3 ? "Flop" : board.length === 4 ? "Turn" : board.length === 5 ? "River" : "Incomplete";
  const valid = hole.length === 2 && [0,3,4,5].includes(board.length) && new Set(selected).size === selected.length;

  function toggle(card: string) {
    setResult(null); setError("");
    if (selected.includes(card)) {
      setHole(hole.filter(c => c !== card));
      setBoard(board.filter(c => c !== card));
      return;
    }
    if (mode === "hole" && hole.length < 2) setHole([...hole, card]);
    if (mode === "board" && board.length < 5) setBoard([...board, card]);
  }

  async function analyze() {
    setLoading(true); setError(""); setResult(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          holeCards: hole, board, street, myStackBB: stack, opponentStackBB: opp,
          position, playersInHand: players, opponentAction, potBeforeActionBB: pot,
          amountToCallBB: call, notes
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed");
      setResult(data.action);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  }

  const cardColor = (card: string) => card.endsWith("♥") || card.endsWith("♦") ? "red" : "black";

  return (
    <main className="shell">
      <header className="topbar">
        <div><div className="eyebrow">PRIVATE STUDY TOOL</div><h1>POKER HAND REVIEW</h1></div>
        <span className="status">POST-HAND</span>
      </header>

      <section className="panel">
        <div className="sectionHead"><h2>01 / SELECT CARDS</h2><span className="muted">{street}</span></div>
        <div className="tabs">
          <button className={mode==="hole"?"tab active":"tab"} onClick={()=>setMode("hole")}>HOLE CARDS <b>{hole.length}/2</b></button>
          <button className={mode==="board"?"tab active":"tab"} onClick={()=>setMode("board")}>BOARD <b>{board.length}/5</b></button>
        </div>
        <div className="selectedRows">
          <div><label>YOUR HAND</label><div className="picked">{hole.map(c=><span key={c} className={`playingCard ${cardColor(c)}`}>{c}</span>)}{hole.length===0&&<span className="placeholder">Select 2 cards</span>}</div></div>
          <div><label>COMMUNITY CARDS</label><div className="picked">{board.map(c=><span key={c} className={`playingCard ${cardColor(c)}`}>{c}</span>)}{board.length===0&&<span className="placeholder">No board cards</span>}</div></div>
        </div>
        <div className="deck">
          {deck.map(card=><button key={card} onClick={()=>toggle(card)} className={`deckCard ${cardColor(card)} ${selected.includes(card)?"chosen":""}`} aria-label={card}>{card}</button>)}
        </div>
        <div className="deckFooter"><span className="muted">Tap to select · tap again to remove</span><button className="textButton" onClick={()=>{setHole([]);setBoard([]);setResult(null);setError("");}}>CLEAR ALL</button></div>
      </section>

      <section className="panel">
        <div className="sectionHead"><h2>02 / HAND DETAILS</h2><span className="muted">All values in BB</span></div>
        <div className="fields two">
          <div className="field"><label>MY STACK</label><input value={stack} onChange={e=>setStack(e.target.value)} inputMode="decimal"/></div>
          <div className="field"><label>OPPONENT STACK</label><input value={opp} onChange={e=>setOpp(e.target.value)} inputMode="decimal"/></div>
          <div className="field"><label>POSITION</label><select value={position} onChange={e=>setPosition(e.target.value)}>{["UTG","MP","CO","BTN","SB","BB"].map(x=><option key={x}>{x}</option>)}</select></div>
          <div className="field"><label>PLAYERS IN HAND</label><select value={players} onChange={e=>setPlayers(e.target.value)}>{["2","3","4","5","6","7","8","9"].map(x=><option key={x}>{x}</option>)}</select></div>
          <div className="field full"><label>OPPONENT ACTION</label><select value={opponentAction} onChange={e=>setOpponentAction(e.target.value)}>{["Check","Bet","Raise","All-in"].map(x=><option key={x}>{x}</option>)}</select></div>
          <div className="field"><label>POT BEFORE ACTION</label><input value={pot} onChange={e=>setPot(e.target.value)} inputMode="decimal"/></div>
          <div className="field"><label>AMOUNT TO CALL</label><input value={call} onChange={e=>setCall(e.target.value)} inputMode="decimal"/></div>
          <div className="field full"><label>NOTES (OPTIONAL)</label><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Opponent tendencies, previous action, tournament stage..." rows={2}/></div>
        </div>
      </section>

      <button className="analyze" disabled={!valid || loading} onClick={analyze}>{loading ? "ANALYZING..." : "ANALYZE HAND  →"}</button>
      {error && <div className="error">{error}</div>}
      {result && <div className="result"><div className="eyebrow">RECOMMENDED ACTION</div><div className={`action ${result.toLowerCase()}`}>{result}</div></div>}
      <p className="footnote">For retrospective study after the hand is complete. Not for decisions during active GGPoker play. Recommendations are AI-generated and are not solver-certified.</p>
    </main>
  );
}
