#!/bin/bash
cd "$(dirname "$0")" || exit 1
git add -A && git commit -m "Mise a jour de GratGrat"
git push && echo "Envoyé. La mise à jour sera disponible dans quelques minutes."
