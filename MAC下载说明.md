# Andol macOS DMG 下载说明

构建已完成，DMG 发布在 GitHub Release（仓库已改为公开）。

## 直链（浏览器打开）

- **Apple Silicon（M1/M2/M3）**：
  https://github.com/jc19980701/andol-ai-agent/releases/download/mac-v1.0.0-7/Andol-Mac-1.0.0-arm64.dmg

- **Intel 芯片**：
  https://github.com/jc19980701/andol-ai-agent/releases/download/mac-v1.0.0-7/Andol-Mac-1.0.0-x64.dmg

Releases 页面：https://github.com/jc19980701/andol-ai-agent/releases

## 下载太慢怎么办

GitHub 在国内限速，实测浏览器只有 10KB/s。按下面顺序试：

### 方法 1：多线程下载脚本（推荐）

项目根目录有 `download-mac.ps1`，把 100MB 拆成 8 段并行下载，速度通常提升数倍：

```powershell
cd D:\myProjects\andol-ai-agent
powershell -ExecutionPolicy Bypass -File download-mac.ps1 -Arch arm64
```

- `-Arch arm64` 换成 `x64` 可下载 Intel 版
- `-Parts 16` 可加大分段数（默认 8）
- 下载完成后 DMG 会出现在项目目录

### 方法 2：下载工具

用 IDM、迅雷、FDM（Free Download Manager）等新建任务，粘贴上面的直链，开 8-16 线程。

### 方法 3：换网络

手机热点、其他运营商网络，速度可能更好。

## 使用说明

- 双击 DMG，把 Andol 拖进 Applications 即可安装
- 未签名应用：首次打开提示"未识别的开发者"时，右键 → 打开 → 再点打开
- arm64 对应 Apple Silicon，x64 对应 Intel 芯片

## 重新构建

打开 Actions 手动 Run workflow：
https://github.com/jc19980701/andol-ai-agent/actions
构建完成后自动发布新 Release（版本号递增）。
