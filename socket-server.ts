// socket-server.ts
import { createServer } from "http";
import { Server, Socket } from "socket.io";

const httpServer = createServer();
const io = new Server(httpServer, {
  path: "/api/socket",
  transports: ["websocket"],
  cors: { origin: "*" },
});

/* ---------- Types ---------- */

type ShapeType =
  | "rectangle"
  | "circle"
  | "text"
  | "pen"
  | "arrow-straight"
  | "arrow-elbow"
  | "arrow-curve";

interface JoinBoardPayload {
  boardId: string;
  userId: string;
  username?: string;
}

interface CursorMovePayload {
  boardId: string;
  userId: string;
  username: string;
  x: number;
  y: number;
  color: string;
}

interface ShapeAddPayload {
  boardId: string;
  userId: string;
  shape: unknown; // server hanya forward
}

interface ShapeUpdatePayload {
  boardId: string;
  userId: string;
  id: string;
  updates: unknown; // server hanya forward
}

interface ShapeRemovePayload {
  boardId: string;
  userId: string;
  id: string;
}

interface ShapePreviewPayload {
  boardId: string;
  userId: string;
  shape: unknown; // server hanya forward
}

interface ArrowPreviewPayload {
  boardId: string;
  userId: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  type: ShapeType; // client kirim salah satu arrow-*
}

interface ArrowPreviewClearPayload {
  boardId: string;
  userId: string;
}

interface PenPreviewPayload {
  boardId: string;
  userId: string;
  pathData: string;
  color: string;
  strokeWidth: number;
}

interface ClearAllPayload {
  boardId: string;
  userId?: string | { id?: string };
}

type ClientMeta = {
  boardId: string;
  userId: string;
  username?: string;
};

/* ---------- Helpers ---------- */

const clients = new Map<string, ClientMeta>();
const room = (boardId: string) => `board:${boardId}`;

function getBoardId(data: unknown): string | null {
  if (typeof data !== "object" || data === null) return null;
  const v = (data as { boardId?: unknown }).boardId;
  return typeof v === "string" ? v : null;
}

/* ---------- Handlers ---------- */

io.on("connection", (socket: Socket) => {
  socket.on("join-board", (p: JoinBoardPayload) => {
    if (!p?.boardId || !p?.userId) return;
    clients.set(socket.id, {
      boardId: p.boardId,
      userId: p.userId,
      username: p.username,
    });
    socket.join(room(p.boardId));
    socket
      .to(room(p.boardId))
      .emit("user-join", { userId: p.userId, username: p.username });
  });

  socket.on("cursor-move", (p: CursorMovePayload) => {
    const bid = getBoardId(p);
    if (!bid) return;
    socket.to(room(bid)).emit("cursor-move", p);
  });

  socket.on("shape-add", (p: ShapeAddPayload) => {
    const bid = getBoardId(p);
    if (!bid) return;
    socket.to(room(bid)).emit("shape-add", p);
  });

  socket.on("shape-update", (p: ShapeUpdatePayload) => {
    const bid = getBoardId(p);
    if (!bid) return;
    socket.to(room(bid)).emit("shape-update", p);
  });

  socket.on("shape-remove", (p: ShapeRemovePayload) => {
    const bid = getBoardId(p);
    if (!bid) return;
    socket.to(room(bid)).emit("shape-remove", p);
  });

  socket.on("shape-preview", (p: ShapePreviewPayload) => {
    const bid = getBoardId(p);
    if (!bid) return;
    socket.to(room(bid)).emit("shape-preview", p);
  });

  socket.on("arrow-preview", (p: ArrowPreviewPayload) => {
    const bid = getBoardId(p);
    if (!bid) return;
    socket.to(room(bid)).emit("arrow-preview", p);
  });

  socket.on("arrow-preview-clear", (p: ArrowPreviewClearPayload) => {
    const bid = getBoardId(p);
    if (!bid) return;
    socket.to(room(bid)).emit("arrow-preview-clear", p);
  });

  socket.on("pen-preview", (p: PenPreviewPayload) => {
    const bid = getBoardId(p);
    if (!bid) return;
    socket.to(room(bid)).emit("pen-preview", p);
  });

  socket.on("clear-all", (p: ClearAllPayload) => {
    const bid = getBoardId(p);
    if (!bid) return;
    const userId =
      typeof p.userId === "object" && p.userId !== null
        ? typeof (p.userId as { id?: unknown }).id === "string"
          ? (p.userId as { id: string }).id
          : ""
        : typeof p.userId === "string"
        ? p.userId
        : "";
    socket.to(room(bid)).emit("clear-all", { boardId: bid, userId });
  });

  socket.on("disconnect", () => {
    const meta = clients.get(socket.id);
    if (meta) {
      socket
        .to(room(meta.boardId))
        .emit("user-leave", { userId: meta.userId, username: meta.username });
      socket.to(room(meta.boardId)).emit("user-disconnected", meta.userId);
      clients.delete(socket.id);
    }
  });
});

httpServer.listen(3001, () => {
  console.log("🔌 Socket server running on :3001 (path: /api/socket)");
});
