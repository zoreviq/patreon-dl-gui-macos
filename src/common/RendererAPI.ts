import type { IpcRendererEvent } from "electron";
import { ipcRenderer } from "electron";
import type {
  ProcessInvocableMethod,
  ProcessInvocableMethodHandler,
  ProcessMainEvent,
  ProcessMainEventListener,
  ProcessRendererEvent,
  ProcessRendererEventListener,
  ProcessType
} from "./ProcessBase";

export interface RendererAPIAllowlist<T extends ProcessType> {
  rendererEvents: readonly ProcessRendererEvent<T>[];
  mainEvents: readonly ProcessMainEvent<T>[];
  invocableMethods: readonly ProcessInvocableMethod<T>[];
}

export const MAIN_PROCESS_RENDERER_API_ALLOWLIST: RendererAPIAllowlist<"main"> = {
  rendererEvents: [
    "editorCreated",
    "youtubeConnectionStatus",
    "browserPageInfo",
    "previewInfo",
    "promptOverwriteOnSave",
    "downloaderInit",
    "downloaderStart",
    "downloaderEnd",
    "downloaderLogMessage",
    "execUICommand",
    "requestHelpResult",
    "aboutInfo",
    "recentDocumentsInfo",
    "browserPageNavigated",
    "applyProxyResult",
    "youtubeConfiguratorStart",
    "youtubeConnectVerificationInfo",
    "youtubeConnectResult",
    "webBrowserSettings",
    "externalToolsModalOpen",
    "externalToolDownloadProgress",
    "externalToolStatusesChanged",
    "warnOnMissingToolsChanged",
    "languageChanged"
  ],
  mainEvents: [
    "uiReady",
    "viewBoundsChange",
    "activeEditorChange",
    "confirmSave",
    "confirmSaveModalClose",
    "modifiedEditorsChange",
    "previewModalClose",
    "helpModalClose",
    "aboutModalClose",
    "confirmStartDownload",
    "downloaderModalClose",
    "youtubeConfiguratorModalClose",
    "webBrowserSettingsModalClose",
    "externalToolsModalClose"
  ],
  invocableMethods: [
    "getEditorPanelWidth",
    "newEditor",
    "closeEditor",
    "openFile",
    "save",
    "saveAs",
    "preview",
    "saveCurrentConfigAsDefault",
    "resetDefaultConfig",
    "openFSChooser",
    "applyProxy",
    "requestHelp",
    "requestAboutInfo",
    "openExternalBrowser",
    "setWebBrowserURL",
    "setWebBrowserURLToHome",
    "webBrowserBack",
    "webBrowserForward",
    "webBrowserReload",
    "startDownload",
    "abortDownload",
    "configureYouTube",
    "startYouTubeConnect",
    "cancelYouTubeConnect",
    "disconnectYouTube",
    "requestWebBrowserSettings",
    "saveWebBrowserSettings",
    "clearSessionData",
    "manageExternalTools",
    "getExternalToolStatuses",
    "downloadExternalTool",
    "removeExternalTool",
    "openServerConsole",
    "openThirdPartyLicenses",
    "openDirectory",
    "getShowHelpIcons",
    "getWarnOnMissingTools",
    "setWarnOnMissingTools",
    "getLanguage",
    "setLanguage"
  ]
};

export const SERVER_CONSOLE_RENDERER_API_ALLOWLIST: RendererAPIAllowlist<"serverConsole"> = {
  rendererEvents: [
    "serverListUpdate",
    "showAddServerForm",
    "showEditServerForm",
    "closeServerForm",
    "languageChanged"
  ],
  mainEvents: ["uiReady"],
  invocableMethods: [
    "selectServerListEntry",
    "openFSChooser",
    "addServer",
    "editServer",
    "saveServerFormData",
    "cancelServerForm",
    "deleteServer",
    "startServer",
    "stopServer",
    "startAllServers",
    "stopAllServers",
    "openExternalBrowser",
    "getLanguage",
    "setLanguage"
  ]
};

export default class RendererAPI<T extends ProcessType> {
  #rendererEvents: Set<string>;
  #mainEvents: Set<string>;
  #invocableMethods: Set<string>;

  constructor(allowlist: RendererAPIAllowlist<T>) {
    this.#rendererEvents = new Set(allowlist.rendererEvents);
    this.#mainEvents = new Set(allowlist.mainEvents);
    this.#invocableMethods = new Set(allowlist.invocableMethods);
  }

  on<E extends ProcessRendererEvent<T>>(
    eventName: E,
    listener: ProcessRendererEventListener<T, E>,
    options?: { once?: boolean }
  ) {
    if (!this.#rendererEvents.has(eventName)) {
      throw new Error(`Blocked unauthorized IPC channel "${String(eventName)}"`);
    }
    const internalListener = (
      _event: IpcRendererEvent,
      ...args: Parameters<ProcessRendererEventListener<T, E>>
    ) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (listener as any)(...args);
    };
    const once = options?.once ?? false;
    if (once) {
      ipcRenderer.once(eventName, internalListener);
    } else {
      ipcRenderer.on(eventName, internalListener);
    }
    return () => {
      ipcRenderer.off(eventName, internalListener);
    };
  }

  emitMainEvent<E extends ProcessMainEvent<T>>(
    eventName: E,
    ...args: Parameters<ProcessMainEventListener<T, E>>
  ) {
    if (!this.#mainEvents.has(eventName)) {
      throw new Error(`Blocked unauthorized IPC channel "${String(eventName)}"`);
    }
    ipcRenderer.send(eventName, ...args);
  }

  invoke<M extends ProcessInvocableMethod<T>>(
    methodName: M,
    ...args: Parameters<ProcessInvocableMethodHandler<T, M>>
  ): Promise<ReturnType<ProcessInvocableMethodHandler<T, M>>> {
    if (!this.#invocableMethods.has(methodName)) {
      throw new Error(`Blocked unauthorized IPC channel "${String(methodName)}"`);
    }
    return ipcRenderer.invoke(methodName, ...args);
  }
}
