import express from "express";
import { createServer } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { createServer as createViteServer } from "vite";

const app = express();
const httpServer = createServer(app);
const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
app.use(vite.middlewares);

type Player = { id: string; name: string; appearance: unknown; position: number[]; rotation: number; action?: string; chat?: string };
const players = new Map<string, Player>();
const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

wss.on("connection", (socket) => {
  const id = crypto.randomUUID();
  socket.send(JSON.stringify({ type: "hello", id }));
  socket.on("message", (raw) => {
    let data: any;
    try { data = JSON.parse(raw.toString()); } catch { return; }
    if (data.type === "join") {
      players.set(id, { id, name: data.name || "Житель", appearance: data.appearance, position: [0, 0, 4], rotation: 0 });
    }
    if (data.type === "state" && players.has(id)) {
      const p = players.get(id)!;
      p.position = data.position;
      p.rotation = data.rotation;
      p.appearance = data.appearance;
      p.action = data.action;
    }
    if (data.type === "chat" && players.has(id)) {
      const p = players.get(id)!;
      p.chat = data.text;
      setTimeout(() => { if (p.chat === data.text) p.chat = undefined; }, 7000);
    }
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify({ type: "players", players: [...players.values()] }));
    }
  });
  socket.on("close", () => {
    players.delete(id);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify({ type: "players", players: [...players.values()] }));
    }
  });
});

const port = Number(process.env.PORT || 5173);
httpServer.listen(port, "0.0.0.0", () => console.log(`LUNA Life Simulator: http://localhost:${port}`));
