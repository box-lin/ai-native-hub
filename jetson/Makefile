.PHONY: sync test dry-run build-sandboxes install-systemd

sync:
	uv sync

test:
	uv run pytest -v

dry-run:
	uv run python -m sentinel.pipeline --dry-run --mock-agy --offline --limit 3

build-sandboxes:
	docker build -t kata-go:arm64 sandboxes/go
	docker build -t kata-python:arm64 sandboxes/python
	docker build -t kata-kotlin:arm64 sandboxes/kotlin

install-systemd:
	./install.sh
