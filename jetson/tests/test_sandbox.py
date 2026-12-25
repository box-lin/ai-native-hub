from __future__ import annotations

import asyncio
from pathlib import Path
from unittest.mock import AsyncMock, patch

import pytest

from runner.sandbox import (
    build_docker_command,
    run_sandbox_job,
    validate_relative_path,
)


def test_build_docker_command_security_flags(tmp_path: Path) -> None:
    cmd = build_docker_command("go", tmp_path, container_name="kata-test-123")
    assert cmd[0:3] == ["docker", "run", "--rm"]
    assert "--network=none" in cmd
    assert "--memory=1.5g" in cmd
    assert "--cpus=2" in cmd
    assert "--pids-limit=64" in cmd
    assert "--read-only" in cmd
    assert f"{tmp_path.resolve()}:/work:ro" in cmd
    assert cmd[-1] == "kata-go:arm64"


@pytest.mark.parametrize(
    "bad_path",
    [
        "../etc/passwd",
        "subdir/../../secret.txt",
        "/etc/shadow",
        "",
        ".",
    ],
)
def test_validate_relative_path_rejects_traversal(bad_path: str) -> None:
    with pytest.raises(ValueError):
        validate_relative_path(bad_path)


def test_validate_relative_path_allows_nested_source() -> None:
    rel = validate_relative_path("pkg/limiter/limiter_test.go")
    assert str(rel) == "pkg/limiter/limiter_test.go"


async def test_run_sandbox_job_rejects_traversal_before_docker() -> None:
    res = await run_sandbox_job(
        language="python",
        files=[{"path": "../escape.py", "content": "print('nope')"}],
    )
    assert res.status == "error"
    assert "traversal" in res.stderr.lower()


async def test_run_sandbox_job_timeout_forces_container_cleanup() -> None:
    fake_proc = AsyncMock()
    fake_proc.returncode = None
    fake_proc.kill = lambda: None
    fake_proc.wait = AsyncMock(return_value=0)

    async def slow_communicate() -> tuple[bytes, bytes]:
        await asyncio.sleep(5)
        return (b"", b"")

    fake_proc.communicate = slow_communicate

    rm_mock = AsyncMock()
    with (
        patch("runner.sandbox.asyncio.create_subprocess_exec", return_value=fake_proc),
        patch("runner.sandbox._force_remove_container", rm_mock),
    ):
        res = await run_sandbox_job(
            language="go",
            files=[{"path": "main_test.go", "content": "package main\n"}],
            timeout_sec=0.05,
        )

    assert res.status == "timeout"
    assert res.exit_code is None
    rm_mock.assert_awaited_once()
