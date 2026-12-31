import { existsSync, readFileSync } from "fs";
import type { UIConfig, UIConfigSection } from "../types/UIConfig";
import type { AppLanguage } from "../../common/i18n/types";
import { translate } from "../../common/i18n";
import path from "path";
import { dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

export function getHelpContents<S extends UIConfigSection>(
  section: S,
  prop: keyof UIConfig[S],
  lang: AppLanguage = "en"
) {
  const helpRoot = path.resolve(__dirname, "assets/main/help");
  const relativePath = path.join(String(section), `${String(prop)}.md`);
  const filePath = path.resolve(helpRoot, relativePath);
  if (!filePath.startsWith(helpRoot + path.sep)) {
    throw Error(
      translate(lang, "help.errInvalidPath", {
        section: String(section),
        prop: String(prop)
      })
    );
  }
  if (lang !== "en") {
    const localizedRoot = path.resolve(helpRoot, lang);
    const localizedPath = path.resolve(localizedRoot, relativePath);
    if (
      localizedRoot.startsWith(helpRoot + path.sep) &&
      localizedPath.startsWith(localizedRoot + path.sep) &&
      existsSync(localizedPath)
    ) {
      return readFileSync(localizedPath).toString();
    }
  }
  if (!existsSync(filePath)) {
    throw Error(
      translate(lang, "help.errFileNotFound", {
        section: String(section),
        prop: String(prop),
        filePath
      })
    );
  }
  return readFileSync(filePath).toString();
}
