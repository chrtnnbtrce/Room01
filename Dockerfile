FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY Room01.csproj ./
RUN dotnet restore Room01.csproj

COPY . .
RUN dotnet publish Room01.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

COPY --from=build /app/publish .

ENV ASPNETCORE_ENVIRONMENT=Production
ENV ASPNETCORE_URLS=http://0.0.0.0:10000
ENV RenderHosting=true

EXPOSE 10000

ENTRYPOINT ["dotnet", "Room01.dll"]