import path from "path";
import fs from "fs-extra";
import { APP_DATA_PATH } from "../../common/Constants";
import { getErrorString } from "../../common/util/Misc";

export interface UISettings {
  showHelpIcons: boolean;
  warnOnMissingTools: boolean;
}

const UI_SETTINGS_FILE = path.join(APP_DATA_PATH, "UISettings.json");

const DEFAULT_UI_SETTINGS: UISettings = {
  showHelpIcons: true,
  warnOnMissingTools: true
};

export function getUISettings(): UISettings {
  try {
    if (fs.existsSync(UI_SETTINGS_FILE)) {
      const json = fs.readJSONSync(UI_SETTINGS_FILE) as Partial<UISettings>;
      return {
        showHelpIcons:
          typeof json?.showHelpIcons === "boolean" ?
            json.showHelpIcons
          : DEFAULT_UI_SETTINGS.showHelpIcons,
        warnOnMissingTools:
          typeof json?.warnOnMissingTools === "boolean" ?
            json.warnOnMissingTools
          : DEFAULT_UI_SETTINGS.warnOnMissingTools
      };
    }
  } catch (error: unknown) {
    console.warn(
      `Failed to load UI settings from "${UI_SETTINGS_FILE}":`,
      getErrorString(error)
    );
  }
  return { ...DEFAULT_UI_SETTINGS };
}

export function saveUISettings(partial: Partial<UISettings>): UISettings {
  const next: UISettings = {
    ...getUISettings(),
    ...partial
  };
  try {
    fs.ensureDirSync(APP_DATA_PATH);
    fs.writeJSONSync(UI_SETTINGS_FILE, next);
  } catch (error: unknown) {
    console.error(
      `Failed to save UI settings to "${UI_SETTINGS_FILE}":`,
      getErrorString(error)
    );
  }
  return next;
}
