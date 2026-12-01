import { registerFileHandler } from './handlers/file.handler'
import { registerStoreHandler } from './handlers/store.handler'
import { registerWindowHandler } from './handlers/window.handler'
import { registerSystemHandler } from './handlers/system.handler'
import { registerShortcutHandler } from './handlers/shortcut.handler'
import { registerTerminalHandler, disposeTerminals } from './handlers/terminal.handler'
import { registerUpdateHandler } from './handlers/update.handler'

export function registerAllIpcHandlers() {
  registerFileHandler()
  registerStoreHandler()
  registerWindowHandler()
  registerSystemHandler()
  registerShortcutHandler()
  registerTerminalHandler()
  registerUpdateHandler()
}

export { setMainWindow } from './handlers/window.handler'
export { unregisterAllShortcuts } from './handlers/shortcut.handler'
export { disposeTerminals } from './handlers/terminal.handler'
export { checkForUpdate } from './handlers/update.handler'
