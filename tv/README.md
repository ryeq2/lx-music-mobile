# LX Music TV 非官方适配（实验版）

## 当前状态
源码适配已写入，尚未成功生成 APK，也未进行电视实机验证。不能视为已完成的 TV 产品。

原工程：/storage/emulated/0/AideProjects/lx-music-mobile
版本：1.9.4 / React Native 0.73.11。
备份：/storage/emulated/0/.mcp_backup/20261212_120935_063/storage/emulated/0/AideProjects/lx-music-mobile

## 已实施
- 新增 opt-in 的 tv 构建类型；包名 cn.toside.music.mobile.tv，与原版分开安装。
- TV 专属清单：LEANBACK_LAUNCHER、横屏、可无触摸屏运行、电视横幅和名称。
- 使用 LXTV 原生模块识别 TV 构建或电视设备，兼容未正确报告电视模式的盒子。
- 首页采用已有横屏布局；侧栏增加文字、初始焦点、保留当前菜单的可聚焦性；增加首页边距和 TV 字号。
- 原生 Activity 全局焦点监听桥接到 JS，为公共按钮提供焦点框；无需替换整个 React Native 框架。
- Babel 插件仅转换本工程 src 中的 Pressable/TouchableOpacity/TouchableHighlight 导入；不改依赖，不改类型导入，不递归转换包装控件。
- 手机模式继续使用原生控件；TV 模式用 Pressable 接管旧 Touchable，绕开 RN 0.73 的焦点事件限制。
- TV 模式隐藏相关页面状态栏。
- 新增 tv/build.sh、tv/test-focus.cjs 和 .github/workflows/tv-build.yml。

## 已验证与未验证
- 全工程 600 个 JS/TS 文件语法解析通过，597 个源码文件 Babel 转换通过，55 个文件接入焦点控件；错误 0。
- 焦点转换专项测试通过：别名、混合导入、类型导入、依赖排除、包装控件自身排除。
- 核心 Focusable.tsx、tv.ts、tvFocus.ts 使用 RN 0.73.11 与 React 18 类型进行 TypeScript strict 检查，通过。不是全项目类型检查。
- GitHub Actions YAML 与 Bash 脚本语法检查通过。
- AIDE 原生构建 buildId=2，state=finished，4 个错误：react-android、flipper-integration、quickjs 依赖未找到，以及缺少 AppCompat 主题。MCP 确认 APK 不存在。
- Java 原生桥接编译、Gradle TV 任务、签名 APK、遥控器和播放均未通过实机验证。

## 构建（需要完整环境）
推荐 Linux x86_64 / Android Studio 或 GitHub Actions。需要 Node >=18、npm、Git、JDK17、Android SDK platform36/build-tools35.0.0、NDK26.1.10909125。当前手机 AIDE 原生构建器不能替代该 React Native Gradle 工具链。

在工程根目录执行：

    npm ci
    bash tv/build.sh

底层构建命令：

    cd android
    bash gradlew assembleTv -PtvBuild=true -PreactNativeArchitectures=armeabi-v7a,arm64-v8a --stacktrace

预期产物目录（目前没有 APK）：android/app/build/outputs/apk/tv/
预期产物包含 ARMv7、ARM64 和 universal APK，以及 SHA256SUMS.txt。
TV 任务是非 debuggable 变体，正常构建会打包 JS bundle，不依赖开发机 Metro。

GitHub Actions：将修改提交到自己的仓库，打开 Actions 中 Build LX Music TV (unofficial)，点击 Run workflow；构建成功后下载 lx-music-tv-apk。此工作流已生成但尚未远程运行；没有推送本地工程或使用任何 GitHub 账号。

## 签名与原功能
TV 当前使用工程内 debug.keystore，仅用于个人测试，不是官方签名。正式发布必须改用自己的长期密钥。保持同一签名才能覆盖升级；包名独立，因此不会自动继承原版应用数据。
没有修改音乐源、接口、版权校验或播放授权逻辑；可播放内容取决于已有合法可用配置。

## 电视验收清单（待执行）
1. 桌面可见 LX Music TV，启动横屏且无需 Metro。
2. 仅使用方向键、确认键、返回键完成菜单切换、搜索输入、选歌和播放。
3. 长列表滚动、翻页、内容区返回侧栏后焦点不丢失。
4. 设置页、确认框、文件选择器、播放器详情均有可见焦点且能退出。
5. 播放/暂停、上一首/下一首、系统媒体键、进度调整和后台音频表现正确。
6. 720p/1080p/4K 及不同 DPI 下无截断；旧盒子 ARMv7 与新设备 ARM64 均安装测试。

## 已知限制
- 当前是复用原横屏界面的基础 TV 适配，不是从零重做的十英尺 UI。
- 长按动作、手势专用入口、虚拟列表焦点和软键盘需要逐页验收，未保证遥控器能覆盖所有原版功能。
- 原生焦点桥监听 Activity 窗口；独立 Dialog/Modal 窗口可能仍需额外接入，不能保证所有弹窗焦点高亮。
- TV Touchable 的按下反馈采用 Pressable，delayPressOut 等细节不完全等同原触摸控件；手机模式不受此切换影响。
- 未安装或改动任何用户应用，未触发线上接口调用。

## 回滚
先保存自己的后续改动，再使用备份工具恢复上述完整工程快照。也可对照本目录 CHANGED_FILES.txt，仅还原修改文件并删除新增文件。
