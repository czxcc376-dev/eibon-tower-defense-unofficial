# GitHub Actions 云构建说明

## 首次使用

1. 在 GitHub 新建一个仓库（私有或公开都可以）。
2. 把本目录（含 `app/`、`.github/`、`build.gradle`、`settings.gradle`）推送到 `main` 分支。
3. Actions 会自动开始构建，也可以手动点 `Run workflow`。
4. 构建完成后，APK 出现在两个地方：
   - Actions 运行页的 Artifacts：`EibonTowerDefense-unofficial`
   - Releases 里的 `build-<编号>` 标签

## 构建参数

- JDK 17，Gradle 8.9，Android SDK 34
- 使用 AGP 内置调试密钥签名，产物可直接安装
- 资源不压缩（webp/png/mp4/ogg 等），避免打包后读取变慢

## 常见问题

**构建报 `SDK location not found`**
`local.properties` 只在本地用，CI 由 `android-actions/setup-android` 提供路径，不要提交它。

**产物安装被拒**
旧版本已装过的话需要先卸载，因为签名证书不同。

**素材缺失导致卡在加载页**
游戏加载器对素材是强校验。素材清单在 `app/src/main/assets/www/eibon-tower-defense/assets/`，
确认仓库完整包含该目录（Git LFS 关闭，普通文件即可）。
