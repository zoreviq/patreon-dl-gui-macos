import { contextBridge } from "electron";
import RendererAPI, {
  MAIN_PROCESS_RENDERER_API_ALLOWLIST
} from "../../../common/RendererAPI";

const mainAPI = new RendererAPI<"main">(MAIN_PROCESS_RENDERER_API_ALLOWLIST);

contextBridge.exposeInMainWorld("mainAPI", {
  on: mainAPI.on.bind(mainAPI),
  emitMainEvent: mainAPI.emitMainEvent.bind(mainAPI),
  invoke: mainAPI.invoke.bind(mainAPI)
});

declare global {
  interface Window {
    mainAPI: RendererAPI<"main">;
  }
}
