from __future__ import annotations

import argparse
import asyncio
import logging
import os
from datetime import datetime, timezone
from typing import Any

from dotenv import load_dotenv

from .sandbox import run_sandbox_job

logger = logging.getLogger(__name__)


def _create_supabase_client() -> Any:
    url = os.getenv("SUPABASE_URL", "").strip()
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not url or not key or "your-project-ref" in url:
        raise RuntimeError("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured.")
    from supabase import create_client

    return create_client(url, key)


async def process_one_job(sb: Any, docker_bin: str, timeout_sec: int) -> bool:
    resp = (
        sb.table("sandbox_jobs")
        .select("*")
        .eq("status", "queued")
        .order("created_at", desc=False)
        .limit(1)
        .execute()
    )
    rows = resp.data or []
    if not rows:
        return False

    job = rows[0]
    job_id = job["id"]
    claim = (
        sb.table("sandbox_jobs")
        .update({"status": "running"})
        .eq("id", job_id)
        .eq("status", "queued")
        .execute()
    )
    if not claim.data:
        return False

    logger.info("Executing sandbox job %s (%s)", job_id, job["language"])
    result = await run_sandbox_job(
        language=job["language"],
        files=job.get("files") or [],
        timeout_sec=timeout_sec,
        docker_bin=docker_bin,
    )
    sb.table("sandbox_jobs").update(
        {
            "status": result.status,
            "stdout": result.stdout,
            "stderr": result.stderr,
            "exit_code": result.exit_code,
            "duration_ms": result.duration_ms,
            "completed_at": datetime.now(timezone.utc).isoformat(),
        }
    ).eq("id", job_id).execute()
    logger.info("Finished sandbox job %s -> %s (%dms)", job_id, result.status, result.duration_ms)
    return True


async def run_loop(once: bool = False) -> None:
    sb = _create_supabase_client()
    docker_bin = os.getenv("DOCKER_BIN", "docker")
    timeout_sec = int(os.getenv("SANDBOX_TIMEOUT_SEC", "15"))
    poll_interval = float(os.getenv("RUNNER_POLL_INTERVAL_SEC", "2"))

    backoff = poll_interval
    while True:
        try:
            handled = await process_one_job(sb, docker_bin=docker_bin, timeout_sec=timeout_sec)
            backoff = poll_interval
            if once:
                return
            if not handled:
                await asyncio.sleep(poll_interval)
        except Exception as exc:
            logger.exception("Runner poll loop error: %s", exc)
            if once:
                raise
            await asyncio.sleep(min(backoff, 30.0))
            backoff *= 2.0


def main() -> None:
    load_dotenv()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    parser = argparse.ArgumentParser(description="AI-Native Hub Jetson Docker sandbox daemon")
    parser.add_argument("--once", action="store_true", help="Process at most one queued job and exit.")
    args = parser.parse_args()
    asyncio.run(run_loop(once=args.once))


if __name__ == "__main__":
    main()
