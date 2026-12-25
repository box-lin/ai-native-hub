FROM python:3.12-slim

RUN pip install --no-cache-dir pytest==8.3.4 hypothesis==6.122.3 pydantic==2.10.3 \
    && useradd --create-home --shell /bin/sh runner \
    && mkdir -p /work \
    && chown runner:runner /work

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HOME=/tmp

USER runner
WORKDIR /tmp

CMD ["sh", "-c", "mkdir -p /tmp/workspace && cp -r /work/. /tmp/workspace/ && cd /tmp/workspace && pytest -v"]
