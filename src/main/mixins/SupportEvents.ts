import { app, dialog, shell } from "electron";
import path from "path";
import fs from "fs";
import { spawn } from "child_process";
import type { MainProcessConstructor } from "../MainProcess";
import { getHelpContents } from "../util/Help";
import { APP_URL, UPSTREAM_APP_URL } from "../../common/Constants";
import YouTubeConfigurator from "../util/YouTubeConfigurator";
import {
  downloadTool,
  getToolStatuses,
  removeManagedTool
} from "../util/ToolManager";
import { getLanguage, saveLanguage } from "../../common/config/LanguageSettings";
import { getUISettings, saveUISettings } from "../config/UISettings";
import { translate } from "../../common/i18n";
import { openExternalURL } from "../../common/util/ExternalURL";
import {
  getWebBrowseSettings,
  saveWebBrowserSettings
} from "../config/WebBrowserSettings";
import { getErrorString } from "../../common/util/Misc";
import { resetDefaultConfig, saveDefaultConfig } from "../config/DefaultConfig";

export function SupportEventSupportMixin<TBase extends MainProcessConstructor>(
  Base: TBase
) {
  return class SupportEventSupportedProcess extends Base {
    #youtubeConfigurator: YouTubeConfigurator;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    constructor(...args: any[]) {
      super(...args);
      this.#youtubeConfigurator = new YouTubeConfigurator();
    }

    protected registerMainEventListeners() {
      const callbacks = super.registerMainEventListeners();
      return [
        ...callbacks,

        this.on("uiReady", () => {
          this.#emitYouTubeConnectionStatusEvent();
          void this.#emitExternalToolStatuses();
        }),

        this.handle("saveCurrentConfigAsDefault", (editor) => {
          const result = saveDefaultConfig(editor.config, {
            userAgent: this.resolvedUserAgent
          });
          if (result.hasError) {
            dialog.showErrorBox(
              translate(getLanguage(), "common.error"),
              getErrorString(result.error)
            );
            return { success: false };
          }
          return { success: true };
        }),

        this.handle("resetDefaultConfig", () => {
          try {
            resetDefaultConfig();
          }
          catch (error: unknown) {
            dialog.showErrorBox(
              translate(getLanguage(), "common.error"),
              getErrorString(error)
            );
            return { success: false };
          }
          return { success: true };
        }),

        this.handle("requestHelp", (section, prop) => {
          return new Promise<void>((resolve) => {
            try {
              const contents = getHelpContents(section, prop, getLanguage());

              this.on(
                "helpModalClose",
                () => {
                  this.win.hideModalView();
                  resolve();
                },
                { once: true }
              );

              this.win.showModalView();
              this.emitRendererEvent(this.win.modalView, "requestHelpResult", {
                contents
              });
            } catch (error: unknown) {
              dialog.showErrorBox(
                translate(getLanguage(), "common.error"),
                getErrorString(error)
              );
              this.win.hideModalView();
              resolve();
            }
          });
        }),

        this.handle("requestAboutInfo", () => {
          return new Promise<void>((resolve) => {
            this.on(
              "aboutModalClose",
              () => {
                this.win.hideModalView();
                resolve();
              },
              { once: true }
            );
            this.win.showModalView();
            this.emitRendererEvent(this.win.modalView, "aboutInfo", {
              appName: app.getName(),
              appVersion: app.getVersion(),
              appURL: APP_URL,
              upstreamURL: UPSTREAM_APP_URL
            });
          });
        }),

        this.handle("openExternalBrowser", (url) => {
          return openExternalURL(url);
        }),

        this.handle("configureYouTube", () => {
          return new Promise<void>((resolve) => {
            this.on(
              "youtubeConfiguratorModalClose",
              () => {
                this.#cleanupYouTubeConfigurator();
                this.win.hideModalView();
                resolve();
              },
              { once: true }
            );
            this.win.showModalView();
            this.emitRendererEvent(
              this.win.modalView,
              "youtubeConfiguratorStart",
              YouTubeConfigurator.getConnectionStatus()
            );
          });
        }),

        this.handle("startYouTubeConnect", () => {
          this.#cleanupYouTubeConfigurator();
          this.#youtubeConfigurator.on("verificationInfo", (info) => {
            this.emitRendererEvent(
              this.win.modalView,
              "youtubeConnectVerificationInfo",
              info
            );
          });
          this.#youtubeConfigurator.on("end", (result) => {
            this.emitRendererEvent(
              this.win.modalView,
              "youtubeConnectResult",
              result
            );
            this.#emitYouTubeConnectionStatusEvent();
            this.#cleanupYouTubeConfigurator();
          });
          this.#youtubeConfigurator.startConnect();
        }),

        this.handle("cancelYouTubeConnect", () => {
          this.#cleanupYouTubeConfigurator();
        }),

        this.handle("disconnectYouTube", () => {
          this.#youtubeConfigurator.resetConnectionStatus();
          this.#emitYouTubeConnectionStatusEvent();
          this.emitRendererEvent(
            this.win.modalView,
            "youtubeConfiguratorStart",
            YouTubeConfigurator.getConnectionStatus()
          );
        }),

        this.handle("requestWebBrowserSettings", () => {
          return new Promise<void>((resolve) => {
            this.on(
              "webBrowserSettingsModalClose",
              () => {
                this.win.hideModalView();
                resolve();
              },
              { once: true }
            );
            this.win.showModalView();
            this.emitRendererEvent(
              this.win.modalView,
              "webBrowserSettings",
              getWebBrowseSettings()
            );
          });
        }),

        this.handle("saveWebBrowserSettings", async (settings) => {
          try {
            settings.userAgent = settings.userAgent.trim();
            const newUserAgent = settings.userAgent || this.defaultUserAgent;
            const userAgentChanged = newUserAgent !== this.resolvedUserAgent;
            saveWebBrowserSettings(settings);
            if (userAgentChanged) {
              this.resolvedUserAgent = newUserAgent;
              this.win.setUserAgent(newUserAgent);
            }
          } catch (error: unknown) {
            const lang = getLanguage();
            await dialog.showMessageBox(this.win, {
              title: translate(lang, "common.error"),
              message: translate(lang, "dialog.saveSettingsError", {
                error: getErrorString(error)
              }),
              buttons: [translate(lang, "common.ok")]
            });
          }
        }),

        this.handle("clearSessionData", async () => {
          const lang = getLanguage();
          const dialogOpts = {
            title: translate(lang, "dialog.confirm"),
            message: translate(lang, "dialog.clearSessionMessage"),
            buttons: [
              translate(lang, "common.cancel"),
              translate(lang, "common.proceed")
            ],
            cancelId: 0,
            defaultId: 1
          };
          const result = await dialog.showMessageBox(this.win, dialogOpts);
          if (result.response === dialogOpts.cancelId) {
            return;
          }
          await this.win.clearSessionData(true);
          await dialog.showMessageBox(this.win, {
            title: "",
            message: translate(lang, "dialog.clearSessionDone"),
            buttons: [translate(lang, "common.ok")]
          });
        }),

        this.handle("manageExternalTools", () => {
          return new Promise<void>((resolve) => {
            (async () => {
              this.on(
                "externalToolsModalClose",
                () => {
                  this.win.hideModalView();
                  resolve();
                },
                { once: true }
              );
              this.win.showModalView();
              const statuses = await getToolStatuses();
              this.emitRendererEvent(
                this.win.modalView,
                "externalToolsModalOpen",
                statuses
              );
            })();
          });
        }),

        this.handle("getExternalToolStatuses", async () => {
          return getToolStatuses();
        }),

        this.handle("downloadExternalTool", async (name) => {
          const status = await downloadTool(name, (progress) => {
            this.emitRendererEvent(
              this.win.modalView,
              "externalToolDownloadProgress",
              progress
            );
          });
          void this.#emitExternalToolStatuses();
          return status;
        }),

        this.handle("removeExternalTool", async (name) => {
          const status = await removeManagedTool(name);
          void this.#emitExternalToolStatuses();
          return status;
        }),

        this.handle("openServerConsole", () => {
          const args = app.isPackaged ?
              ["--server-console"]
            : [app.getAppPath(), "--server-console"];
          try {
            const child = spawn(process.execPath, args, {
              detached: true,
              stdio: "ignore"
            });
            child.unref();
          } catch (error: unknown) {
            const lang = getLanguage();
            dialog.showErrorBox(
              translate(lang, "common.error"),
              translate(lang, "dialog.launchServerConsoleError", {
                error: getErrorString(error)
              })
            );
          }
        }),

        this.handle("openThirdPartyLicenses", async () => {
          const candidatePaths = [
            path.join(process.resourcesPath, "THIRD_PARTY_LICENSES.md"),
            path.join(app.getAppPath(), "THIRD_PARTY_LICENSES.md")
          ];
          const target = candidatePaths.find((p) => fs.existsSync(p));
          if (!target) {
            const lang = getLanguage();
            dialog.showErrorBox(
              translate(lang, "common.error"),
              translate(lang, "dialog.licensesNotFound")
            );
            return;
          }
          const err = await shell.openPath(target);
          if (err) {
            dialog.showErrorBox(translate(getLanguage(), "common.error"), err);
          }
        }),

        this.handle("openDirectory", async (dirPath) => {
          const lang = getLanguage();
          if (typeof dirPath !== "string" || !dirPath.trim()) {
            dialog.showErrorBox(
              translate(lang, "common.error"),
              translate(lang, "dialog.outputDirNotFound", {
                path: String(dirPath ?? "")
              })
            );
            return;
          }
          const resolved = path.resolve(dirPath);
          let stat: fs.Stats;
          try {
            stat = fs.lstatSync(resolved);
          } catch {
            dialog.showErrorBox(
              translate(lang, "common.error"),
              translate(lang, "dialog.outputDirNotFound", { path: resolved })
            );
            return;
          }
          const blockedMacBundleExts = [
            ".app",
            ".pkg",
            ".mpkg",
            ".workflow",
            ".action",
            ".prefpane",
            ".saver",
            ".qlgenerator",
            ".download",
            ".appdownload",
            ".bundle",
            ".xpc",
            ".osax"
          ];
          const ext = path.extname(resolved).toLowerCase();
          if (
            stat.isSymbolicLink() ||
            !stat.isDirectory() ||
            (process.platform === "darwin" &&
              blockedMacBundleExts.includes(ext))
          ) {
            dialog.showErrorBox(
              translate(lang, "common.error"),
              translate(lang, "dialog.openOutputDirError", {
                error: resolved
              })
            );
            return;
          }
          let realResolved: string;
          try {
            realResolved = fs.realpathSync(resolved);
          } catch {
            dialog.showErrorBox(
              translate(lang, "common.error"),
              translate(lang, "dialog.outputDirNotFound", { path: resolved })
            );
            return;
          }
          const realExt = path.extname(realResolved).toLowerCase();
          const hasAppAncestor = realResolved
            .split(path.sep)
            .some((seg) => seg.toLowerCase().endsWith(".app"));
          if (
            process.platform === "darwin" &&
            (blockedMacBundleExts.includes(realExt) || hasAppAncestor)
          ) {
            dialog.showErrorBox(
              translate(lang, "common.error"),
              translate(lang, "dialog.openOutputDirError", {
                error: realResolved
              })
            );
            return;
          }
          const err = await shell.openPath(realResolved);
          if (err) {
            dialog.showErrorBox(
              translate(lang, "common.error"),
              translate(lang, "dialog.openOutputDirError", { error: err })
            );
          }
        }),

        this.handle("getShowHelpIcons", () => {
          return getUISettings().showHelpIcons;
        }),

        this.handle("getWarnOnMissingTools", () => {
          return getUISettings().warnOnMissingTools;
        }),

        this.handle("setWarnOnMissingTools", (warn) => {
          const saved = saveUISettings({ warnOnMissingTools: Boolean(warn) });
          this.setAppMenu();
          this.emitRendererEvent(
            this.win.editorView,
            "warnOnMissingToolsChanged",
            saved.warnOnMissingTools
          );
          this.emitRendererEvent(
            this.win.modalView,
            "warnOnMissingToolsChanged",
            saved.warnOnMissingTools
          );
          return saved.warnOnMissingTools;
        }),

        this.handle("getLanguage", () => {
          return getLanguage();
        }),

        this.handle("setLanguage", (language) => {
          const saved = saveLanguage(language);
          this.setAppMenu();
          this.emitRendererEvent(this.win.editorView, "languageChanged", saved);
          this.emitRendererEvent(this.win.modalView, "languageChanged", saved);
          return saved;
        })
      ];
    }

    async #emitExternalToolStatuses() {
      try {
        const statuses = await getToolStatuses();
        this.emitRendererEvent(
          this.win.editorView,
          "externalToolStatusesChanged",
          statuses
        );
      } catch (error: unknown) {
        console.warn("Failed to refresh external tool statuses:", error);
      }
    }

    #emitYouTubeConnectionStatusEvent() {
      this.emitRendererEvent(
        this.win.editorView,
        "youtubeConnectionStatus",
        YouTubeConfigurator.getConnectionStatus()
      );
    }

    #cleanupYouTubeConfigurator() {
      this.#youtubeConfigurator.removeAllListeners();
      this.#youtubeConfigurator.endConnect();
    }
  };
}
