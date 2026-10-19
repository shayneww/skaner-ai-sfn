#!/bin/sh
set -eu

ollama serve &
server_pid=$!
trap 'kill "$server_pid"; wait "$server_pid"' TERM INT

until ollama list >/dev/null 2>&1; do
    kill -0 "$server_pid" 2>/dev/null || exit 1
    sleep 1
done

if ! ollama show "$OLLAMA_MODEL" >/dev/null 2>&1; then
    ollama pull "$OLLAMA_MODEL" || { kill "$server_pid"; exit 1; }
fi
wait "$server_pid"
