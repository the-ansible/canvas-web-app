#!/bin/sh
# Gateway startup script — starts Vite with the gateway-assigned PORT
# and base path for serving under /apps/canvas/
export VITE_BASE_PATH=/apps/canvas/
exec npx vite --host 0.0.0.0 --port "$PORT" --base /apps/canvas/
