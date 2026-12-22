!include "WinMessages.nsh"

!macro customInstall
  CreateDirectory "$INSTDIR\bin"
  Delete "$INSTDIR\bin\stretchly.cmd"
  ClearErrors
  FileOpen $0 "$INSTDIR\bin\liamcare.cmd" w
  ${if} ${Errors}
    DetailPrint "LiamCare: failed to create CLI shim at $INSTDIR\bin\liamcare.cmd"
  ${else}
    FileWrite $0 "@echo off$\r$\nsetlocal$\r$\nset $\"LIAMCARE_EXE=%~dp0..\LiamCare.exe$\"$\r$\ntasklist /FI $\"IMAGENAME eq LiamCare.exe$\" 2>NUL | find /I $\"LiamCare.exe$\" >NUL$\r$\nif errorlevel 1 ($\r$\n  powershell -NoProfile -Command $\"Start-Process -FilePath $$env:LIAMCARE_EXE$\"$\r$\n) else ($\r$\n  $\"%LIAMCARE_EXE%$\" %*$\r$\n)$\r$\n"
    FileClose $0
  ${endif}

  ${if} $installMode == "all"
    EnVar::SetHKLM
  ${else}
    EnVar::SetHKCU
  ${endif}
  EnVar::AddValue "Path" "$INSTDIR\bin"
  Pop $0

  SendMessage ${HWND_BROADCAST} ${WM_WININICHANGE} 0 "STR:Environment" /TIMEOUT=5000
!macroend

!macro customUnInstall
  Delete "$INSTDIR\bin\liamcare.cmd"
  Delete "$INSTDIR\bin\stretchly.cmd"
  ${ifNot} ${isUpdated}
    ${if} $installMode == "all"
      EnVar::SetHKLM
    ${else}
      EnVar::SetHKCU
    ${endif}
    EnVar::DeleteValue "Path" "$INSTDIR\bin"
    Pop $0

    SendMessage ${HWND_BROADCAST} ${WM_WININICHANGE} 0 "STR:Environment" /TIMEOUT=5000
  ${endif}
!macroend