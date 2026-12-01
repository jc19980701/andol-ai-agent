export const IpcChannels = {
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_MAXIMIZE: 'window:maximize',
  WINDOW_CLOSE: 'window:close',
  WINDOW_TOGGLE_TOP: 'window:toggle-top',
  WINDOW_GET_STATE: 'window:get-state',

  FILE_READ: 'file:read',
  FILE_WRITE: 'file:write',
  FILE_SELECT: 'file:select',
  FILE_SELECT_FOLDER: 'file:select-folder',
  FILE_DELETE: 'file:delete',
  FILE_LIST: 'file:list',
  FILE_STAT: 'file:stat',
  FILE_MKDIR: 'file:mkdir',
  FILE_RENAME: 'file:rename',
  FILE_EXISTS: 'file:exists',
  FILE_READ_DATA_URL: 'file:read-data-url',

  TERMINAL_EXEC: 'terminal:exec',
  TERMINAL_CWD: 'terminal:cwd',
  TERMINAL_CANCEL: 'terminal:cancel',

  STORE_GET: 'store:get',
  STORE_SET: 'store:set',
  STORE_DELETE: 'store:delete',

  SYSTEM_OPEN_URL: 'system:open-url',
  SYSTEM_OPEN_PATH: 'system:open-path',
  SYSTEM_NOTIFY: 'system:notify',

  SHORTCUT_REGISTER: 'shortcut:register',
  SHORTCUT_UNREGISTER: 'shortcut:unregister',
  SHORTCUT_GET_ALL: 'shortcut:get-all',

  APP_GET_VERSION: 'app:get-version',
  APP_GET_PLATFORM: 'app:get-platform',

  UPDATE_CHECK: 'update:check',
  UPDATE_DOWNLOAD: 'update:download',
  UPDATE_INSTALL: 'update:install',
  UPDATE_GET_STATE: 'update:get-state',
  UPDATE_CONFIGURE: 'update:configure',
  UPDATE_STATE: 'update:state',
  UPDATE_PROGRESS: 'update:progress',
} as const

export type IpcChannel = (typeof IpcChannels)[keyof typeof IpcChannels]
