# Mulakan versi pembangunan dengan data ujian sendiri: bash scripts/run-dev.sh [hujah electron tambahan]
cd "$(dirname "$0")/.."; mkdir -p ../out; D="$(cygpath -m "$PWD/../out/data-uji$PIXELME_UJI")"; E="${PIXELME_EXE:-./node_modules/electron/dist/electron.exe}"; T=$([ -z "$PIXELME_EXE" ] && echo .)
bash scripts/stop-dev.sh
mkdir -p "$D"; node -e 'const f=process.argv[1],{existsSync:a,readFileSync:b,writeFileSync:c}=require("fs");const t=a(f)?JSON.parse(b(f,"utf8")):{};(t.notifikasi??={}).bunyi=false;c(f,JSON.stringify(t))' "$D/tetapan.json" # ujian tak berbunyi
echo "---- $*" > "$D/log.txt"
("$E" $T --data="$D" --remote-debugging-port=$([ -z "$PIXELME_UJI" ] && echo 9333 || echo 9343) "$@" > ../out/uji$PIXELME_UJI.log 2>&1 &)
for i in $(seq 40); do grep -q 'avatar nampak' "$D/log.txt" && break; sleep 0.1; done
