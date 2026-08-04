FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["QR.Backend.csproj", "./"]
RUN dotnet restore "QR.Backend.csproj"
COPY . .
WORKDIR "/src/"
RUN dotnet build "QR.Backend.csproj" -c Release -o /app/build
RUN dotnet publish "QR.Backend.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "QR.Backend.dll"]
