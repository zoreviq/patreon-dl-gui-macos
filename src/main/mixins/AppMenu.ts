import { app, Menu } from "electron";
import type { MainProcessConstructor } from "../MainProcess";
import RecentDocuments from "../util/RecentDocuments";
import { getLanguage, saveLanguage } from "../../common/config/LanguageSettings";
import { getUISettings, saveUISettings } from "../config/UISettings";
import { translate } from "../../common/i18n";

export interface AppMenuOptions {
  enabled?: {
    save?: boolean;
    saveAs?: boolean;
    preview?: boolean;
    startDownload?: boolean;
  };
}

export function AppMenuSupportMixin<TBase extends MainProcessConstructor>(
  Base: TBase
) {
  return class AppMenuSupportedProcess extends Base {
    #currentAppMenuOptions?: AppMenuOptions;

    setAppMenu(options?: AppMenuOptions) {
      options = options || this.#currentAppMenuOptions;
      const lang = getLanguage();
      const t = (key: Parameters<typeof translate>[1], params?: Record<string, string | number>) =>
        translate(lang, key, params);
      const switchLanguage = (next: "en" | "zh-CN") => {
        const saved = saveLanguage(next);
        this.setAppMenu(options);
        this.emitRendererEvent(this.win.editorView, "languageChanged", saved);
        this.emitRendererEvent(this.win.modalView, "languageChanged", saved);
      };
      const recentDocuments = RecentDocuments.list();
      const recentDocumentMenuItems =
        recentDocuments.map<Electron.MenuItemConstructorOptions>((doc) => ({
          label: doc.name,
          click: () => this.execUICommand("openFile", doc.filePath)
        }));
      if (recentDocuments.length > 0) {
        recentDocumentMenuItems.push(
          {
            type: "separator"
          },
          {
            label: t("menu.clearRecent"),
            click: () => {
              RecentDocuments.clear();
              this.setAppMenu();
              this.emitRendererEvent(
                this.win.editorView,
                "recentDocumentsInfo",
                {
                  entries: RecentDocuments.list()
                }
              );
            }
          }
        );
      }
      const isMac = process.platform === "darwin";
      const template: Electron.MenuItemConstructorOptions[] = [
        ...(isMac ?
          [
            {
              label: app.name,
              submenu: [
                {
                  label: t("menu.aboutApp", { appName: app.name }),
                  click: () => this.execUICommand("showAbout")
                },
                { type: "separator" },
                { role: "services", label: t("menu.services") },
                { type: "separator" },
                { role: "hide", label: t("menu.hideApp", { appName: app.name }) },
                { role: "hideOthers", label: t("menu.hideOthers") },
                { role: "unhide", label: t("menu.showAll") },
                { type: "separator" },
                {
                  label: t("menu.quitApp", { appName: app.name }),
                  accelerator: "Command+Q",
                  click: () => this.end()
                }
              ] as Electron.MenuItemConstructorOptions[]
            }
          ]
        : []),
        {
          label: t("menu.file"),
          submenu: [
            {
              label: t("menu.new"),
              accelerator: "CommandOrControl+N",
              click: () => this.execUICommand("createEditor")
            },
            {
              label: t("menu.open"),
              accelerator: "CommandOrControl+O",
              click: () => this.execUICommand("openFile")
            },
            {
              label: t("menu.openRecent"),
              visible: recentDocumentMenuItems.length > 0,
              submenu: recentDocumentMenuItems
            },
            {
              label: t("menu.save"),
              accelerator: "CommandOrControl+S",
              enabled: options?.enabled?.save ?? true,
              click: () => this.execUICommand("save")
            },
            {
              label: t("menu.saveAs"),
              enabled: options?.enabled?.saveAs ?? true,
              click: () => this.execUICommand("saveAs")
            },
            {
              label: t("menu.closeTab"),
              accelerator: "CommandOrControl+W",
              click: () => {
                if (this.activeEditor) {
                  this.execUICommand("closeActiveEditor");
                } else {
                  this.end();
                }
              }
            },
            {
              type: "separator"
            },
            {
              label: t("menu.preview"),
              accelerator: "CommandOrControl+Shift+P",
              enabled: options?.enabled?.preview ?? true,
              click: () => this.execUICommand("preview")
            },
            {
              type: "separator"
            },
            {
              label: t("menu.defaultSettings"),
              submenu: [
                {
                  label: t("menu.saveDefaultSettings"),
                  click: () => this.execUICommand("saveCurrentConfigAsDefault")
                },
                {
                  label: t("menu.resetDefaultSettings"),
                  click: () => this.execUICommand("resetDefaultConfig")
                }
              ]
            },
            ...(!isMac ?
              [
                { type: "separator" as const },
                {
                  label: t("menu.exit"),
                  click: () => this.end()
                }
              ]
            : [])
          ]
        },
        {
          label: t("menu.edit"),
          submenu: [
            { role: "undo", label: t("menu.undo") },
            { role: "redo", label: t("menu.redo") },
            { type: "separator" },
            { role: "cut", label: t("menu.cut") },
            { role: "copy", label: t("menu.copy") },
            { role: "paste", label: t("menu.paste") },
            { role: "selectAll", label: t("menu.selectAll") }
          ]
        },
        {
          label: t("menu.run"),
          submenu: [
            {
              label: t("menu.startDownload"),
              accelerator: isMac ? "Command+Return" : "F5",
              enabled: options?.enabled?.startDownload ?? true,
              click: () => this.execUICommand("startDownload")
            },
            {
              label: t("menu.youtubeConfigurator"),
              click: () => this.execUICommand("configureYouTube")
            },
            { type: "separator" },
            {
              label: t("menu.manageExternalTools"),
              click: () => this.execUICommand("manageExternalTools")
            },
            {
              type: "checkbox",
              label: t("menu.warnOnMissingTools"),
              checked: getUISettings().warnOnMissingTools,
              click: (e) => {
                const saved = saveUISettings({ warnOnMissingTools: e.checked });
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
              }
            },
            {
              label: t("menu.openServerConsole"),
              click: () => this.execUICommand("openServerConsole")
            }
          ]
        },
        {
          label: t("menu.language"),
          submenu: [
            {
              type: "radio",
              label: "简体中文",
              checked: lang === "zh-CN",
              click: () => switchLanguage("zh-CN")
            },
            {
              type: "radio",
              label: "English",
              checked: lang === "en",
              click: () => switchLanguage("en")
            }
          ]
        },
        ...(isMac ?
          [
            {
              label: t("menu.window"),
              submenu: [
                { role: "minimize", label: t("menu.minimize") },
                { role: "zoom", label: t("menu.zoom") },
                { type: "separator" },
                {
                  label: t("menu.closeWindow"),
                  accelerator: "Command+Shift+W",
                  click: () => this.end()
                }
              ] as Electron.MenuItemConstructorOptions[]
            }
          ]
        : []),
        {
          label: t("menu.help"),
          submenu: [
            {
              type: "checkbox",
              label: t("menu.showHelpIcons"),
              checked: getUISettings().showHelpIcons,
              click: (e) => {
                saveUISettings({ showHelpIcons: e.checked });
                this.execUICommand("showHelpIcons", e.checked);
              }
            },
            {
              type: "separator"
            },
            {
              label: t("menu.about"),
              click: () => {
                this.execUICommand("showAbout");
              }
            }
          ]
        }
      ];
      Menu.setApplicationMenu(Menu.buildFromTemplate(template));
      this.#currentAppMenuOptions = options;
    }
  };
}
