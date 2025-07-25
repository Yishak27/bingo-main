import { app, BrowserWindow } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';

// Global error handlers
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// __dirname replacement for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function createWindow() {
  console.log('Electron main process started (ESM)');
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Detect dev mode
  const isDev = process.env.NODE_ENV === 'development' || process.env.VITE_DEV_SERVER === 'true';
  const devUrl = 'http://localhost:5173';

  if (isDev) {
    console.log('Loading dev server:', devUrl);
    win.loadURL(devUrl).catch(err => console.error('Failed to load dev server:', err));
  } else {
    const indexPath = path.join(__dirname, 'dist', 'index.html');
    console.log('Loading production build:', indexPath);
    win.loadFile(indexPath).catch(err => console.error('Failed to load index.html:', err));
  }

  win.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('Window failed to load:', errorCode, errorDescription, validatedURL);
  });
}

app.whenReady().then(createWindow).catch(err => console.error('App failed to become ready:', err));

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
}); 