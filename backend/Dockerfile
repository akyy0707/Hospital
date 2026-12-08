# syntax=docker/dockerfile:1
# Backend HealHub (ASP.NET Core .NET 10). Build context: thư mục backend/.

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Restore riêng để tận dụng cache layer khi chỉ sửa code.
COPY backend.csproj ./
RUN dotnet restore backend.csproj

COPY . ./
RUN dotnet publish backend.csproj -c Release -o /app/publish /p:UseAppHost=false --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

ENV ASPNETCORE_URLS=http://+:8080 \
    ASPNETCORE_ENVIRONMENT=Production \
    DOTNET_RUNNING_IN_CONTAINER=true

COPY --from=build /app/publish ./

# Thư mục ảnh upload (gắn volume ở docker-compose); chạy bằng user không phải root có sẵn trong image.
RUN mkdir -p /app/wwwroot/uploads/avatars /app/App_Data/lab-results && chown -R $APP_UID /app/wwwroot/uploads /app/App_Data
USER $APP_UID

EXPOSE 8080
ENTRYPOINT ["dotnet", "backend.dll"]
