import type { OpenDialogOptions } from "electron";
import type { Editor } from "./App";
import type { UIConfig, UIConfigSection } from "./UIConfig";
import type { SaveFileConfigResult } from "./MainEvents";
import type { WebBrowserSettings } from "../config/WebBrowserSettings";
import type { FSChooserResult } from "../../common/util/FS";
import type { ToolName, ToolStatus } from "../util/ToolManager";
import type { AppLanguage } from "../../common/i18n/types";

export type MainProcessInvocableMethod =
  | "getEditorPanelWidth"
  | "newEditor"
  | "closeEditor"
  | "openFile"
  | "save"
  | "saveAs"
  | "preview"
  | "saveCurrentConfigAsDefault"
  | "resetDefaultConfig"
  | "openFSChooser"
  | "applyProxy"
  | "requestHelp"
  | "requestAboutInfo"
  | "openExternalBrowser"
  | "setWebBrowserURL"
  | "setWebBrowserURLToHome"
  | "webBrowserBack"
  | "webBrowserForward"
  | "webBrowserReload"
  | "startDownload"
  | "abortDownload"
  | "configureYouTube"
  | "startYouTubeConnect"
  | "cancelYouTubeConnect"
  | "disconnectYouTube"
  | "requestWebBrowserSettings"
  | "saveWebBrowserSettings"
  | "clearSessionData"
  | "manageExternalTools"
  | "getExternalToolStatuses"
  | "downloadExternalTool"
  | "removeExternalTool"
  | "openServerConsole"
  | "openThirdPartyLicenses"
  | "openDirectory"
  | "getShowHelpIcons"
  | "getWarnOnMissingTools"
  | "setWarnOnMissingTools"
  | "getLanguage"
  | "setLanguage";

export type MainProcessInvocableMethodHandler<
  M extends MainProcessInvocableMethod
> =
  M extends "getEditorPanelWidth" ? () => number
  : M extends "newEditor" ? () => void
  : M extends "closeEditor" ? (editor: Editor) => Promise<CloseEditorResult>
  : M extends "openFile" ?
    (currentEditors: Editor[], filePath?: string) => Promise<OpenFileResult>
  : M extends "save" ? (editor: Editor) => Promise<SaveFileConfigResult>
  : M extends "saveAs" ? (editor: Editor) => Promise<SaveFileConfigResult>
  : M extends "saveCurrentConfigAsDefault" ? (editor: Editor) => { success: boolean; }
  : M extends "resetDefaultConfig" ? () => { success: boolean; }
  : M extends "preview" ? (editor: Editor) => void
  : M extends "openFSChooser" ?
    (dialogOptions: OpenDialogOptions) => Promise<FSChooserResult>
  : M extends "applyProxy" ? (editor: Editor) => void
  : M extends "requestHelp" ?
    <S extends UIConfigSection>(section: S, prop: keyof UIConfig[S]) => void
  : M extends "requestAboutInfo" ? () => void
  : M extends "openExternalBrowser" ? (url: string) => void
  : M extends "setWebBrowserURL" ? (url: string) => void
  : M extends "setWebBrowserURLToHome" ? () => void
  : M extends "webBrowserBack" ? () => void
  : M extends "webBrowserForward" ? () => void
  : M extends "webBrowserReload" ? () => void
  : M extends "startDownload" ? (editor: Editor) => void
  : M extends "abortDownload" ? () => void
  : M extends "configureYouTube" ? () => void
  : M extends "startYouTubeConnect" ? () => void
  : M extends "cancelYouTubeConnect" ? () => void
  : M extends "disconnectYouTube" ? () => void
  : M extends "requestWebBrowserSettings" ? () => void
  : M extends "saveWebBrowserSettings" ?
    (settings: WebBrowserSettings) => Promise<void>
  : M extends "clearSessionData" ? () => void
  : M extends "manageExternalTools" ? () => void
  : M extends "getExternalToolStatuses" ? () => Promise<ToolStatus[]>
  : M extends "downloadExternalTool" ? (name: ToolName) => Promise<ToolStatus>
  : M extends "removeExternalTool" ? (name: ToolName) => Promise<ToolStatus>
  : M extends "openServerConsole" ? () => void
  : M extends "openThirdPartyLicenses" ? () => Promise<void>
  : M extends "openDirectory" ? (dirPath: string) => Promise<void>
  : M extends "getShowHelpIcons" ? () => boolean
  : M extends "getWarnOnMissingTools" ? () => boolean
  : M extends "setWarnOnMissingTools" ? (warn: boolean) => boolean
  : M extends "getLanguage" ? () => AppLanguage
  : M extends "setLanguage" ? (language: AppLanguage) => AppLanguage
  : never;

export type CloseEditorResult =
  | {
      canceled: true;
    }
  | {
      canceled: false;
      editor: Editor;
    };

export type OpenFileResult =
  | {
      canceled: true;
      hasError?: undefined;
      editor?: undefined;
      isNewEditor?: undefined;
    }
  | {
      canceled?: undefined;
      hasError: true;
      editor?: undefined;
      isNewEditor?: undefined;
    }
  | {
      canceled?: undefined;
      hasError?: undefined;
      editor: Editor;
      isNewEditor: boolean;
    };
