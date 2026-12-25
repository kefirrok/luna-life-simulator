import express from "express";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { WebSocketServer, WebSocket } from "ws";

const app = express();
const httpServer = createServer(app);
if (process.env.NODE_ENV === "production" || process.env.RENDER === "true") {
  app.use(express.static("dist"));
  app.get(/.*/, (_request, response) => response.sendFile(resolve("dist/index.html")));
} else {
  const { createServer: createViteServer } = await import("vite");
  const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
  app.use(vite.middlewares);
}

type Player = { id: string; name: string; appearance: Record<string, unknown>; position: [number, number, number]; rotation: number; action: string; space: string; chat?: string };
const players = new Map<string, Player>();
const wss = new WebSocketServer({ server: httpServer, path: "/ws", maxPayload: 16_384 });
const worldSpaces = new Set(["city", "cafe", "bank", "market", "pharmacy", "cinema", "library"]);
const isPosition = (value: unknown): value is [number, number, number] =>
  Array.isArray(value) && value.length === 3 && value.every(part => typeof part === "number" && Number.isFinite(part) && Math.abs(part) < 1000);
const boundedNumber = (value: unknown, minimum: number, maximum: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(minimum, Math.min(value, maximum)) : fallback;
const safeColor = (value: unknown, fallback: string) =>
  typeof value === "string" && /^#[\da-f]{6}$/i.test(value) ? value : fallback;
function normalizeAppearance(value: unknown): Record<string, unknown> {
  const raw = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    gender: raw.gender === "man" ? "man" : "woman",
    pack: raw.pack === "mint" ? "mint" : "quaternius",
    age: boundedNumber(raw.age, 18, 80, 28),
    height: boundedNumber(raw.height, 155, 195, 172),
    build: boundedNumber(raw.build, 0, 100, 52),
    shoulders: boundedNumber(raw.shoulders, 0, 100, 50),
    hips: boundedNumber(raw.hips, 0, 100, 50),
    skin: safeColor(raw.skin, "#c98f72"),
    hair: safeColor(raw.hair, "#241815"),
    eyes: safeColor(raw.eyes, "#5a86a3"),
    outfit: safeColor(raw.outfit, "#b7c6b7"),
  };
}
function broadcastPlayers() {
  const message = JSON.stringify({ type: "players", players: [...players.values()] });
  for (const client of wss.clients) if (client.readyState === WebSocket.OPEN) client.send(message);
}

wss.on("connection", (socket) => {
  if (players.size >= 32) { socket.close(1013, "The city is full"); return; }
  const id = crypto.randomUUID();
  socket.send(JSON.stringify({ type: "hello", id }));
  socket.on("message", (raw) => {
    let data: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(raw.toString());
      if (!parsed || typeof parsed !== "object") throw new Error("Message must be an object");
      data = parsed as Record<string, unknown>;
    } catch (error) {
      console.warn("Rejected invalid multiplayer message", error);
      socket.close(1003, "Invalid message");
      return;
    }
    if (data.type === "join") {
      const name = typeof data.name === "string" ? data.name.trim().slice(0, 24) : "";
      const space = typeof data.space === "string" && worldSpaces.has(data.space) ? data.space : "city";
      players.set(id, {
        id,
        name: name || "Житель",
        appearance: normalizeAppearance(data.appearance),
        position: isPosition(data.position) ? data.position : [0, 0, 10],
        rotation: boundedNumber(data.rotation, -Math.PI * 2, Math.PI * 2, 0),
        action: typeof data.action === "string" ? data.action.slice(0, 24) : "Idle",
        space,
      });
      broadcastPlayers();
      return;
    }
    if (data.type === "state" && players.has(id)) {
      const p = players.get(id)!;
      if (isPosition(data.position)) p.position = data.position;
      p.rotation = boundedNumber(data.rotation, -Math.PI * 2, Math.PI * 2, p.rotation);
      if (data.appearance) p.appearance = normalizeAppearance(data.appearance);
      if (typeof data.action === "string") p.action = data.action.slice(0, 24);
      if (typeof data.space === "string" && worldSpaces.has(data.space)) p.space = data.space;
      broadcastPlayers();
      return;
    }
    if (data.type === "chat" && players.has(id)) {
      const p = players.get(id)!;
      const text = typeof data.text === "string" ? data.text.trim().slice(0, 160) : "";
      if (!text) return;
      p.chat = text;
      setTimeout(() => { if (p.chat === text) { p.chat = undefined; broadcastPlayers(); } }, 7000);
      broadcastPlayers();
    }
  });
  socket.on("close", () => {
    players.delete(id);
    broadcastPlayers();
  });
});

const port = Number(process.env.PORT || 5173);
httpServer.listen(port, "0.0.0.0", () => console.log(`LUNA Life Simulator: http://localhost:${port}`));
