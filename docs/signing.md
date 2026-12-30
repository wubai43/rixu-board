# Windows 签名配置

[Code signing policy](../README.md#code-signing-policy) · [工作流](../.github/workflows/windows.yml) · [SignPath 官方集成文档](https://docs.signpath.io/trusted-build-systems/github)

推送到 main 会运行测试、编译 Windows x64 程序并上传未签名的构建产物。未配置 SignPath 时也可以使用这条构建流程。工作流没有发布 Release 的写权限。

## 申请通过后

1. 维护者在 GitHub 和 SignPath 上开启多因素认证。在 SignPath 中按审批结果关联本仓库和 GitHub Actions，限定 GitHub 托管的运行器及 main 分支。若要求安装 GitHub App，仅授权本仓库。
2. 将 [signpath.xml](signpath.xml) 设为项目的默认产物配置。GitHub 上传的 ZIP 中只有 `Rixu.exe`。参数 `version` 来自构建时的产品版本，例如 `1.0.0.0`。只签此文件，不单独签名第三方库。
3. 设置需要人工审批的正式签名策略。维护者为审批人，自动化账号只有提交权限。在 GitHub 仓库 Settings → Secrets and variables → Actions 中将提交令牌保存为 Secret `SIGNPATH_API_TOKEN`。在 Variables 中按 SignPath 给出的实际值填写 `SIGNPATH_ORGANIZATION_ID`、`SIGNPATH_PROJECT_SLUG` 和 `SIGNPATH_SIGNING_POLICY_SLUG`。不要将令牌写入代码、日志或申请表。

## 正式签名与发布

1. 在 `package.json` 和锁文件中同步新版本号，检查 main 分支的构建、测试和待发布的提交。
2. 在 Actions 中选择 Windows build and signing，使用 main 手动运行，勾选提交签名。到 SignPath 核对来源、提交、版本及构建记录，再人工批准。每次审批等待上限为一小时。
3. 仅使用此运行中通过 Authenticode 和版本检查的 `Rixu-signed-*` 产物。解压后再次检查签名和 SHA-256。签名会改变文件哈希。
4. 在同一提交上创建新版本，在下载说明里标明签名状态、校验值及 [Code signing policy](https://github.com/wubai43/rixu-board#code-signing-policy)。保留之前未签名的发行文件及其原始校验值。
