import type { Server, ServerList } from "./Server";
import type { AppLanguage } from "../../common/i18n/types";

export type ServerConsoleRendererEvent =
  | "serverListUpdate"
  | "showAddServerForm"
  | "showEditServerForm"
  | "closeServerForm"
  | "languageChanged";

export type ServerConsoleMainEvent = "uiReady";

export type ServerConsoleRendererEventListener<
  E extends ServerConsoleRendererEvent
> =
  E extends "serverListUpdate" ? (list: ServerList) => void
  : E extends "showAddServerForm" ? () => void
  : E extends "showEditServerForm" ? (server: Server) => void
  : E extends "closeServerForm" ? () => void
  : E extends "languageChanged" ? (language: AppLanguage) => void
  : never;

export type ServerConsoleMainEventListener<E extends ServerConsoleMainEvent> =
  E extends "uiReady" ? () => void : never;
