; Andol 安装向导定制

!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "欢迎安装 Andol"
  !define MUI_WELCOMEPAGE_TEXT "Andol 是你的 AI 桌面助手。$\r$\n$\r$\n点击「下一步」开始安装，安装完成后即可体验智能对话、技能管理与本地工具。"
  !insertMacro MUI_PAGE_WELCOME
!macroend

!macro customUnWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "卸载 Andol"
  !define MUI_WELCOMEPAGE_TEXT "你即将卸载 Andol。$\r$\n$\r$\n你的对话记录和设置将保留，若需彻底清理请手动删除用户数据目录。"
  !insertMacro MUI_UNPAGE_WELCOME
!macroend

!macro customInstall
  ; 安装阶段保留默认行为
!macroend

!macro customUnInstall
  ; 卸载阶段保留默认行为
!macroend
