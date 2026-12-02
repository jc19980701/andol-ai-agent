const api = window.electronAPI
const $ = (id) => document.getElementById(id)

let info = null
let installPath = ''
let currentPage = 'welcome'

// 切换页面
function showPage(flowId, pageName) {
  const flow = $(flowId)
  flow.querySelectorAll('.page').forEach((p) => p.classList.remove('active'))
  const target = flow.querySelector(`[data-page="${pageName}"]`)
  if (target) target.classList.add('active')
  currentPage = pageName
}

async function init() {
  info = await api.getInfo()
  $('versionText').textContent = info.version
  $('windowTitle').textContent = info.mode === 'uninstall' ? 'Andol 卸载程序' : 'Andol 安装程序'
  document.title = info.mode === 'uninstall' ? 'Andol 卸载程序' : 'Andol 安装程序'

  if (info.mode === 'uninstall') {
    $('installFlow').style.display = 'none'
    $('uninstallFlow').style.display = 'block'
    const unInfo = await api.getUninstallInfo()
    $('uninstallVersion').textContent = unInfo.DisplayVersion || info.version
    if (unInfo.installed) {
      $('uninstallStatus2').textContent = '已安装'
      $('uninstallStatus2').style.color = '#00A898'
      $('btnUninstallNext').disabled = false
    } else {
      $('uninstallStatus2').textContent = '未找到安装记录'
      $('uninstallStatus2').style.color = '#999'
      $('btnUninstallNext').disabled = true
    }
  } else {
    installPath = info.defaultInstallDir
    $('installPath').value = installPath
    const running = await api.checkRunningApp(installPath)
    if (running.running) {
      $('pathHint').textContent = '⚠ 检测到 Andol 正在运行，请先关闭它'
      $('pathHint').style.color = '#e74c3c'
    }
  }

  bindEvents()
}

function bindEvents() {
  $('btnMinimize').onclick = () => api.windowMinimize()
  $('btnClose').onclick = () => api.windowClose()

  // 安装流程
  $('btnStart').onclick = () => showPage('installFlow', 'path')
  $('btnBrowse').onclick = async () => {
    const dir = await api.selectDir()
    if (dir) {
      installPath = dir
      $('installPath').value = dir
      const check = await api.checkDir(dir)
      const running = await api.checkRunningApp(dir)
      if (running.running) {
        $('pathHint').textContent = '⚠ 检测到 Andol 正在运行，请先关闭它'
        $('pathHint').style.color = '#e74c3c'
      } else {
        $('pathHint').textContent = check.empty
          ? '✓ 目录为空，可以安装'
          : '⚠ 目录非空，文件将被覆盖'
        $('pathHint').style.color = check.empty ? '#00A898' : '#e6a23c'
      }
    }
  }
  $('btnBackPath').onclick = () => showPage('installFlow', 'welcome')
  $('btnInstallNext').onclick = async () => {
    // 先检测目标目录是否有正在运行的 Andol，避免复制时文件被占用
    const running = await api.checkRunningApp(installPath)
    if (running.running) {
      $('pathHint').textContent = '⚠ 检测到 Andol 正在运行，请先关闭它再安装'
      $('pathHint').style.color = '#e74c3c'
      return
    }
    showPage('installFlow', 'installing')
    $('installStatus').textContent = '正在复制应用文件...'
    $('progressFill').style.width = '30%'
    $('progressText').textContent = '30%'

    const result = await api.install(installPath, {
      createDesktopShortcut: $('chkDesktop').checked,
    })

    $('progressFill').style.width = '100%'
    $('progressText').textContent = '100%'
    if (result.success) {
      $('donePath').textContent = result.installDir
      setTimeout(() => showPage('installFlow', 'done'), 500)
    } else {
      $('installStatus').textContent = '安装失败：' + result.error
      $('installStatus').style.color = '#e74c3c'
    }
  }
  $('btnOpenDir').onclick = () => api.openDir(installPath)
  $('btnFinish').onclick = () => api.windowClose()

  // 卸载流程
  $('btnCancelUninstall').onclick = () => api.windowClose()
  $('btnUninstallNext').onclick = async () => {
    showPage('uninstallFlow', 'uninstalling')
    $('uninstallStatusText').textContent = '正在清理应用文件和快捷方式...'
    $('uninstallProgressFill').style.width = '60%'
    const result = await api.uninstall({
      deleteData: $('chkDeleteData').checked,
    })
    $('uninstallProgressFill').style.width = '100%'
    if (!result.success) {
      $('uninstallStatusText').textContent = result.error || '卸载失败，请重试'
      $('uninstallStatusText').style.color = '#e74c3c'
      return
    }
    setTimeout(() => showPage('uninstallFlow', 'uninstallDone'), 500)
  }
  $('btnUninstallFinish').onclick = () => api.windowClose()
}

init()
