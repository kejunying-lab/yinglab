#!/usr/bin/env bash
# Reproduce every bench state of the melk case from the command line.
# Needs formalbio 0.1.0.dev0 on the path (the package build of this site, sha256 8df792feca4c),
# installed into a fresh environment after checking its sha256 against data/meta.json.
# Each state is withdrawn from the graph of its variant, and the sha256 of the
# canonical JSON report (sorted keys, compact separators, UTF-8) is compared with
# outputs/states.sha256, which lists the digests in the state order of the site.
# EXPLORATORY: the records are agent-written reconstructions of published claims.
set -euo pipefail
cd "$(dirname "$0")"
if [ "$(formalbio --version)" != "formalbio 0.1.0.dev0" ]; then echo "formalbio 0.1.0.dev0 is needed; found $(formalbio --version)"; exit 1; fi
mkdir -p run
canon() { python3 -c 'import hashlib, json, sys; v = json.load(open(sys.argv[1])); print(hashlib.sha256(json.dumps(v, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest())' "$1"; }
index=0
failed=0
formalbio graph record_wang2014.json --tokens tokens_cellosaurus_57.0.json --outside-l1 --out run/graph_asis.json > /dev/null
for mask in $(seq 0 63); do
  args=()
  if (( mask >> 0 & 1 )); then args+=("--defeater" "PERT-SHRNA/defeater/3"); fi
  if (( mask >> 1 & 1 )); then args+=("--defeater" "PERT-SECOND-REAGENT/defeater/0"); fi
  if (( mask >> 2 & 1 )); then args+=("--defeater" "PERT-CHEM-INHIBITOR/defeater/0"); fi
  if (( mask >> 3 & 1 )); then args+=("--defeater" "STAT-STUDENT-T/defeater/2"); fi
  if (( mask >> 4 & 1 )); then args+=("--defeater" "MEAS-PROLIFERATION-DEATH/defeater/0"); fi
  if (( mask >> 5 & 1 )); then args+=("--problematic"); fi
  formalbio withdraw run/graph_asis.json ${args[@]+"${args[@]}"} --out run/state.json > /dev/null
  want=$(sed -n "$((index + 1))p" outputs/states.sha256 | cut -d" " -f1)
  got=$(canon run/state.json)
  if [ "$got" != "$want" ]; then echo "state $index (asis, mask $mask) differs"; failed=1; fi
  index=$((index + 1))
done
if [ "$failed" = 0 ]; then echo "all $index states equal the site"; else exit 1; fi
