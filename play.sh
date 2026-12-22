#!/bin/bash
cd "$(dirname "$0")" || exit 1
dotnet build -c Release -v quiet || exit 1
dotnet bin/Release/net10.0/Curves.dll &
trap 'kill $!' EXIT
cloudflared tunnel --url http://localhost:5080
