# Monta a aplicação inteira em uma imagem: compila o Angular e o coloca dentro do Quarkus.
FROM node:24-alpine AS interface
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend ./
RUN npx ng build

# Compila com Maven dentro do Docker: o host não precisa de JDK.
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /src
COPY backend/pom.xml .
RUN mvn -B -q dependency:go-offline
COPY backend/src ./src
COPY --from=interface /app/dist/frontend/browser ./src/main/resources/META-INF/resources
# Os testes precisam de um Postgres; rode-os antes com ./mvnw test.
RUN mvn -B -q package -DskipTests

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build --chown=1000:1000 /src/target/quarkus-app/ /app/
USER 1000
EXPOSE 8080
ENTRYPOINT ["java", "-Dquarkus.http.host=0.0.0.0", "-jar", "/app/quarkus-run.jar"]
