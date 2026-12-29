import path from "path";
import fs from "fs-extra";
import { app } from "electron";
import { APP_DATA_PATH } from "../Constants";
import type { AppLanguage } from "../i18n/types";
import { getErrorString } from "../util/Misc";

const LANGUAGE_SETTINGS_FILE = path.join(APP_DATA_PATH, "Language.json");

function isValidLanguage(value: unknown): value is AppLanguage {
  return value === "en" || value === "zh-CN";
}

function getDefaultLanguage(): AppLanguage {
  try {
    const locale = app.getLocale().toLowerCase();
    return locale.startsWith("zh") ? "zh-CN" : "en";
  } catch {
    return "en";
  }
}

export function getLanguage(): AppLanguage {
  try {
    if (fs.existsSync(LANGUAGE_SETTINGS_FILE)) {
      const json = fs.readJSONSync(LANGUAGE_SETTINGS_FILE) as {
        language?: unknown;
      };
      if (isValidLanguage(json?.language)) {
        return json.language;
      }
    }
  } catch (error: unknown) {
    console.warn(
      `Failed to load language setting from "${LANGUAGE_SETTINGS_FILE}":`,
      getErrorString(error)
    );
  }
  return getDefaultLanguage();
}

export function saveLanguage(language: AppLanguage): AppLanguage {
  const normalized: AppLanguage = isValidLanguage(language) ? language : "en";
  try {
    fs.ensureDirSync(APP_DATA_PATH);
    fs.writeJSONSync(LANGUAGE_SETTINGS_FILE, { language: normalized });
  } catch (error: unknown) {
    console.error(
      `Failed to save language setting to "${LANGUAGE_SETTINGS_FILE}":`,
      getErrorString(error)
    );
  }
  return normalized;
}
