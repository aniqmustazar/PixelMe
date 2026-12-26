# Lukis galeri: bash scripts/gallery.sh 1.25 [lebih]
cd "$(dirname "$0")/.."; mkdir -p ../out; timeout 30 ./node_modules/electron/dist/electron.exe scripts/gallery-main.cjs --force-device-scale-factor=$1 --hash=$2 --keluar="$(cygpath -m "$PWD/../out/galeri-$1$2.png")" 2>&1 | grep -E 'teks|masa tamat|rror|>' 
