; Andol Standalone Uninstaller
; Double-click to uninstall the installed Andol application.
; Output path: /DUNINST_OUT=path (default: script directory)
; NOTE: Use English only in UI strings - NSIS ANSI build cannot display Chinese.

!include "LogicLib.nsh"

Name "Andol"
Caption "Andol Uninstaller"
!ifndef UNINST_OUT
  !define UNINST_OUT "Uninstall-Andol.exe"
!endif
OutFile "${UNINST_OUT}"
RequestExecutionLevel user
SilentInstall silent

Var UninstallString

; Scan a registry view for an Andol uninstall entry
; tag must be unique per invocation (labels are global in a section)
!macro FindAndolIn keyRoot tag
  StrCpy $R0 0
  loop_${tag}:
    EnumRegKey $R1 ${keyRoot} "Software\Microsoft\Windows\CurrentVersion\Uninstall" $R0
    StrCmp $R1 "" done_${tag}
    ReadRegStr $R2 ${keyRoot} "Software\Microsoft\Windows\CurrentVersion\Uninstall\$R1" "DisplayName"
    StrCpy $R3 $R2 5
    StrCmp $R3 "Andol" found_${tag}
    IntOp $R0 $R0 + 1
    Goto loop_${tag}

  found_${tag}:
    ReadRegStr $UninstallString ${keyRoot} "Software\Microsoft\Windows\CurrentVersion\Uninstall\$R1" "UninstallString"
    Goto done_${tag}

  done_${tag}:
!macroend

Section "Uninstall Andol"
  StrCpy $UninstallString ""

  ; This exe is 32-bit; on 64-bit Windows the HKLM\Software key is redirected
  ; to WOW6432Node unless we explicitly set the 64-bit registry view.
  SetRegView 64
  !insertmacro FindAndolIn HKCU hkcu64
  ${If} $UninstallString == ""
    !insertmacro FindAndolIn HKLM hklm64
  ${EndIf}
  SetRegView 32
  ${If} $UninstallString == ""
    !insertmacro FindAndolIn HKCU hkcu32
  ${EndIf}
  ${If} $UninstallString == ""
    !insertmacro FindAndolIn HKLM hklm32
  ${EndIf}

  ${If} $UninstallString == ""
    MessageBox MB_OK|MB_ICONINFORMATION "Andol installation not found.$\n$\nIt may not be installed, or has already been removed."
    Quit
  ${EndIf}

  MessageBox MB_YESNO|MB_ICONQUESTION "Are you sure you want to uninstall Andol?" IDYES doUninstall
  Quit

  doUninstall:
  ; UninstallString format: "C:\path\Uninstall Andol.exe" /allusers
  ; Extract the exe path inside the quotes, keep the original arguments
  StrCpy $R0 $UninstallString 1
  StrCmp $R0 '"' quoted exeNoQuotes
  quoted:
    StrCpy $R0 $UninstallString "" 1
    Push $R0
    Push '"'
    Call GetQuoteIndex
    Pop $R1
    StrCpy $R0 $R0 $R1
    StrCpy $UninstallString '"$R0"'
    Goto execIt
  exeNoQuotes:
    StrCpy $R1 0
    findSpace:
      StrCpy $R0 $UninstallString 1 $R1
      StrCmp $R0 "" noMoreSpace
      StrCmp $R0 " " hasSpace
      IntOp $R1 $R1 + 1
      Goto findSpace
    hasSpace:
      StrCpy $R0 $UninstallString $R1
      StrCpy $UninstallString $R0
    noMoreSpace:

  execIt:
  ExecWait '$UninstallString'

  MessageBox MB_OK|MB_ICONINFORMATION "Andol uninstaller has finished."
SectionEnd

; Find index of a character in a string (stack: string, char -> index)
Function GetQuoteIndex
  Exch $R1
  Exch
  Exch $R0
  Push $R2
  Push $R3
  StrCpy $R2 0
  loop:
    StrCpy $R3 $R0 1 $R2
    StrCmp $R3 "" notFound
    StrCmp $R3 $R1 found
    IntOp $R2 $R2 + 1
    Goto loop
  found:
    StrCpy $R0 $R2
    Goto done
  notFound:
    StrCpy $R0 -1
  done:
    Pop $R3
    Pop $R2
    Exch $R0
FunctionEnd
