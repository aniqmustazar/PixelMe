# Lukis gambar rujukan iPhone ke out/rujukan: bash scripts/iphone-mockups.sh 1 2 3 4 (helaian) atau s1 .. s10 (skrin penuh 1170 x 2532)
cd "$(dirname "$0")/.."; mkdir -p ../out/rujukan
for n in "$@"; do timeout 40 ./node_modules/electron/dist/electron.exe scripts/gallery-main.cjs --force-device-scale-factor=$([[ $n == s* ]] && echo 3 || echo 1.5) --html=iphone-mockups.html --hash=$n --keluar="$(cygpath -m "$PWD/../out/rujukan/$n.png")" 2>&1 | grep -E 'teks|masa tamat|rror|>'; done
