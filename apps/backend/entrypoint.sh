#!/bin/sh
set -eu
: "${DATABASE_URL:?DATABASE_URL wajib diisi}"
: "${JWT_SECRET:?JWT_SECRET wajib diisi}"
exec node dist/index.js
