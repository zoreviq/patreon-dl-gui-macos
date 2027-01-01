import PatreonDownloader, { isDenoInstalled } from "patreon-dl";
import { convertUIConfigToPatreonDLOptions } from "../Downloader";
import type { DownloaderBundle, MainProcessConstructor } from "../MainProcess";
import type { Editor } from "../types/App";
import ObjectHelper from "../util/ObjectHelper";
import { dialog } from "electron";
import _ from "lodash";
import { getErrorString } from "../../common/util/Misc";
import { getLanguage } from "../../common/config/LanguageSettings";
import { translate } from "../../common/i18n";
import { detectTool } from "../util/ToolManager";
import { getUISettings } from "../config/UISettings";

export function DownloadEventSupportMixin<TBase extends MainProcessConstructor>(
  Base: TBase
) {
  return class DownloadEventSupportedProcess extends Base {
    #showMissingToolsWarning = true;

    protected registerMainEventListeners() {
      const callbacks = super.registerMainEventListeners();
      return [
        ...callbacks,

        this.handle("startDownload", (editor: Editor) => {
          return new Promise<void>((resolve) => {
            (async () => {
              const showModalAndWait = () => {
                this.on(
                  "downloaderModalClose",
                  () => {
                    this.win.hideModalView();
                    resolve();
                  },
                  { once: true }
                );
                this.win.showModalView();
              };
              try {
                const {
                  targetURL,
                  bootstrapData,
                  downloaderOptions,
                  consoleLogger,
                  fileLogger,
                  prompt
                } = convertUIConfigToPatreonDLOptions(editor.config, {
                  userAgent: this.resolvedUserAgent
                });
                if (bootstrapData) {
                  console.debug(
                    "DownloadEvent: instantiating PatreonDownloader with bootstrapData:",
                    bootstrapData
                  );
                } else {
                  console.debug(
                    "DownloadEvent: bootstrapData not available - instantiating PatreonDownloader with targetURL:",
                    targetURL
                  );
                }
                this.downloader = {
                  instance: await PatreonDownloader.getInstance(
                    bootstrapData || targetURL,
                    downloaderOptions
                  ),
                  consoleLogger,
                  abortController: new AbortController(),
                  status: "init"
                };
                const dlConfig = this.downloader.instance.getConfig();

                const action = await this.#showMissingToolsWarningDialog(dlConfig);
                if (action === "openTools") {
                  this.downloader = null;
                  resolve();
                  this.execUICommand("manageExternalTools");
                  return;
                }

                showModalAndWait();
                this.emitRendererEvent(this.win.modalView, "downloaderInit", {
                  hasError: false,
                  downloaderConfig: ObjectHelper.clean(
                    this.#getDisplayConfig(dlConfig),
                    {
                      deep: true,
                      cleanNulls: true,
                      cleanEmptyObjects: true
                    }
                  ),
                  fileLoggerConfig: fileLogger.getConfig(),
                  prompt,
                  outDir: dlConfig.outDir
                });

                this.on(
                  "confirmStartDownload",
                  async (result) => {
                    if (result.confirmed) {
                      await this.#startDownloader();
                    } else {
                      this.downloader = null;
                    }
                  },
                  { once: true }
                );
              } catch (error: unknown) {
                const errMsg = getErrorString(error);
                this.downloader = null;
                showModalAndWait();
                this.emitRendererEvent(this.win.modalView, "downloaderInit", {
                  hasError: true,
                  error: translate(getLanguage(), "downloader.errorPrefix", {
                    error: errMsg
                  })
                });
              }
            })();
          });
        }),

        this.handle("abortDownload", () => {
          if (!this.#checkDownloaderExists(this.downloader)) {
            return;
          }
          this.downloader.abortController.abort();
        })
      ];
    }

    #checkDownloaderExists(
      downloader: DownloaderBundle | null
    ): downloader is DownloaderBundle {
      if (!downloader) {
        const lang = getLanguage();
        dialog.showErrorBox(
          translate(lang, "common.error"),
          translate(lang, "dialog.downloaderDestroyed")
        );
        return false;
      }
      return true;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    #getDisplayConfig(config: ReturnType<PatreonDownloader<any>["getConfig"]>) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const displayConfig = _.cloneDeep(config) as any;
      delete displayConfig.type;
      delete displayConfig.postFetch;
      delete displayConfig.productId;
      if (typeof displayConfig.cookie === "string" && displayConfig.cookie.trim()) {
        displayConfig.cookie = "******";
      }
      if (Array.isArray(displayConfig.embedDownloaders)) {
        for (const entry of displayConfig.embedDownloaders) {
          if (entry && typeof entry.exec === "string") {
            entry.exec = entry.exec.replace(
              /(--video-password\s+)("(?:\\.|[^"\\])*"|'[^']*'|\S+)/g,
              '$1"******"'
            );
          }
        }
      }
      if (config.include?.postsPublished?.after) {
        displayConfig.include.postsPublished.after =
          config.include.postsPublished.after.toString();
      }
      if (config.include?.postsPublished?.before) {
        displayConfig.include.postsPublished.before =
          config.include.postsPublished.before.toString();
      }
      if (config.include?.productsPublished?.after) {
        displayConfig.include.productsPublished.after =
          config.include.productsPublished.after.toString();
      }
      if (config.include?.productsPublished?.before) {
        displayConfig.include.productsPublished.before =
          config.include.productsPublished.before.toString();
      }
      if (config.include?.mediaByFilename) {
        for (const [k, v] of Object.entries(config.include.mediaByFilename)) {
          if (v) {
            if (v.startsWith("!")) {
              const stripped = v.substring(1);
              if (!stripped) {
                delete displayConfig.include.mediaByFilename[k];
              } else {
                displayConfig.include.mediaByFilename[k] = {
                  pattern: v.substring(1),
                  "case-sensitive": false
                };
              }
            } else {
              displayConfig.include.mediaByFilename[k] = {
                pattern: v,
                "case-sensitive": true
              };
            }
          }
        }
      }
      return displayConfig;
    }

    async #showMissingToolsWarningDialog(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      config: ReturnType<PatreonDownloader<any>["getConfig"]>
    ): Promise<"continue" | "openTools"> {
      if (!getUISettings().warnOnMissingTools || !this.#showMissingToolsWarning) {
        return "continue";
      }
      const missing: string[] = [];
      if (!config.pathToFFmpeg && !detectTool("ffmpeg")) {
        missing.push("FFmpeg");
      }
      const ytExternalDownloader =
        config.embedDownloaders &&
        config.embedDownloaders.find(
          (downloader) => downloader.provider === "YouTube" && downloader.exec
        );
      if (
        !ytExternalDownloader &&
        !isDenoInstalled(config.pathToDeno || undefined).installed
      ) {
        missing.push("Deno");
      }
      if (missing.length === 0) {
        return "continue";
      }
      const toolsText = missing.join(", ");
      const lang = getLanguage();
      const result = await dialog.showMessageBox(this.win, {
        type: "warning",
        buttons: [
          translate(lang, "dialog.continueAnyway"),
          translate(lang, "dialog.openExternalTools")
        ],
        checkboxLabel: translate(lang, "dialog.dontShowAgainSession"),
        cancelId: 0,
        defaultId: 1,
        title: translate(lang, "common.warning"),
        message: translate(lang, "dialog.missingToolsTitle", {
          tools: toolsText
        }),
        detail: translate(lang, "dialog.missingToolsDetail", {
          tools: toolsText
        })
      });
      if (result.checkboxChecked) {
        this.#showMissingToolsWarning = false;
      }
      return result.response === 1 ? "openTools" : "continue";
    }

    async #startDownloader() {
      if (!this.#checkDownloaderExists(this.downloader)) {
        return;
      }
      try {
        this.downloader.consoleLogger.on("message", (message) => {
          this.emitRendererEvent(
            this.win.modalView,
            "downloaderLogMessage",
            message
          );
        });
        this.downloader.status = "running";
        this.emitRendererEvent(this.win.modalView, "downloaderStart");
        await this.downloader.instance.start({
          signal: this.downloader.abortController.signal
        });
        this.downloader.status = "end";
        if (this.downloader.abortController.signal.aborted) {
          this.emitRendererEvent(this.win.modalView, "downloaderEnd", {
            hasError: false,
            aborted: true
          });
          return;
        }
        this.emitRendererEvent(this.win.modalView, "downloaderEnd", {
          hasError: false,
          aborted: false
        });
      } catch (error: unknown) {
        this.downloader.status = "end";
        this.emitRendererEvent(this.win.modalView, "downloaderEnd", {
          hasError: true,
          error: getErrorString(error)
        });
      } finally {
        this.downloader.consoleLogger.removeAllListeners();
        this.downloader = null;
      }
    }
  };
}
