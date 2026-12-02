# Andol macOS DMG 下载说明

构建已成功完成，产物包含 arm64 和 x64 两个架构的 DMG 安装包。

## 下载方式

1. 打开构建页面（浏览器已登录 GitHub）：
   https://github.com/jc19980701/andol-ai-agent/actions/runs/46830940503

2. 滚动到页面底部 **Artifacts** 区域，点击 **Andol-macOS** 下载（约 388MB）

3. 解压下载的 zip，里面有两个文件：
   - `Andol-Mac-1.0.0-arm64.dmg` —— Apple Silicon（M1/M2/M3）Mac
   - `Andol-Mac-1.0.0-x64.dmg` —— Intel 芯片 Mac

4. 双击对应架构的 DMG，把 Andol 拖进 Applications 即可安装

## 补充说明

- 产品名在 DMG 里显示为 `Andol`，版本 1.0.0
- 首次打开若提示"来自 unidentified developer"，右键 → 打开 → 再点打开即可（未签名应用的正常提示）
- Artifacts 有效期至 2027-01-01，过期后需重新触发构建
