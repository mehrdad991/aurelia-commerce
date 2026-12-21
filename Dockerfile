# Multi-stage Dockerfile for Aurelia Store.API (ASP.NET Core 10 LTS)
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY ["Store.sln", "./"]
COPY ["Directory.Build.props", "./"]
COPY ["src/Store.Domain/Store.Domain.csproj", "src/Store.Domain/"]
COPY ["src/Store.Application/Store.Application.csproj", "src/Store.Application/"]
COPY ["src/Store.Infrastructure/Store.Infrastructure.csproj", "src/Store.Infrastructure/"]
COPY ["src/Store.API/Store.API.csproj", "src/Store.API/"]
RUN dotnet restore "src/Store.API/Store.API.csproj"

COPY src/ src/
RUN dotnet publish "src/Store.API/Store.API.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "Store.API.dll"]
