import { WebContentsView } from "electron";
import { fileURLToPath } from "url";
import path from "path";

declare const EDITOR_VIEW_VITE_DEV_SERVER_URL: string;
declare const EDITOR_VIEW_VITE_NAME: string;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default class EditorView extends WebContentsView {
  constructor() {
    super({
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        preload: path.join(__dirname, "editor-view-preload.cjs")
      }
    });
    this.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    this.webContents.on("will-navigate", (e, url) => {
      if (
        EDITOR_VIEW_VITE_DEV_SERVER_URL &&
        url.startsWith(EDITOR_VIEW_VITE_DEV_SERVER_URL)
      ) {
        return;
      }
      e.preventDefault();
      console.warn(`Blocked unexpected navigation in EditorView to "${url}"`);
    });
  }

  openDevTools() {
    this.webContents.openDevTools();
  }

  closeDevTools() {
    this.webContents.closeDevTools();
  }

  load() {
    if (EDITOR_VIEW_VITE_DEV_SERVER_URL) {
      // Development: load from Vite dev server
      return this.webContents.loadURL(EDITOR_VIEW_VITE_DEV_SERVER_URL);
    } else {
      // Production: load the built HTML file
      return this.webContents.loadFile(
        path.resolve(
          __dirname,
          `../renderer/${EDITOR_VIEW_VITE_NAME}/index.html`
        )
      );
    }
  }

  destroy() {
    this.removeAllListeners();
    this.webContents.close();
  }
}
