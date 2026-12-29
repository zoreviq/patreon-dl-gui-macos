import { shell } from "electron";

export async function openExternalURL(url: string): Promise<void> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    console.warn(`Blocked opening invalid external URL: "${url}"`);
    return;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    console.warn(
      `Blocked opening external URL with disallowed protocol "${parsed.protocol}": "${url}"`
    );
    return;
  }
  await shell.openExternal(parsed.toString());
}
