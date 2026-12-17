#!/usr/bin/env bash
# Reproduce every atlas withdrawal from the graph built by the site.
# Needs formalbio 0.1.0.dev0 on the path (the package build of this site, sha256 8df792feca4c),
# installed into a fresh environment after checking its sha256 against data/meta.json.
# Each state is withdrawn from outputs/graph_all.json and checked against its build digest.
# with outputs/states.sha256 in the order listed there; each graph is compared with outputs/graphs.sha256.
# EXPLORATORY: the site's dependency map of the records it serves; the records are agent-written reconstructions
# of published claims.
set -euo pipefail
cd "$(dirname "$0")"
if [ "$(formalbio --version)" != "formalbio 0.1.0.dev0" ]; then echo "formalbio 0.1.0.dev0 is needed; found $(formalbio --version)"; exit 1; fi
mkdir -p run
canon() { python3 -c 'import hashlib, json, sys; v = json.load(open(sys.argv[1])); print(hashlib.sha256(json.dumps(v, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest())' "$1"; }
records=()
while IFS= read -r line; do records+=("$line"); done < records.txt
index=0
failed=0
/bin/cp outputs/graph_all.json run/graph_all.json
if [ "$(canon run/graph_all.json)" != "$(grep " graph_all.json$" outputs/graphs.sha256 | cut -d" " -f1)" ]; then echo "the graph differs"; failed=1; fi
for mask in $(seq 0 63); do
  args=()
  if (( mask >> 0 & 1 )); then args+=("--problematic"); fi
  if (( mask >> 1 & 1 )); then args+=("--token" "cellosaurus:CVCL_0062"); fi
  if (( mask >> 2 & 1 )); then args+=("--contract" "PERT-CHEM-INHIBITOR"); fi
  if (( mask >> 3 & 1 )); then args+=("--token" "antibody_clone:PPG5-10"); fi
  if (( mask >> 4 & 1 )); then args+=("--defeater" "MEAS-COIP-PULLDOWN|MEAS-COIP-PULLDOWN/defeater/0"); fi
  if (( mask >> 5 & 1 )); then args+=("--defeater" "MEAS-CHIP-CHROMATIN|MEAS-CHIP-CHROMATIN/defeater/3"); fi
  formalbio withdraw run/graph_all.json ${args[@]+"${args[@]}"} --out run/state.json > /dev/null
  want=$(sed -n "$((index + 1))p" outputs/states.sha256 | cut -d" " -f1)
  got=$(canon run/state.json)
  if [ "$got" != "$want" ]; then echo "state $index (mask $mask) differs"; failed=1; fi
  index=$((index + 1))
done
if [ "$failed" = 0 ]; then echo "every atlas graph and all $index states equal the site"; fi
exit "$failed"
