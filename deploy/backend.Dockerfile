# Spring Boot API — build context: repo root (see deploy/docker-compose.yml)
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY backend/pom.xml ./pom.xml
RUN mvn -B -q dependency:go-offline -Dmaven.gitcommitid.skip=true || true
COPY backend/src ./src
# No .git in the image context → skip the git-commit-id plugin; tests run in CI / pre-push, not here.
RUN mvn -B -q package -DskipTests -Dmaven.gitcommitid.skip=true \
    && cp target/cars-backend-*.jar /app.jar

FROM eclipse-temurin:21-jre
# ffmpeg/ffprobe: listing video trim + compression (app.media.ffmpeg-path)
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg curl \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 10001 --home /app app
WORKDIR /app
COPY --from=build /app.jar /app/app.jar
USER app
EXPOSE 8080
# Heap is set from the compose file (JAVA_HEAP), default fits a 8 GB server with everything else on it.
ENV JAVA_HEAP=1536m
ENTRYPOINT ["sh", "-c", "exec java -Xms256m -Xmx${JAVA_HEAP} -XX:+UseG1GC -XX:+ExitOnOutOfMemoryError -Djava.io.tmpdir=/tmp -jar /app/app.jar"]
