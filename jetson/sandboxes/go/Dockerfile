FROM golang:1.23-bookworm

RUN useradd --create-home --shell /bin/sh runner \
    && mkdir -p /work \
    && chown runner:runner /work

ENV GOCACHE=/tmp/gocache \
    GOMODCACHE=/tmp/gomodcache \
    CGO_ENABLED=0

USER runner
WORKDIR /tmp

CMD ["sh", "-c", "mkdir -p /tmp/workspace && cp -r /work/. /tmp/workspace/ && cd /tmp/workspace && go test -v -timeout 10s ./..."]
