import { contextBridge } from "electron";
import RendererAPI, {
  SERVER_CONSOLE_RENDERER_API_ALLOWLIST
} from "../common/RendererAPI";

const serverConsoleAPI = new RendererAPI<"serverConsole">(
  SERVER_CONSOLE_RENDERER_API_ALLOWLIST
);

contextBridge.exposeInMainWorld("serverConsoleAPI", {
  on: serverConsoleAPI.on.bind(serverConsoleAPI),
  emitMainEvent: serverConsoleAPI.emitMainEvent.bind(serverConsoleAPI),
  invoke: serverConsoleAPI.invoke.bind(serverConsoleAPI)
});

declare global {
  interface Window {
    serverConsoleAPI: RendererAPI<"serverConsole">;
  }
}
