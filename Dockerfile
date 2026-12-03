# syntax=docker/dockerfile:1

# Etapa de build: compila el backend con Maven y JDK 21.
FROM docker.io/library/maven:3.9-eclipse-temurin-21-alpine AS build
WORKDIR /app
COPY backend/pom.xml ./
COPY backend/src ./src
RUN mvn -q -DskipTests clean package

# Etapa final: solo JRE 21 sobre Alpine para mantener la imagen liviana.
FROM docker.io/library/eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S spring && adduser -S spring -G spring
USER spring:spring
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
