# Andol macOS DMG 构建指南

> DMG 只能在 macOS 上生成。你没有 Mac，所以用 **GitHub Actions**（免费 macOS Runner）云端构建。
> 浏览器登录 GitHub ≠ 命令行授权，因此需要一个 Personal Access Token（PAT）。

---

## 第 1 步：生成 GitHub Token（约 2 分钟）

1. 打开 https://github.com/settings/tokens
2. 点击 **Generate new token (classic)**
3. 填写：
   - Note：`andol-mac-build`
   - Expiration：建议 90 days
   - 勾选权限：**`repo`**（完整仓库权限，展开后全选其中的子项）
4. 点击 **Generate token**，**复制**生成的字符串（`ghp_` 开头）

> 这个 token 只用于推送代码触发构建。不要提交到代码里。

---

## 第 2 步：在本地终端推送代码到 GitHub

打开 PowerShell 或 Git Bash，依次执行（把 `<你的用户名>` 和 `<TOKEN>` 换成实际值）：

```bash
cd D:\myProjects\andol-ai-agent

# 1. 添加 GitHub 远程仓库（新建一个仓库，名字随意，比如 andol-ai-agent）
git remote add github https://<你的用户名>:<TOKEN>@github.com/<你的用户名>/andol-ai-agent.git

# 2. 推送 dev 分支（会自动在 GitHub 创建同名仓库）
git push -u github dev
```

> 如果提示仓库不存在，先在浏览器打开 https://github.com/new 创建一个空仓库（不要勾选 README/LICENSE）。

---

## 第 3 步：触发 Mac 构建

1. 打开 `https://github.com/<你的用户名>/andol-ai-agent/actions`
2. 左侧选择 **Build macOS Installer** 工作流
3. 点击 **Run workflow**：
   - 架构选 `arm64`（Apple Silicon Mac）或 `x64`（Intel Mac），不确定就选 `both`
4. 等待构建（约 5-10 分钟）

---

## 第 4 步：下载 DMG

构建完成后，在同一个 Actions 页面：
- 点击本次运行记录
- 页面底部 **Artifacts** → 下载 **`Andol-macOS`**
- 解压后得到 `.dmg` 文件，双击即可安装

---

## 常见问题

**Q: push 时提示认证失败？**
A: token 需要在 URL 里带上用户名和 token，格式：`https://用户名:TOKEN@github.com/用户名/仓库.git`。注意 token 是 `ghp_` 开头，不是密码。

**Q: 构建失败 `if-no-files-found: error`？**
A: 说明没有产出 dmg。到 Actions 日志里看 `build:mac` 步骤的报错，通常是签名或图标问题，把日志发我。

**Q: 不想每次带 token？**
A: 推送成功后可删除 URL 里的 token：
```bash
git remote set-url github https://github.com/<你的用户名>/andol-ai-agent.git
```
之后用 Git Credential Manager 缓存凭据即可。

---

## 关于"删除 GitHub 所有仓库"

已跳过。原因：
1. 与 Mac 构建无关，删除是多余的
2. 仓库删除不可恢复，风险极高
3. 当前目标是生成 DMG，不需要清理任何仓库

如果你确实需要删除某些仓库，请逐个列出仓库名并单独确认，不要批量删除。
