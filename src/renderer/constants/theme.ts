/**
 * 主题常量
 */

export type ThemeMode = 'light' | 'dark' | 'system'

export const themeOptions: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
  { value: 'system', label: '跟随系统' },
]

/** 字体大小选项，value 为基准字号（px） */
export const fontSizeOptions: { value: number; label: string }[] = [
  { value: 12, label: '小' },
  { value: 13, label: '较小' },
  { value: 14, label: '标准' },
  { value: 16, label: '大' },
  { value: 18, label: '超大' },
]

/** 默认基准字号，作为字号缩放的基准值 */
export const DEFAULT_FONT_SIZE = 14
