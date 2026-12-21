"use client";

import { ShareNetwork } from "@phosphor-icons/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatChance } from "@/lib/format";
import type { Game, Team } from "@/lib/games";

const W = 1200;
const H = 630;

const load = (src?: string) =>
  new Promise<HTMLImageElement | null>((res) => {
    if (!src) return res(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });

async function drawDisc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, home?: Team, away?: Team) {
  const half = (from: number, color: string) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, from, from + Math.PI);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  half(Math.PI * 0.75, home?.color ?? "#2a2a2a");
  half(Math.PI * 1.75, away?.color ?? "#1a1a1a");
  ctx.strokeStyle = "rgb(0 0 0 / .28)";
  ctx.lineWidth = 1.5;
  for (let g = r * 0.36; g < r * 0.97; g += 6) {
    ctx.beginPath();
    ctx.arc(cx, cy, g, 0, Math.PI * 2);
    ctx.stroke();
  }
  const [hl, al] = await Promise.all([load(home?.logo), load(away?.logo)]);
  const s = r * 0.24;
  if (hl) ctx.drawImage(hl, cx - r * 0.42, cy - r * 0.42, s, s);
  if (al) ctx.drawImage(al, cx + r * 0.18, cy + r * 0.18, s, s);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.04, 0, Math.PI * 2);
  ctx.fillStyle = "#0b0b0b";
  ctx.fill();
}

/** Draws the record and the live price on a 1200x630 card and shares it (or downloads the PNG). */
export function ShareCard({ game, question, price }: { game: Game | null; question: string; price: number }) {
  const [busy, setBusy] = useState(false);
  const make = async () => {
    setBusy(true);
    try {
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const ctx = c.getContext("2d");
      if (!ctx) throw new Error("no canvas");
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#232323");
      bg.addColorStop(1, "#0b0b0b");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      await drawDisc(ctx, 880, 315, 250, game?.home, game?.away);
      ctx.fillStyle = "#fff";
      ctx.font = "500 150px Inter, system-ui, sans-serif";
      ctx.fillText(formatChance(price), 72, 330);
      ctx.fillStyle = "rgb(255 255 255 / .6)";
      ctx.font = "500 34px Inter, system-ui, sans-serif";
      ctx.fillText(question.length > 34 ? `${question.slice(0, 33)}...` : question, 76, 400);
      ctx.fillStyle = "#fff";
      ctx.font = "500 40px Inter, system-ui, sans-serif";
      ctx.fillText("[buzzer]", 76, 560);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (!blob) throw new Error("no blob");
      const file = new File([blob], "buzzer.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: question });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "buzzer.png";
        a.click();
        URL.revokeObjectURL(a.href);
      }
    } catch {
      /* share cancelled or canvas tainted: nothing to undo */
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button variant="secondary" size="small" onClick={make} loading={busy} loadingLabel="Drawing" className="gap-6">
      <ShareNetwork size={16} aria-hidden />
      Share
    </Button>
  );
}
