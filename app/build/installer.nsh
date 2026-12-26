; Tutup PixelMe dengan elok dahulu: .exe yang sedang jalan terkunci.
!macro customCheckAppRunning
  ${if} ${FileExists} "$INSTDIR\PixelMe.exe"
    nsExec::Exec '"$INSTDIR\PixelMe.exe" --keluar'
    Pop $0
    Sleep 1000
  ${endIf}
  nsExec::Exec '"$SYSDIR\taskkill.exe" /F /IM PixelMe.exe'
  Pop $0
  nsExec::Exec '"$SYSDIR\taskkill.exe" /F /IM pixelme-helper.exe'
  Pop $0
  Sleep 300
!macroend

; Pasang semula dan kemas kini menghantar --updated, jadi hook dan mula bersama Windows kekal.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    nsExec::Exec '"$INSTDIR\PixelMe.exe" --buang-hook'
    Pop $0
    ${if} $0 != 0
      MessageBox MB_OK|MB_ICONEXCLAMATION "Hook PixelMe tak dapat dibuang dari tetapan Claude Code atau Codex, sebab fail itu tak boleh dibaca. Fail itu tak disentuh. Buang sendiri baris yang ada perkataan pixelme-helper.exe."
    ${endIf}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "PixelMe"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "PixelMe"
    Sleep 300
  ${endIf}
!macroend
