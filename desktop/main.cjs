'use strict';

const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
const path = require('node:path');

const HOME_URL = 'https://twarvis.cc.cd/';
const APP_HOSTS = new Set(['twarvis.cc.cd', 'www.twarvis.cc.cd']);
const AUTH_HOSTS = new Set(['accounts.google.com']);
let mainWindow;

function isAllowedInApp(rawUrl) {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase();
    return url.protocol === 'https:' &&
      (APP_HOSTS.has(host) || AUTH_HOSTS.has(host) || host.endsWith('.supabase.co'));
  } catch {
    return false;
  }
}

function openExternal(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (url.protocol === 'https:' || url.protocol === 'http:') void shell.openExternal(url.toString());
  } catch {}
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 620,
    show: true,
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

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedInApp(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 520,
          height: 720,
          autoHideMenuBar: true,
          webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true }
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

  mainWindow.webContents.on('did-fail-load', (_event, code, description, failedUrl, isMainFrame) => {
    if (isMainFrame && code !== -3 && mainWindow && !mainWindow.isDestroyed()) {
      void mainWindow.loadFile(path.join(__dirname, 'offline.html')).catch(() => {
        dialog.showErrorBox('Student Hub could not load', `The app window opened, but Student Hub could not load.\n\n${description}\n${failedUrl}\nError code: ${code}`);
      });
    }
  });

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    dialog.showErrorBox('Student Hub stopped unexpectedly', `Reason: ${details.reason}\nExit code: ${details.exitCode}`);
  });

  mainWindow.on('closed', () => { mainWindow = null; });

  mainWindow.loadURL(HOME_URL).catch((error) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      void mainWindow.loadFile(path.join(__dirname, 'offline.html')).catch(() => {
        dialog.showErrorBox('Student Hub startup error', error.message || String(error));
      });
    }
  });
}

const menu = Menu.buildFromTemplate([
  { label: 'Student Hub', submenu: [
    { label: 'Open Student Hub', click: () => mainWindow?.loadURL(HOME_URL) },
    { type: 'separator' }, { role: 'quit', label: 'Exit' }
  ]},
  { label: 'View', submenu: [
    { role: 'reload' }, { role: 'forceReload' }, { type: 'separator' },
    { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' },
    { type: 'separator' }, { role: 'togglefullscreen' }, { role: 'toggleDevTools' }
  ]},
  { label: 'Help', submenu: [{ label: 'Student Hub Website', click: () => openExternal(HOME_URL) }]}
]);

app.whenReady().then(() => {
  Menu.setApplicationMenu(menu);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}).catch((error) => {
  dialog.showErrorBox('Student Hub could not start', error.stack || error.message || String(error));
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
