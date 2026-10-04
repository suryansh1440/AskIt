import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:8000";
    socket = io(wsUrl, {
      path: "/ws/socket.io",
      transports: ["websocket", "polling"],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
  }
  return socket;
}

export interface ProgressEvent {
  job_id: string;
  stage: string;
  message: string;
  data: Record<string, any>;
}

export function watchJob(
  jobId: string,
  onProgress: (event: ProgressEvent) => void,
  onDone: (data: Record<string, any>) => void
): () => void {
  const sock = getSocket();

  const handleConnect = () => {
    sock.emit("join_job", { job_id: jobId });
  };

  if (sock.connected) {
    sock.emit("join_job", { job_id: jobId });
  } else {
    sock.on("connect", handleConnect);
  }

  const progressHandler = (event: ProgressEvent) => {
    if (event.job_id !== jobId) return;
    if (event.stage === "done") {
      onDone(event.data || {});
    } else {
      onProgress(event);
    }
  };

  sock.on("progress", progressHandler);

  return () => {
    sock.off("connect", handleConnect);
    sock.off("progress", progressHandler);
  };
}
