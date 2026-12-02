; 覆盖 NSIS 外层自解压界面的进度文案
; 该宏在 addLangs 之后插入，可重新定义 LangString

!macro customHeader
  ; 覆盖中文简体的 installing 文案（LCID 2052 = SimpChinese）
  LangString installing 2052 "正在加载安装程序, 请稍候..."
  ; 同时覆盖英文，避免系统语言判断差异
  LangString installing 1033 "Loading installer, please wait..."
!macroend
