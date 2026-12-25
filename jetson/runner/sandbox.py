from __future__ import annotations

import asyncio
import os
import tempfile
import time
import uuid
from dataclasses import dataclass
from pathlib import Path, PurePosixPath
from typing import Mapping, Sequence

SUPPORTED_LANGUAGES = frozenset({"go", "kotlin", "python"})


@dataclass(frozen=True)
class SandboxResult:
    status: str  # "passed" | "failed" | "timeout" | "error"
    stdout: str
    stderr: str
    exit_code: int | None
    duration_ms: int


def validate_relative_path(raw_path: str) -> PurePosixPath:
    """Reject absolute paths, empty paths, and any `..` traversal attempts."""
    cleaned = raw_path.strip().replace("\\", "/")
    if not cleaned:
        raise ValueError("Sandbox file path must not be empty.")
    p = PurePosixPath(cleaned)
    if p.is_absolute():
        raise ValueError(f"Absolute sandbox file paths are forbidden: {raw_path!r}")
    if ".." in p.parts:
        raise ValueError(f"Path traversal is forbidden in sandbox files: {raw_path!r}")
    if len(p.parts) == 0 or p.parts == (".",):
        raise ValueError(f"Invalid sandbox file path: {raw_path!r}")
    return p


def build_docker_command(
    language: str,
    job_dir: Path | str,
    docker_bin: str = "docker",
    container_name: str | None = None,
) -> list[str]:
    if language not in SUPPORTED_LANGUAGES:
        raise ValueError(f"Unsupported sandbox language: {language!r}")
    name = container_name or f"kata-{language}-{uuid.uuid4().hex[:12]}"
    return [
        docker_bin,
        "run",
        "--rm",
        "--name",
        name,
        "--network=none",
        "--memory=1.5g",
        "--cpus=2",
        "--pids-limit=64",
        "--read-only",
        "--tmpfs",
        "/tmp:rw,exec,nosuid,size=256m",
        "-v",
        f"{Path(job_dir).resolve()}:/work:ro",
        f"kata-{language}:arm64",
    ]


def _materialize_files(job_dir: Path, files: Sequence[Mapping[str, str]]) -> None:
    root = job_dir.resolve()
    for entry in files:
        rel = validate_relative_path(str(entry["path"]))
        dest = (root / rel).resolve()
        if root not in dest.parents:
            raise ValueError(f"Resolved path escapes sandbox directory: {entry['path']!r}")
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(str(entry.get("content", "")), encoding="utf-8")
        os.chmod(dest, 0o644)


async def _force_remove_container(docker_bin: str, container_name: str) -> None:
    proc = await asyncio.create_subprocess_exec(
        docker_bin,
        "rm",
        "-f",
        container_name,
        stdout=asyncio.subprocess.DEVNULL,
        stderr=asyncio.subprocess.DEVNULL,
    )
    await proc.wait()


async def run_sandbox_job(
    language: str,
    files: Sequence[Mapping[str, str]],
    timeout_sec: int = 15,
    docker_bin: str = "docker",
) -> SandboxResult:
    if language not in SUPPORTED_LANGUAGES:
        return SandboxResult(
            status="error",
            stdout="",
            stderr=f"Unsupported language: {language}",
            exit_code=None,
            duration_ms=0,
        )

    container_name = f"kata-{language}-{uuid.uuid4().hex[:12]}"
    start = time.monotonic()

    try:
        with tempfile.TemporaryDirectory(prefix="kata-job-") as tmp:
            job_dir = Path(tmp)
            os.chmod(job_dir, 0o755)
            _materialize_files(job_dir, files)
            cmd = build_docker_command(
                language=language,
                job_dir=job_dir,
                docker_bin=docker_bin,
                container_name=container_name,
            )

            proc = await asyncio.create_subprocess_exec(
                *cmd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
            )
            try:
                stdout_bytes, stderr_bytes = await asyncio.wait_for(
                    proc.communicate(),
                    timeout=timeout_sec,
                )
            except asyncio.TimeoutError:
                await _force_remove_container(docker_bin, container_name)
                proc.kill()
                await proc.wait()
                elapsed_ms = int((time.monotonic() - start) * 1000)
                return SandboxResult(
                    status="timeout",
                    stdout="",
                    stderr=f"Sandbox execution timed out after {timeout_sec}s; container forcefully removed.",
                    exit_code=None,
                    duration_ms=elapsed_ms,
                )

            elapsed_ms = int((time.monotonic() - start) * 1000)
            stdout = stdout_bytes.decode("utf-8", errors="replace")[:32_000]
            stderr = stderr_bytes.decode("utf-8", errors="replace")[:32_000]
            status = "passed" if proc.returncode == 0 else "failed"
            return SandboxResult(
                status=status,
                stdout=stdout,
                stderr=stderr,
                exit_code=proc.returncode,
                duration_ms=elapsed_ms,
            )
    except ValueError as exc:
        elapsed_ms = int((time.monotonic() - start) * 1000)
        return SandboxResult(
            status="error",
            stdout="",
            stderr=str(exc),
            exit_code=None,
            duration_ms=elapsed_ms,
        )
    except Exception as exc:
        elapsed_ms = int((time.monotonic() - start) * 1000)
        return SandboxResult(
            status="error",
            stdout="",
            stderr=f"Sandbox runner failure: {exc}",
            exit_code=None,
            duration_ms=elapsed_ms,
        )
