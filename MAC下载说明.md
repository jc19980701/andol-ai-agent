# Andol macOS DMG 下载说明

构建已完成。**DMG 已下载到本地**：`release/1.0.0/mac/` 目录下有 arm64 和 x64 两个文件，可直接复制到 Mac 安装，无需再从 GitHub 下载。

## 直链（如需重新下载，浏览器打开）

- **Apple Silicon（M1/M2/M3）**：
  https://github.com/jc19980701/andol-ai-agent/releases/download/mac-v1.0.0-7/Andol-Mac-1.0.0-arm64.dmg

- **Intel 芯片**：
  https://github.com/jc19980701/andol-ai-agent/releases/download/mac-v1.0.0-7/Andol-Mac-1.0.0-x64.dmg

Releases 页面：https://github.com/jc19980701/andol-ai-agent/releases

## 下载太慢怎么办

GitHub 在国内限速，浏览器实测只有 10KB/s（100MB 要 3 小时）。用下面的加速方案：

### 方法 1：加速脚本（已验证，94MB/74 秒、100MB/76 秒下完）

项目根目录有 `download-mac.py`，走 GitHub 加速镜像 + 3 段并发下载，支持断点续传（中断后重跑会跳过已完成分块）。实测约 1.3 MB/s，比浏览器直连快 100 倍：

```bash
cd D:\myProjects\andol-ai-agent
python download-mac.py arm64
```

- `arm64` 换成 `x64` 下载 Intel 版
- 下载完成后 DMG 出现在项目目录
- 若某镜像失效，脚本会自动切换到下一个镜像

### 方法 2：镜像直链 + 下载工具

把原链接前面加上镜像前缀，用 IDM/迅雷/FDM 粘贴下载（开 3-4 线程，别开太多会触发限流）：

```
https://ghfast.top/https://github.com/jc19980701/andol-ai-agent/releases/download/mac-v1.0.0-7/Andol-Mac-1.0.0-arm64.dmg
```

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
