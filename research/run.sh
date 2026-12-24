#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p results
work=$(mktemp -d)
g++ -std=c++17 -Wall -Wextra -O3 research/evolve.cpp -o "$work/evolve"
for q in 3 4; do
    for h in 0 0.3 0.6 1 2; do
        "$work/evolve" "$q" 1 32 24 "$h"
    done
done | python3 research/tune.py > results/tuning.txt
for q in 3 4; do
    for h in 0 0.3 0.6 1 2; do
        "$work/evolve" "$q" 1001 256 24 "$h"
    done
done > results/dialects.csv
python3 research/tune.py < results/dialects.csv > results/sensitivity.txt
OPENBLAS_NUM_THREADS=1 python3 research/evaluate.py
for q in 3 4; do
    "$work/evolve" "$q" 2001 256 24 0 probe
done | python3 research/probe.py
for q in 3 4; do
    "$work/evolve" "$q" 3001 256 24 0 schedule
done | OPENBLAS_NUM_THREADS=1 python3 research/schedule.py
"$work/evolve" 3 3001 8 24 0 replay > results/replay.csv
