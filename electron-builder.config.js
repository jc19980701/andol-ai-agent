/**
 * electron-builder 打包配置
 * @see https://www.electron.build/configuration/configuration
 */
import path from 'node:path'

export default {
  appId: 'com.andol.app',
  asar: true,
  productName: 'Andol',
  directories: {
    output: 'release/${version}',
    buildResources: 'build',
  },
  files: [
    'dist/**/*',
    'dist-electron/**/*',
    'package.json',
  ],
  extraResources: [
    {
      from: 'build/icons',
      to: 'icons',
    },
  ],
  mac: {
    target: ['dmg'],
    artifactName: '${productName}-Mac-${version}-Installer.${ext}',
    category: 'public.app-category.productivity',
  },
  win: {
    target: [
      {
        target: 'nsis',
        arch: ['x64'],
      },
    ],
    artifactName: '${productName}-Windows-${version}-Setup.${ext}',
  },
  nsis: {
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true,
    deleteAppDataOnUninstall: false,
    installerIcon: 'build/icons/icon.ico',
    uninstallerIcon: 'build/icons/icon.ico',
    installerHeaderIcon: 'build/icons/icon.ico',
    license: 'build/installer/license.txt',
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: 'Andol',
  },
  linux: {
    target: ['AppImage'],
    artifactName: '${productName}-Linux-${version}.${ext}',
    category: 'Utility',
  },
}
