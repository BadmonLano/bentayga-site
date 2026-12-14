#!/usr/bin/env python3
"""Build the public-safe widget feed (widget_data.json) from copies of the Flow Cycle site data.

Runs server-side only (GitHub Actions). The browser never reads the raw Flow files.
Inputs (copies under src/, or live URLs with --live):
  current_state.json    -> score            (site: index.html fetchCurrentState, score = current_state.json .score)
  editorial_calls.json  -> phase            (site: calls.phase.value; falls back to current_state.json .phase)
  chart_history.json    -> daily score list (sparkline)
Output keys only: phase, score, ladder, position_index, updated_at, sparkline.
No formulas, indicator names or inputs are carried over.
"""
import json, os, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "src")
LIVE = "https://theflowcycle.com/data/"
LADDER = ['Anger', 'Depression', 'Capitulation', 'Panic', 'Denial', 'Anxiety',
          'Complacency', 'Disbelief', 'Hope', 'Optimism', 'Belief', 'Thrill', 'Euphoria']  # site PHASE_ORDER
SPARK_DAYS = 30

def load(name, live):
    if live:
        with urllib.request.urlopen(LIVE + name, timeout=30) as r:
            return json.load(r)
    with open(os.path.join(SRC, name), encoding="utf-8") as f:
        return json.load(f)

def main():
    live = "--live" in sys.argv
    cs = load("current_state.json", live)
    ec = load("editorial_calls.json", live)
    ch = load("chart_history.json", live)
    score = int(round(float(cs["score"])))
    phase = ((ec.get("calls") or {}).get("phase") or {}).get("value") or cs.get("phase")
    pos = LADDER.index(phase) if phase in LADDER else -1
    rows = [r for r in ch if isinstance(r, dict) and r.get("index") is not None]
    spark = [{"date": r["date"], "score": int(round(float(r["index"])))} for r in rows[-SPARK_DAYS:]]
    out = {
        "phase": phase,
        "score": score,
        "ladder": LADDER,
        "position_index": pos,
        "updated_at": cs.get("_updated"),
        "sparkline": spark,
    }
    out_path = os.path.join(HERE, "..", "..", "assets", "flow-widget", "widget_data.json")
    if pos < 0:
        raise SystemExit("phase not on ladder; keeping previous widget_data.json")
    with open(os.path.normpath(out_path), "w", encoding="utf-8") as f:
        json.dump(out, f, indent=2)
    print(json.dumps({k: v for k, v in out.items() if k != "sparkline"}), "sparkline:", len(spark))

if __name__ == "__main__":
    main()
