import asyncio
import sys
import httpx
import socketio
from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.user import User
from app.models.dataset import Dataset
from app.core.security import create_access_token

if sys.stdout.encoding != "utf-8":
    sys.stdout.reconfigure(encoding="utf-8")

async def test_socketio_flow():
    # 1. Get user and dataset
    async with AsyncSessionLocal() as session:
        user = (await session.execute(select(User))).scalars().first()
        dataset = (await session.execute(select(Dataset))).scalars().first()
        if not user or not dataset:
            print("❌ User or dataset missing.")
            return

        token = create_access_token(str(user.id))
        dataset_id = str(dataset.id)

    print(f"Testing with User: {user.email}, Dataset: {dataset.name} ({dataset_id})")

    # 2. Setup Socket.IO Client
    sio = socketio.AsyncClient()
    received_events = []
    done_future = asyncio.get_event_loop().create_future()

    @sio.event
    async def connect():
        print("[CONNECTED] Socket.IO connected successfully!")

    @sio.event
    async def progress(data):
        print(f"  [Socket Event] Stage: {data.get('stage')} | Message: {data.get('message')}")
        received_events.append(data)
        if data.get("stage") == "done":
            if not done_future.done():
                done_future.set_result(data)

    @sio.event
    async def disconnect():
        print("[DISCONNECTED] Socket.IO disconnected.")

    # Connect to the FastAPI server at http://localhost:8000
    # The ASGI app is mounted at /ws/socket.io
    await sio.connect(
        "http://localhost:8000",
        socketio_path="/ws/socket.io",
        transports=["polling", "websocket"],
    )

    # 3. Post query to get job_id
    question = "What are the total sales by country?"
    print(f"\nSubmitting query: '{question}'...")
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "http://localhost:8000/conversations/query",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "dataset_id": dataset_id,
                "question": question,
            },
            timeout=30.0,
        )

    assert response.status_code == 200, f"Query trigger failed: {response.text}"
    resp_data = response.json()
    job_id = resp_data["job_id"]
    print(f"[OK] Query started! job_id = {job_id}")

    # 4. Join the job room
    await sio.emit("join_job", {"job_id": job_id})
    print(f"Joined room job_{job_id}, awaiting real-time events...")

    # 5. Wait for 'done' event with timeout
    try:
        final_event = await asyncio.wait_for(done_future, timeout=45.0)
        print("\n[SUCCESS] Received final 'done' event!")
        data = final_event.get("data", {})
        print(f"Generated SQL: {data.get('sql')}")
        print(f"Rows count: {len(data.get('rows', []))}")
        print(f"Chart spec type: {data.get('chart_spec', {}).get('chart_type') if data.get('chart_spec') else None}")
        print(f"Evidence confidence: {data.get('evidence', {}).get('confidence') if data.get('evidence') else None}")
        print(f"Analysis summary: {data.get('analysis_summary')[:100] if data.get('analysis_summary') else None}...")
    except asyncio.TimeoutError:
        print("[ERROR] Timed out waiting for done event.")

    print(f"\nTotal stages recorded: {[e.get('stage') for e in received_events]}")
    await sio.disconnect()

if __name__ == "__main__":
    asyncio.run(test_socketio_flow())
