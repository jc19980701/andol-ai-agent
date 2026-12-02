# macOS 签名与公证配置指南（Windows + AppUploader 用户版）

目标：让 Andol DMG 签名 + 公证，**双击即可打开**，不再提示"无法验证开发者"。

你的情况：付费 Apple 开发者账号 + 国内 AppUploader 工具 + Windows 环境（没有 Mac）。

核心结论：**AppUploader 生成的 iOS 发布证书不能用于 Mac 公证**。Mac 公证必须用 **Developer ID Application** 证书。但付费账号可以创建这个证书，且在 Windows 上就能完成，不需要 Mac。

---

## 重要概念（先分清）

| 证书类型 | 用途 | AppUploader 支持？ |
|---|---|---|
| iOS Distribution | iOS App 上架 | ✓ 支持（你现有的） |
| **Developer ID Application** | **Mac 应用签名公证** | ✗ 不支持，需去 Apple 后台单独创建 |

公证还需要一组 **App Store Connect API 密钥**（.p8），这个在网页上生成，跟 AppUploader 无关。

---

## 第 1 步：用 OpenSSL 生成 CSR 和私钥（Windows 上做）

Windows 的 Git Bash 自带 OpenSSL。打开 Git Bash，执行：

```bash
mkdir -p ~/andol-cert && cd ~/andol-cert

# 生成私钥
openssl genrsa -out AndolKey.key 2048

# 用私钥生成 CSR（邮箱换成你的 Apple 账号邮箱，CN 随便填）
openssl req -new -key AndolKey.key -out Andol.csr -subj "/emailAddress=你的邮箱@example.com, CN=Andol Dev, C=CN"
```

生成两个文件：
- `AndolKey.key` —— **私钥，务必保管好**，别发给任何人
- `Andol.csr` —— 用来向 Apple 申请证书

---

## 第 2 步：在 Apple Developer 后台创建 Developer ID Application 证书

1. 打开 https://developer.apple.com/account/resources/certificates/list
2. 点「+」新建证书
3. 证书类型选 **Developer ID Application**（Software 分类下）
4. Profile Type 选 **G2 Sub-CA**（Xcode 11.4.1+）
5. 上传第 1 步生成的 `Andol.csr`
6. 下载生成的 `.cer` 文件（如 `developerID_application.cer`）

---

## 第 3 步：把 .cer + 私钥打包成 .p12

在 Git Bash 里，把第 2 步下载的 `.cer` 放到 `~/andol-cert/` 目录，然后执行：

```bash
cd ~/andol-cert

# 先转成 PEM
openssl x509 -in developerID_application.cer -inform DER -out developerID_application.pem

# 打包成 p12，设置一个密码（就是后面的 CSC_KEY_PASSWORD）
openssl pkcs12 -export \
  -inkey AndolKey.key \
  -in developerID_application.pem \
  -out AndolDeveloperID.p12 \
  -name "Andol Developer ID"
```

执行时会让你输入 Export Password（**记住它**，后面要用）。

---

## 第 4 步：生成 App Store Connect API 密钥（.p8）

1. 打开 https://appstoreconnect.apple.com/access/integrations/api
2. 点「+」生成 API 密钥：
   - Name：`andol-notarize`（随意）
   - Access：选 **Developer** 或 **App Manager**
3. **立即下载** `.p8` 文件（Apple 只让下载一次，如 `AuthKey_ABC123DEFG.p8`）
4. 记下页面显示的：
   - **Key ID**（如 `ABC123DEFG`）
   - **Issuer ID**（UUID 格式）

---

## 第 5 步：把证书和密钥转成 base64

在 Git Bash 里：

```bash
cd ~/andol-cert

# p12 证书
base64 -w0 AndolDeveloperID.p12 > cert-b64.txt

# p8 API 密钥（把路径换成你下载的位置）
base64 -w0 ~/Downloads/AuthKey_ABC123DEFG.p8 > apikey-b64.txt
```

> Windows Git Bash 的 base64 需要 `-w0` 参数避免换行。

---

## 第 6 步：在 GitHub 仓库添加 5 个 Secrets

打开 https://github.com/jc19980701/andol-ai-agent/settings/secrets/actions
点 **New repository secret**，逐个添加：

| Secret 名称 | 值 | 来源 |
|---|---|---|
| `CSC_LINK` | `cert-b64.txt` 的**内容** | 第 5 步 |
| `CSC_KEY_PASSWORD` | 第 3 步设置的 p12 密码 | 你设置的 |
| `APPLE_API_KEY` | `apikey-b64.txt` 的**内容** | 第 5 步 |
| `APPLE_API_KEY_ID` | Key ID | 第 4 步 |
| `APPLE_API_ISSUER` | Issuer ID | 第 4 步 |

> 注意：是把 txt 文件里的**内容**粘贴进去，不是文件路径。

---

## 第 7 步：触发构建

Secrets 添加完后告诉我，我触发构建。或者你自己：
1. 打开 https://github.com/jc19980701/andol-ai-agent/actions
2. 选 **Build macOS Installer (signed & notarized)** → Run workflow
3. 构建会自动签名、公证、发布到 Release

构建日志里应看到：
- `codesign OK: ...`
- `notarization stapled: ...`

---

## 常见问题

**Q: 我直接用 AppUploader 生成的 p12 行不行？**
A: 不行。AppUploader 生成的是 iOS 证书（iOS Distribution / Development），Mac 公证需要 Developer ID Application 证书，类型不对会签名失败。按上面步骤单独创建。

**Q: 第 3 步 openssl 报错 "unable to load private key"？**
A: 检查 `.cer` 是不是 DER 格式（从 Apple 下载的就是），转换命令里的 `-inform DER` 别漏。确认 `AndolKey.key` 和第 1 步 CSR 是同一次生成的。

**Q: 公证失败？**
A: 常见原因：证书类型不对、API Key 权限不足、bundle id 冲突。把 Actions 日志发我。

**Q: 忘记 p12 密码？**
A: 导出时设的密码无法找回，只能从第 1 步重新生成私钥和 CSR，重新申请证书。

---

## 安全提示

- 私钥（`.key`）和 p12 **绝不进 Git 仓库、不发任何人**
- 只在 GitHub Secrets 里保存 base64，构建用完即删
- `.key` 文件本地保管好，证书过期续期还要用
