#!/bin/sh
set -eu
mkdir -p scratch
export PYTHONPATH="./scratch/deps:${PYTHONPATH:-}"
python3 scripts/nose.py
python3 scripts/collision.py
