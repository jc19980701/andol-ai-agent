# macOS 签名与公证配置指南

目标：让 Andol DMG 签名 + 公证，双击即可打开，不再提示"无法验证开发者"。

工作流已配置好，只需在 GitHub 仓库添加 5 个 Secrets。

---

## 第 1 步：准备 Developer ID 证书（.p12）

### 1.1 在 Mac 上（或钥匙串访问）导出证书

前提：你在 Apple Developer 后台已创建 **Developer ID Application** 证书，并已 downloaded 安装到 Mac 钥匙串。

1. 打开 Mac 的「钥匙串访问」→「登录」→「我的证书」
2. 找到 `Developer ID Application: <你的名字/公司> (TEAMID)`
3. 右键 →「导出」→ 保存为 `.p12` 文件
4. 设置导出密码（记住它，后面要用）

### 1.2 转成 base64

在 Mac 终端执行：

```bash
base64 -i ~/Desktop/证书.p12 -o ~/Desktop/cert-base64.txt
```

（把路径换成你实际的路径）

---

## 第 2 步：准备 App Store Connect API 密钥（.p8）

1. 打开 https://appstoreconnect.apple.com/access/api
2. 点「+」生成 API 密钥：
   - Name：`andol-notarize`（随意）
   - Access：选 **Developer** 或 **App Manager**
3. 生成后**立即下载** `.p8` 文件（Apple 只让下载一次）
4. 页面上记下两个值：
   - **Key ID**（如 `ABC123DEFG`）
   - **Issuer ID**（如 `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`）

### 转成 base64

```bash
base64 -i ~/Downloads/AuthKey_ABC123DEFG.p8 -o ~/Desktop/apikey-base64.txt
```

---

## 第 3 步：在 GitHub 仓库添加 Secrets

打开 https://github.com/jc19980701/andol-ai-agent/settings/secrets/actions
点 **New repository secret**，逐个添加：

| Secret 名称 | 值 | 说明 |
|---|---|---|
| `CSC_LINK` | 第 1.2 步的 cert-base64.txt **内容** | p12 证书的 base64 字符串 |
| `CSC_KEY_PASSWORD` | 导出 p12 时设置的密码 | 证书密码 |
| `APPLE_API_KEY` | 第 2 步的 apikey-base64.txt **内容** | p8 密钥的 base64 字符串 |
| `APPLE_API_KEY_ID` | Key ID | 如 ABC123DEFG |
| `APPLE_API_ISSUER` | Issuer ID | UUID 格式 |

> 注意：是把 txt 文件里的**内容**粘贴进去，不是文件路径。

---

## 第 4 步：触发构建

Secrets 全部添加后：
1. 打开 https://github.com/jc19980701/andol-ai-agent/actions
2. 选择 **Build macOS Installer (signed & notarized)** → Run workflow
3. 构建完成后会自动签名、公证、发布到 Release

构建日志里会显示验证结果：
- `codesign OK` —— 签名成功
- `notarization stapled` —— 公证票据已附加

---

## 常见问题

**Q: 没有 Developer ID Application 证书？**
A: 到 https://developer.apple.com/account/resources/certificates/list 创建，需要 Certificate Signing Request（CSR），可以用 Mac 钥匙串生成。

**Q: 用 Apple ID + App 专用密码可以吗？**
A: 可以，但推荐 API 密钥（Apple ID 方式需要 App 专用密码，且容易因账号问题失败）。如果要用 Apple ID 方式，把 `APPLE_ID`、`APPLE_APP_SPECIFIC_PASSWORD`、`APPLE_TEAM_ID` 三个 secret 加上，工作流需要相应调整。

**Q: 公证失败？**
A: 常见原因：
- 证书类型不对（必须是 Developer ID Application，不能用 Development 证书）
- API Key 权限不足（需要 Developer 或更高）
- Team ID 与证书不匹配

**Q: appId 冲突？**
A: 当前 appId 是 `com.andol.app`，公证要求 bundle id 与证书无直接绑定，但需唯一。如需修改告诉我。

---

## 安全提示

- 私钥和证书**仅在 GitHub Secrets 中保存**，不会写进代码或日志
- `.p8` 和 `.p12` 文件构建时临时生成，构建结束即删除
- 不要把证书文件发给任何人
