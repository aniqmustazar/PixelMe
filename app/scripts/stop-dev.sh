# Hentikan versi pembangunan yang guna data ujian sahaja.
cd "$(dirname "$0")/.."; D="$(cygpath -m "$PWD/../out/data-uji$PIXELME_UJI")"
[ -f "$D/runtime.json" ] || exit 0
"${PIXELME_EXE:-./node_modules/electron/dist/electron.exe}" $([ -z "$PIXELME_EXE" ] && echo .) --data="$D" --keluar; for i in $(seq 30); do [ -f "$D/runtime.json" ] || break; sleep 0.1; done; sleep 0.4
