# Mulakan claude interaktif dalam konsol tersembunyi dengan hook ujian. Cetak PID.
cd "$(dirname "$0")/../../out/uji-claude"
for v in $(env | grep -oE '^(CLAUDECODE|CLAUDE_CODE_[A-Z_]+|CLAUDE_AGENT[A-Z_]*|CLAUDE_EFFORT|AI_AGENT)' ); do unset $v; done
export PIXELME_DATA="$(cygpath -w "$PWD/../data-uji")"
powershell -NoProfile -Command "(Start-Process -PassThru -WindowStyle Hidden -FilePath (Get-Command claude.exe).Source -ArgumentList '--settings hook.json --model haiku --permission-mode default').Id"
