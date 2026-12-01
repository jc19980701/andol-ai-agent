import path from 'node:path'
import { app } from 'electron'

/**
 * 应用基础配置
 */
export const appConfig = {
  title: 'Andol 桌面助手',
  width: 1280,
  height: 820,
  minWidth: 960,
  minHeight: 640,
  maximized: false,
  get userDataPath(): string {
    return app.getPath('userData')
  },
  get knowledgePath(): string {
    return path.join(app.getPath('userData'), 'knowledge')
  },
  /** 版本更新配置 */
  update: {
    /** 默认更新清单地址，可通过环境变量或设置页覆盖 */
    manifestUrl: process.env['ANDOL_UPDATE_URL'] || '',
    /** 启动后是否自动检查更新（需配置更新源） */
    autoCheck: process.env['ANDOL_UPDATE_AUTO_CHECK'] !== 'false',
  },
}
