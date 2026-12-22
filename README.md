# LiamCare

LiamCare 是一款体贴的桌面休息提醒工具：在工作日提醒你起身走动、保护腰背，并在会议、全屏演示与午休时段自动保持安静。

## 主要功能

- 工作日提醒：默认周一至周五 9:00–18:00，每 40 分钟提醒起身活动。
- 会议与全屏免打扰：检测到腾讯会议、钉钉会议等会议应用或全屏程序时自动暂停提醒，结束后恢复。
- 可爱主题：内置奶油团子、薄荷小熊、星空兔兔、蜜桃猫猫四套主题，休息画面与偏好设置一起换装，也可切回经典配色。
- 休息画面：支持内置背景图库、自定义背景图、呼吸引导与护腰小贴士。
- 起身打卡：记录起身休息情况并在偏好设置中查看。
- 午休静默：可配置午休时段不打扰。
- 宽屏偏好设置：设置、计划、主题与关于页面支持多列布局。
- 托盘菜单、开机自启、迷你休息与长休息计划。

## 开发与运行

```powershell
# 安装依赖
npm install

# 开发模式运行
npm run dev

# 运行测试
npm test

# 代码风格检查
npx standard

# 构建 Windows 安装包
npx electron-builder build --win nsis --x64 --publish never
```

构建产物位于 `dist/`，安装包名称为 `LiamCare Setup <version>.exe`。

## 数据与安装位置

- 安装目录：`%LOCALAPPDATA%\Programs\LiamCare`
- 用户配置：`%APPDATA%\LiamCare\config.json`
- 日志目录：`%APPDATA%\LiamCare\logs`

## 许可

本项目基于 BSD-2-Clause 许可发布，原始版权声明见 `LICENSE`。