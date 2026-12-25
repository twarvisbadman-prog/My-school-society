'use strict';

const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('node:path');

const HOME_URL = 'https://twarvis.cc.cd/';
const APP_HOSTS = new Set(['twarvis.cc.cd', 'www.twarvis.cc.cd']);
const AUTH_HOSTS = new Set(['accounts.google.com']);
let mainWindow;

function isAllowedInApp(rawUrl) {
  try {
    const url = new URL(rawUrl);
    return url.protocol === 'https:' && (APP_HOSTS.has(url.hostname) || AUTH_HOSTS.has(url.hostname));
  } catch {
    return false;
  }
}

function openExternal(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      void shell.openExternal(url.toString());
    }
  } catch {
    // Ignore malformed or unsupported navigation targets.
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 620,
    show: false,
    autoHideMenuBar: false,
    backgroundColor: '#f6faf7',
    title: 'Student Hub',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedInApp(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 520,
          height: 720,
          autoHideMenuBar: true,
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            webSecurity: true
          }
        }
      };
    }
    openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!isAllowedInApp(url)) {
      event.preventDefault();
      openExternal(url);
    }
  });

  mainWindow.webContents.on('will-redirect', (event, url) => {
    if (!isAllowedInApp(url)) {
      event.preventDefault();
      openExternal(url);
    }
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, _description, _validatedURL, isMainFrame) => {
    if (isMainFrame && errorCode !== -3 && mainWindow && !mainWindow.isDestroyed()) {
      void mainWindow.loadFile(path.join(__dirname, 'offline.html'));
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  void mainWindow.loadURL(HOME_URL);
}

const menu = Menu.buildFromTemplate([
  {
    label: 'Student Hub',
    submenu: [
      { label: 'Open Student Hub', click: () => mainWindow?.loadURL(HOME_URL) },
      { type: 'separator' },
      { role: 'quit', label: 'Exit' }
    ]
  },
  {
    label: 'View',
    submenu: [
      { role: 'reload' },
      { role: 'forceReload' },
      { type: 'separator' },
      { role: 'resetZoom' },
      { role: 'zoomIn' },
      { role: 'zoomOut' },
      { type: 'separator' },
      { role: 'togglefullscreen' },
      { role: 'toggleDevTools' }
    ]
  },
  {
    label: 'Help',
    submenu: [
      { label: 'Student Hub Website', click: () => openExternal(HOME_URL) }
    ]
  }
]);

app.whenReady().then(() => {
  Menu.setApplicationMenu(menu);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
