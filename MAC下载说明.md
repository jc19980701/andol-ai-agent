# Andol macOS DMG 下载说明

构建已成功完成，DMG 已发布到 GitHub Release（走 CDN，下载快）。

## 下载方式（推荐：Release 直链，浏览器打开即可）

根据你的 Mac 芯片选择：

- **Apple Silicon（M1/M2/M3）**：
  https://github.com/jc19980701/andol-ai-agent/releases/download/mac-v1.0.0-7/Andol-Mac-1.0.0-arm64.dmg

- **Intel 芯片**：
  https://github.com/jc19980701/andol-ai-agent/releases/download/mac-v1.0.0-7/Andol-Mac-1.0.0-x64.dmg

也可以打开 Releases 页面，在 `mac-v1.0.0-7` 下直接点附件下载：
https://github.com/jc19980701/andol-ai-agent/releases

## 为什么之前慢？

GitHub Actions 的 Artifact 走 `api.github.com` 下载链路，在国内速度很慢（实测 <1MB/分钟）。
Release 附件走 `objects.githubusercontent.com` CDN，浏览器下载速度快得多。

## 使用说明

- 双击 DMG，把 Andol 拖进 Applications 即可安装
- 未签名应用：首次打开若提示"来自未识别的开发者"，右键 → 打开 → 再点打开即可
- arm64 对应 Apple Silicon，x64 对应 Intel 芯片，选错会无法安装

## 重新构建

如需重新构建，打开 Actions 页面手动 Run workflow：
https://github.com/jc19980701/andol-ai-agent/actions
构建完成后会自动发布新的 Release（版本号递增）。
