import logging
from typing import Optional, Dict, Any
import socketio
from fastapi import FastAPI

logger = logging.getLogger("askit.socket")

# Create asynchronous Socket.IO server with ASGI support
sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins="*",  # Can be restricted to settings.FRONTEND_URL in production
    logger=False,
    engineio_logger=False,
)

socket_app = socketio.ASGIApp(sio, socketio_path="")


def mount_socketio(app: FastAPI) -> None:
    """Mount the Socket.IO ASGI app onto FastAPI under /ws/socket.io and /ws."""
    app.mount("/ws/socket.io", socket_app)
    app.mount("/ws", socket_app)
    logger.info("Socket.IO server mounted at /ws and /ws/socket.io")


@sio.event
async def connect(sid: str, environ: dict, auth: Optional[dict] = None):
    logger.info(f"Socket client connected: {sid}")


@sio.event
async def disconnect(sid: str):
    logger.info(f"Socket client disconnected: {sid}")


@sio.event
async def join_job(sid: str, data: dict):
    """
    Client joins room 'job_{job_id}' to receive real-time progress updates for a query.
    """
    job_id = data.get("job_id") if isinstance(data, dict) else None
    if job_id:
        room_name = f"job_{job_id}"
        await sio.enter_room(sid, room_name)
        logger.info(f"Client {sid} joined room {room_name}")
        await sio.emit("joined", {"job_id": job_id, "status": "subscribed"}, to=sid)


import json


async def emit_progress(
    job_id: Optional[str],
    stage: str,
    message: str,
    data: Optional[Dict[str, Any]] = None,
):
    """
    Broadcasts a progress transition event to all clients watching the job.
    Called progressively from LangGraph nodes.
    """
    if not job_id:
        return

    try:
        room_name = f"job_{job_id}"
        serializable_data = {}
        if data:
            try:
                serializable_data = json.loads(json.dumps(data, default=str))
            except Exception:
                serializable_data = {}

        payload = {
            "job_id": job_id,
            "stage": stage,
            "message": message,
            "data": serializable_data,
        }
        await sio.emit("progress", payload, room=room_name)
        logger.info(f"[Socket progress] job={job_id} stage={stage}: {message}")
    except Exception as e:
        logger.warning(f"Failed to emit socket progress for job {job_id}: {e}")
