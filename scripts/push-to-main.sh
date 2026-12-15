#!/usr/bin/env bash
# Pousse le commit local vers main en intégrant les commits distants apparus
# pendant l'exécution du workflow. Plusieurs workflows poussent sur main
# (indexation, pré-rendu, synchronisations) : un push rejeté pour
# non-fast-forward est réessayé après un rebase sur origin/<branche>.
set -euo pipefail

branch="${1:-main}"
attempts="${2:-5}"

for attempt in $(seq 1 "$attempts"); do
  if git push origin "HEAD:$branch"; then
    echo "✔ Push réussi vers $branch (tentative $attempt/$attempts)."
    exit 0
  fi
  if [ "$attempt" -lt "$attempts" ]; then
    echo "Push rejeté (tentative $attempt/$attempts), rebase sur origin/$branch..." >&2
    git pull --rebase origin "$branch"
    sleep $((attempt * 3))
  fi
done

echo "❌ Échec du push vers $branch après $attempts tentatives." >&2
exit 1
