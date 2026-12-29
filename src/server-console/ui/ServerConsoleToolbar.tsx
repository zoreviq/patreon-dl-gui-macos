import { Button, Navbar } from "react-bootstrap";
import { useCallback, useEffect, useState } from "react";
import ToolbarButton from "../../common/ui/components/ToolbarButton";
import type { ServerList } from "../types/Server";
import {
  getStartableServerListEntryIds,
  getStoppableServerListEntryIds
} from "../util/Server";
import { useLanguage } from "../../common/ui/contexts/LanguageProvider";

function ServerConsoleToolbar() {
  const { language, setLanguage, t } = useLanguage();
  const [serverList, setServerList] = useState<ServerList | null>(null);

  useEffect(() => {
    const removeListenerCallbacks = [
      window.serverConsoleAPI.on("serverListUpdate", (list) => {
        setServerList(list);
      })
    ];

    return () => {
      removeListenerCallbacks.forEach((cb) => cb());
    };
  }, []);

  const addServer = useCallback(async () => {
    await window.serverConsoleAPI.invoke("addServer");
  }, []);

  const startAllServers = useCallback(async () => {
    await window.serverConsoleAPI.invoke("startAllServers");
  }, []);

  const stopAllServers = useCallback(async () => {
    await window.serverConsoleAPI.invoke("stopAllServers");
  }, []);

  if (!serverList) {
    return null;
  }

  const startAllButton =
    getStartableServerListEntryIds(serverList).length > 0 ?
      <ToolbarButton
        icon="play_arrow"
        label={t("server.startAll")}
        onClick={startAllServers}
      />
    : null;
  const stopAllButton =
    getStoppableServerListEntryIds(serverList).length > 0 ?
      <ToolbarButton icon="stop" label={t("server.stopAll")} onClick={stopAllServers} />
    : null;

  return (
    <Navbar bg="primary" sticky="top" className="px-2" style={{ height: "3rem" }}>
      <ToolbarButton icon="add" label={t("server.add")} onClick={addServer} />
      {startAllButton}
      {stopAllButton}
      <Button
        size="sm"
        variant="outline-light"
        className="ms-auto"
        title={t("common.toggleLanguageTooltip")}
        onClick={() => setLanguage(language === "zh-CN" ? "en" : "zh-CN")}
      >
        {t("common.toggleLanguage")}
      </Button>
    </Navbar>
  );
}

export default ServerConsoleToolbar;
