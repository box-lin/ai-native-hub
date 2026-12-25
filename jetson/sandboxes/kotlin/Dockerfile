FROM eclipse-temurin:21-jdk

ARG KOTLIN_VERSION=2.0.21
ARG JUNIT_VERSION=1.11.3

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl unzip ca-certificates \
    && curl -fsSL "https://github.com/JetBrains/kotlin/releases/download/v${KOTLIN_VERSION}/kotlin-compiler-${KOTLIN_VERSION}.zip" -o /tmp/kotlin.zip \
    && unzip -q /tmp/kotlin.zip -d /opt \
    && rm /tmp/kotlin.zip \
    && curl -fsSL "https://repo1.maven.org/maven2/org/junit/platform/junit-platform-console-standalone/${JUNIT_VERSION}/junit-platform-console-standalone-${JUNIT_VERSION}.jar" -o /opt/junit-platform-console-standalone.jar \
    && apt-get purge -y --auto-remove curl unzip \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --shell /bin/sh runner \
    && mkdir -p /work \
    && chown runner:runner /work

ENV PATH="/opt/kotlinc/bin:${PATH}" \
    HOME=/tmp

USER runner
WORKDIR /tmp

CMD ["sh", "-c", "mkdir -p /tmp/workspace /tmp/classes && cp -r /work/. /tmp/workspace/ && cd /tmp/workspace && kotlinc *.kt -cp /opt/junit-platform-console-standalone.jar -d /tmp/classes && java -jar /opt/junit-platform-console-standalone.jar execute --class-path /tmp/classes --scan-class-path --disable-ansi-colors"]
