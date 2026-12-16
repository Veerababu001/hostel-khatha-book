# Hostel Katha Book API. Built and tested by CI; see docker-compose.yml to run it.

FROM maven:3-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
# Tests run in their own CI job, so the image build only packages the jar.
RUN --mount=type=cache,target=/root/.m2 mvn -B -q -DskipTests package

FROM eclipse-temurin:21-jre
# Tesseract is needed by the photo (OCR) import of hostellers and room schedules.
RUN apt-get update \
    && apt-get install -y --no-install-recommends tesseract-ocr \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 10001 --create-home hkb
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
USER hkb
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
