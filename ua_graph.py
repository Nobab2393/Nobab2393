"""Build a module/call graph for this project from Understand-Anything's engine output.

Why this exists instead of using the shipped mapping:

  1. `buildResult()` in `skills/understand/extract-structure-result.mjs` never emits
     `analysis.imports`, so every import edge is silently dropped.
  2. `metrics.importCount` only counts specifiers starting with "." — which means a
     Python `import bt` or `from char import Pose` scores zero.

Together those turn a Python project into 5812 call edges and 0 import edges.

Usage
-----
The engine needs to be built first (see UA_NOTES.md §2), then:

    node <ua>/skills/understand/scan-project.mjs  <repo> /tmp/ua_scan.json
    node <ua>/skills/understand/extract-structure.mjs /tmp/ua_batch.json /tmp/ua_struct.json
    python3 ua_graph.py /tmp/ua_struct.json --scan /tmp/ua_scan.json -o /tmp/ua_graph.json

`extract-structure.mjs` must be the patched copy that keeps `imports` on each result
(UA_NOTES.md §2, bug 1); without it every file resolves to zero imports.
"""
import argparse
import collections
import json
import os


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def build(struct, files, root):
    files = sorted(files)
    file_set = set(files)

    # module name -> path, so `import lbg` can find lesson/lbg.py
    by_mod = {}
    for f in files:
        mod = f[:-3].replace("/", ".")
        by_mod[mod] = f
        by_mod.setdefault(mod.split(".")[-1], f)

    nodes, edges = [], []
    for r in struct["results"]:
        path = r["path"]
        nodes.append({"id": path, "type": "file", "lines": r["totalLines"]})
        for fn in r.get("functions", []):
            nodes.append({
                "id": f"{path}::{fn['name']}",
                "type": "function",
                "lines": fn["endLine"] - fn["startLine"] + 1,
            })

    for r in struct["results"]:
        path = r["path"]
        here = os.path.dirname(path)

        for imp in r.get("imports", []):
            src = imp.get("source", "")
            base = src.split(".")[0]
            sibling = os.path.join(here, base + ".py") if here else base + ".py"
            # a same-directory sibling wins: `import film` in horror/ is horror/film.py
            target = sibling if sibling in file_set else by_mod.get(src) or by_mod.get(base)
            if target and target != path:
                edges.append({"from": path, "to": target,
                              "kind": "imports", "line": imp.get("lineNumber")})

        for e in r.get("callGraph", []):
            a, b = f"{path}::{e['caller']}", f"{path}::{e['callee']}"
            if a != b:
                edges.append({"from": a, "to": b, "kind": "calls",
                              "line": e["lineNumber"]})

    seen, clean = set(), []
    for e in edges:
        key = (e["from"], e["to"], e["kind"])
        if key not in seen:
            seen.add(key)
            clean.append(e)

    return {"nodes": nodes, "edges": clean}


def report(graph):
    imp = [e for e in graph["edges"] if e["kind"] == "imports"]
    calls = [e for e in graph["edges"] if e["kind"] == "calls"]

    incoming = collections.Counter(e["to"] for e in imp)
    outgoing = collections.Counter(e["from"] for e in imp)

    nfiles = sum(1 for n in graph["nodes"] if n["type"] == "file")
    nfuncs = sum(1 for n in graph["nodes"] if n["type"] == "function")
    print(f"nodes: {len(graph['nodes'])}  ({nfiles} files, {nfuncs} functions)")
    print(f"edges: {len(graph['edges'])}  ({len(imp)} imports, {len(calls)} calls)")

    print("\nlayers  (imported-by / imports)")
    rows = [(incoming[f], outgoing[f], f) for f in {e["from"] for e in imp} | {e["to"] for e in imp}]
    for i, o, f in sorted(rows, key=lambda r: (-r[0], r[1], r[2])):
        print(f"  {i:>2} in  {o:>2} out   {f}")

    print("\nmodule dependencies")
    for a, b in sorted({(e["from"], e["to"]) for e in imp}):
        print(f"  {a} -> {b}")

    print("\nbiggest functions")
    fns = [n for n in graph["nodes"] if n["type"] == "function"]
    for n in sorted(fns, key=lambda n: -n["lines"])[:8]:
        print(f"  {n['lines']:>4} lines  {n['id']}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("struct", help="output of extract-structure.mjs (patched to keep imports)")
    ap.add_argument("--scan", help="output of scan-project.mjs; defaults to every .py in struct")
    ap.add_argument("-o", "--out", default="ua_graph.json")
    args = ap.parse_args()

    root = os.path.dirname(os.path.abspath(__file__))
    struct = load(args.struct)
    if args.scan:
        files = [f["path"] for f in load(args.scan)["files"]
                 if f.get("fileCategory") == "code" and f["path"].endswith(".py")]
    else:
        files = [r["path"] for r in struct["results"]]

    graph = build(struct, files, root)
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(graph, f, indent=1)
    report(graph)
    print(f"\nwrote {args.out}")


if __name__ == "__main__":
    main()
