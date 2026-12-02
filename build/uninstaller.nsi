; Andol 独立卸载程序
; 编译后生成 Uninstall-Andol.exe，双击即可卸载已安装的 Andol
; 输出路径可通过 /DUNINST_OUT=路径 覆盖，默认输出到脚本所在目录

!include "LogicLib.nsh"

Name "Andol 卸载助手"
!ifndef UNINST_OUT
  !define UNINST_OUT "Uninstall-Andol.exe"
!endif
OutFile "${UNINST_OUT}"
RequestExecutionLevel user
SilentInstall silent

; 图标
!define MUI_ICON "${__FILEDIR__}\icons\icon.ico"

Var UninstallString
var KeyName

; 遍历注册表卸载项，按 DisplayName 查找 Andol
!macro FindAndolIn keyRoot
  StrCpy $R0 0
  loop_${keyRoot}:
    EnumRegKey $R1 ${keyRoot} "Software\Microsoft\Windows\CurrentVersion\Uninstall" $R0
    StrCmp $R1 "" done_${keyRoot}
    ReadRegStr $R2 ${keyRoot} "Software\Microsoft\Windows\CurrentVersion\Uninstall\$R1" "DisplayName"
    StrCmp $R2 "Andol" found_${keyRoot}
    StrCmp $R2 "Andol 1.0.0" found_${keyRoot}
    ; 模糊匹配：DisplayName 以 Andol 开头
    StrCpy $R3 $R2 5
    StrCmp $R3 "Andol" found_${keyRoot}
    IntOp $R0 $R0 + 1
    Goto loop_${keyRoot}

  found_${keyRoot}:
    StrCpy $KeyName "$R1"
    ReadRegStr $UninstallString ${keyRoot} "Software\Microsoft\Windows\CurrentVersion\Uninstall\$R1" "UninstallString"
    Goto done_${keyRoot}

  done_${keyRoot}:
!macroend

Section "卸载 Andol"
  StrCpy $UninstallString ""

  ; 依次查找 HKCU、HKLM
  !insertmacro FindAndolIn HKCU
  ${If} $UninstallString == ""
    !insertmacro FindAndolIn HKLM
  ${EndIf}

  ${If} $UninstallString == ""
    MessageBox MB_OK|MB_ICONINFORMATION "未找到 Andol 的安装记录。$\n$\n可能应用尚未安装，或已被卸载。"
    Quit
  ${EndIf}

  MessageBox MB_YESNO|MB_ICONQUESTION "确定要卸载 Andol 吗？" IDYES doUninstall
  Quit

  doUninstall:
  ; UninstallString 形如 "C:\path\Uninstall Andol.exe" /S=xxxx
  ; 提取引号内的 exe 路径
  StrCpy $R0 $UninstallString 1
  StrCmp $R0 '"' quoted exeNoQuotes
  quoted:
    ; 有引号：取第一个引号内的内容
    StrCpy $R0 $UninstallString "" 1
    StrCpy $R0 $R0 -1
    ; 找第二个引号位置
    Push $R0
    Push '"'
    Call GetFirstIndexOf
    Pop $R1
    StrCpy $R0 $R0 $R1
    StrCpy $UninstallString '"$R0"'
    Goto execIt
  exeNoQuotes:
    ; 无引号：取第一段（到空格为止）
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
  ; 直接使用注册表中的 UninstallString（它已包含正确的静默参数）
  ExecWait '$UninstallString'

  MessageBox MB_OK|MB_ICONINFORMATION "Andol 卸载程序已执行完毕。"
SectionEnd

; 查找字符在字符串中的位置
Function GetFirstIndexOf
  Exch $R1 ; 搜索字符
  Exch
  Exch $R0 ; 字符串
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
