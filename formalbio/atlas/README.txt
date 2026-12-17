The atlas of the Formalizing biology site: the site's dependency map of the records it serves, EXPLORATORY.

records.txt lists the served case records the atlas reads, in its order; tokens.json holds the reagent
rows (Cellosaurus 57.0, CC BY 4.0, and the agent-asserted antibody clones).
outputs/graphs.sha256 holds the sha256 of the graph formalbio builds from them,
outputs/withdraw_<name>.txt the text formalbio prints for the withdrawal with idle, each
control and all controls together, and outputs/states.sha256 the digest of every state of
data/atlas.json. commands.sh reproduces every withdrawal digest. The controls:
  prob: Every line Cellosaurus flags; formalbio withdraw --problematic
  c231: MDA-MB-231, a what-if; formalbio withdraw --token cellosaurus:CVCL_0062
  kchem: The rules for chemical inhibition; formalbio withdraw --contract PERT-CHEM-INHIBITOR
  ppg510: Antibody clone PPG5/10; formalbio withdraw --token antibody_clone:PPG5-10
  coippl: The known post-lysis failure of co-immunoprecipitation; formalbio withdraw --defeater MEAS-COIP-PULLDOWN|MEAS-COIP-PULLDOWN/defeater/0
  chipocc: The known occupancy failure of ChIP; formalbio withdraw --defeater MEAS-CHIP-CHROMATIN|MEAS-CHIP-CHROMATIN/defeater/3

Records are agent-written reconstructions of published claims, never the study's mapping output.
