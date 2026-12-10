#!/usr/bin/env bash
# Universal Kids · zusätzliches Tor vor jedem Push auf main (lokal). Veröffentlicht nichts.
# node --check, Sperrnamen-Suche, Fremdmarken-Suche, Geheimnis-Suche, noindex/robots, Login aus.
set -u
cd "$(dirname "$0")/.." || exit 2
fail=0; ok(){ echo "OK    $*"; }; bad(){ echo "FEHL  $*"; fail=1; }
files=$(git ls-files 2>/dev/null; [ -f main.js ] && echo main.js)
js=$(printf '%s\n' $files | sort -u | grep -E '\.(js|mjs|cjs)$')
n=0; for f in $js; do [ -f "$f" ] || continue; node --check "$f" 2>/dev/null || bad "node --check $f"; n=$((n+1)); done; ok "node --check ($n Dateien)"
txt=$(printf '%s\n' $files | sort -u | grep -vE '\.(png|woff2|jpg|ico)$' | grep -vE '^(scripts/check.sh|scripts/gate-kids.sh|tests/)')
J(){ printf '%s' "$@"; }
B="$(J Jo rin)|$(J Tes sa)|$(J Be ro)|$(J Mi rel)|$(J Salz lerche)|$(J Fa ye)|$(J Rag nar)|$(J Ste lla)|$(J Ava tarin)|$(J Odys sey)"
P="$(J Ägäis -Kapitän)|$(J Captain\ Barba rossa)|$(J Meister in\ der\ vier\ Elemente)|$(J Meister\ der\ vier\ Elemente)|$(J Raum schiff)|$(J Flug gerät)"
h=$(for f in $txt; do [ -f "$f" ] && grep -HnIE "(^|[^[:alnum:]_])($B)($|[^[:alnum:]_])|$P" "$f"; done)
# bekannte Base64-Falschtreffer (Fa..ye in eingebetteten Bilddaten) zählen nicht
h2=$(printf '%s\n' "$h" | grep -v '^$' | grep -vE 'data:image|base64' || true)
[ -z "$h2" ] && ok "Sperrnamen-Suche sauber ($(printf '%s\n' "$h" | grep -c . ) Base64-Falschtreffer ignoriert)" || { bad "Sperrnamen:"; echo "$h2" | cut -c1-200; }
F="$(J po kemon)|$(J po kémon)|$(J poke ball)|$(J pika chu)"
fh=$(for f in $(printf '%s\n' $files | sort -u | grep -vE '\.(png|woff2)$' | grep -v '^scripts/gate-kids.sh'); do [ -f "$f" ] && grep -HnIiE "$F" "$f"; done)
[ -z "$fh" ] && ok "keine Fremdmarken-Begriffe" || { bad "Fremdmarken:"; echo "$fh" | cut -c1-200; }
S="service_role\"?[[:space:]]*[:=][[:space:]]*\"ey|$(J gh p_)[A-Za-z0-9]{20}|$(J gh o_)[A-Za-z0-9]{20}|$(J sk _live)|BEGIN (RSA|OPENSSH|EC) PRIVATE|eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.ey|AKIA[0-9A-Z]{16}|password[[:space:]]*[:=][[:space:]]*['\"][^'\"]{4,}"
sh=$(for f in $(printf '%s\n' $files | sort -u | grep -vE '\.(png|woff2)$' | grep -v '^scripts/gate-kids.sh'); do [ -f "$f" ] && grep -HnIE "$S" "$f"; done)
[ -z "$sh" ] && ok "Geheimnis-Suche sauber" || { bad "mögliche Geheimnisse:"; echo "$sh" | cut -c1-120; }
grep -q '"enabled": false' src/save/supabase.json && grep -q 'SUPABASE_URL_PLATZHALTER' src/save/supabase.json && ok "Login aus (Platzhalter, enabled:false)" || bad "supabase.json nicht im Platzhalter-Zustand"
grep -q '<meta name="robots" content="noindex, nofollow">' index.html && grep -qE '^Disallow: /$' robots.txt && ok "noindex + robots Disallow" || bad "noindex/robots"
ext=$(grep -noE "https?://[^\"' )]+" index.html main.js sw.js manifest.webmanifest | grep -vE 'rob088\.github\.io/universal-kids/|www\.w3\.org/' || true)
[ -z "$ext" ] && ok "keine externen Adressen in index/main/sw/manifest" || { bad "externe Adressen:"; echo "$ext"; }
echo; [ $fail = 0 ] && echo "KIDS-TOR: GRÜN" || echo "KIDS-TOR: ROT"; exit $fail
