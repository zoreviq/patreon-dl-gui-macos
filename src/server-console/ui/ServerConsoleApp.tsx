import "bootswatch/dist/darkly/bootstrap.min.css";
import "material-icons/iconfont/material-icons.css";
import "material-symbols";
import "./styles/main.css";
import "../../common/ui/styles/components.css";
import { useEffect } from "react";
import { Stack } from "react-bootstrap";
import ServerListTable from "./components/ServerListTable";
import ServerConsoleToolbar from "./ServerConsoleToolbar";
import ServerFormModal from "./components/ServerFormModal";
import { useLanguage } from "../../common/ui/contexts/LanguageProvider";

function ServerConsoleApp() {
  const { t } = useLanguage();

  useEffect(() => {
    window.serverConsoleAPI.emitMainEvent("uiReady");
  }, []);

  return (
    <>
      <Stack className="vw-100 vh-100">
        <ServerConsoleToolbar />
        <div className="px-3 py-2 bg-dark border-bottom border-secondary d-flex align-items-center gap-2 small text-warning">
          <span
            className="material-symbols-outlined flex-shrink-0"
            style={{ fontSize: "1.1rem" }}
          >
            shield
          </span>
          <span>{t("server.lanNotice")}</span>
        </div>
        <ServerListTable />
      </Stack>
      <ServerFormModal />
    </>
  );
}

export default ServerConsoleApp;
