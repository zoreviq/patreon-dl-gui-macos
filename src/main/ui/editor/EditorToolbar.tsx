import { useEditor } from "../contexts/EditorContextProvider";
import type { Editor } from "../../types/App";
import { Button, Nav, Navbar, NavDropdown } from "react-bootstrap";
import { Tooltip } from "react-tooltip";
import "react-tooltip/dist/react-tooltip.css";
import { useCommands } from "../contexts/CommandsProvider";
import { useEffect, useMemo, useState } from "react";
import type { RecentDocument } from "../../util/RecentDocuments";
import type { ToolName, ToolStatus } from "../../util/ToolManager";
import ToolbarButton from "../../../common/ui/components/ToolbarButton";
import { useLanguage } from "../../../common/ui/contexts/LanguageProvider";
import { formatEditorName } from "../../../common/i18n";

const getEditorName = (
  language: Parameters<typeof formatEditorName>[0],
  editor: Editor
) => {
  return `${formatEditorName(language, editor.name, editor.filePath)}${editor.modified ? "*" : ""}`;
};

const TOOL_DISPLAY_NAMES: Record<ToolName, string> = {
  ffmpeg: "FFmpeg",
  "yt-dlp": "yt-dlp",
  deno: "Deno"
};

const isMac = /mac/i.test(navigator.platform || navigator.userAgent);

function EditorToolbar() {
  const { editors, activeEditor, setActiveEditor } = useEditor();
  const { language, setLanguage, t } = useLanguage();
  const [recentDocuments, setRecentDocuments] = useState<
    readonly RecentDocument[]
  >([]);
  const [toolStatuses, setToolStatuses] = useState<ToolStatus[]>([]);
  const [warnOnMissingTools, setWarnOnMissingTools] = useState(true);
  const {
    createEditor,
    openFile,
    save,
    saveAs,
    preview,
    startDownload,
    manageExternalTools,
    openServerConsole,
    closeActiveEditor
  } = useCommands();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [statuses, warn] = await Promise.all([
          window.mainAPI.invoke("getExternalToolStatuses"),
          window.mainAPI.invoke("getWarnOnMissingTools")
        ]);
        if (active) {
          setToolStatuses(statuses);
          setWarnOnMissingTools(warn);
        }
      } catch {
        // Ignore initial fetch errors
      }
    })();

    const removeListenerCallbacks = [
      window.mainAPI.on("recentDocumentsInfo", (info) => {
        setRecentDocuments(info.entries);
      }),
      window.mainAPI.on("externalToolStatusesChanged", (statuses) => {
        setToolStatuses(statuses);
      }),
      window.mainAPI.on("warnOnMissingToolsChanged", (warn) => {
        setWarnOnMissingTools(warn);
      })
    ];

    return () => {
      active = false;
      removeListenerCallbacks.forEach((cb) => cb());
    };
  }, []);

  const recentDocumentSplitItems = useMemo(
    () =>
      recentDocuments.map((doc) => ({
        label: doc.name,
        onClick: () => openFile(doc.filePath)
      })),
    [recentDocuments, openFile]
  );

  const missingTools = useMemo(
    () => toolStatuses.filter((tool) => !tool.installed),
    [toolStatuses]
  );
  const missingToolLabels = useMemo(
    () => missingTools.map((tool) => TOOL_DISPLAY_NAMES[tool.name]).join(", "),
    [missingTools]
  );
  const showMissingToolsIndicator =
    warnOnMissingTools && missingTools.length > 0;
  const externalToolsTooltip =
    showMissingToolsIndicator ?
      t("toolbar.externalToolsMissing", { tools: missingToolLabels })
    : t("toolbar.externalTools");

  return (
    <Navbar bg="primary" sticky="top" style={{ height: "3rem" }}>
      <div className="d-flex align-items-center justify-content-between w-100 px-2 gap-1 flex-nowrap">
        <div className="d-flex align-items-center gap-1 min-w-0 flex-nowrap">
          {activeEditor ?
            <NavDropdown
              title={
                <span
                  className="d-inline-block text-truncate align-bottom"
                  style={{ maxWidth: "105px" }}
                >
                  {getEditorName(language, activeEditor)}
                </span>
              }
              className="me-1"
              menuVariant="dark"
            >
              {editors.map((editor) => (
                <NavDropdown.Item
                  key={`editor-${editor.id}`}
                  href="#"
                  onClick={() => setActiveEditor(editor)}
                  className={`${editor.id === activeEditor.id ? "fw-bold text-info" : ""}`}
                >
                  {getEditorName(language, editor)}
                </NavDropdown.Item>
              ))}
            </NavDropdown>
          : null}
          <ToolbarButton
            icon="new_window"
            onClick={createEditor}
            tooltip={t("toolbar.new")}
            shortcut={isMac ? "⌘N" : "Ctrl+N"}
            tooltipPlace="bottom-start"
          />
          <ToolbarButton
            icon="folder_open"
            onClick={() => openFile()}
            tooltip={t("toolbar.openFile")}
            shortcut={isMac ? "⌘O" : "Ctrl+O"}
            split={recentDocumentSplitItems}
          />
          <ToolbarButton
            icon="save"
            disabled={!activeEditor}
            onClick={save}
            tooltip={t("toolbar.save")}
            shortcut={isMac ? "⌘S" : "Ctrl+S"}
            split={[
              { label: t("toolbar.save"), onClick: save },
              { label: t("toolbar.saveAs"), onClick: saveAs },
              { label: t("toolbar.preview"), onClick: preview }
            ]}
          />
          <ToolbarButton
            icon="play_arrow"
            variant="success"
            disabled={!activeEditor}
            onClick={startDownload}
            tooltip={t("toolbar.startDownload")}
            shortcut={isMac ? "⌘↵" : "F5"}
          />
          <div
            className="vr mx-1 text-light opacity-25 align-self-center flex-shrink-0"
            style={{ height: "1.4rem" }}
            aria-hidden="true"
          />
          <ToolbarButton
            icon="build"
            onClick={manageExternalTools}
            tooltip={externalToolsTooltip}
            badgeDot={showMissingToolsIndicator}
          />
          <ToolbarButton
            icon="dns"
            onClick={openServerConsole}
            tooltip={t("toolbar.serverConsole")}
          />
        </div>
        <div className="d-flex align-items-center gap-1 flex-shrink-0 flex-nowrap">
          <Nav.Item>
            <Button
              id="toolbar-tip-lang"
              size="sm"
              variant="outline-light"
              aria-label={t("common.toggleLanguageTooltip")}
              onClick={() => setLanguage(language === "zh-CN" ? "en" : "zh-CN")}
            >
              {t("common.toggleLanguage")}
            </Button>
            <Tooltip
              id="tt-toolbar-tip-lang"
              anchorSelect="#toolbar-tip-lang"
              place="bottom-end"
              delayShow={150}
              delayHide={0}
              className="app-toolbar-tooltip"
              style={{ zIndex: 9999 }}
            >
              <span>{t("common.toggleLanguageTooltip")}</span>
            </Tooltip>
          </Nav.Item>
          {activeEditor ?
            <Nav.Item>
              <Button
                id="toolbar-tip-close-tab"
                size="sm"
                className="d-flex align-items-center"
                aria-label={t("toolbar.closeTab")}
                onClick={closeActiveEditor}
              >
                <span
                  className="material-icons"
                  style={{ lineHeight: "inherit" }}
                >
                  close
                </span>
              </Button>
              <Tooltip
                id="tt-toolbar-tip-close-tab"
                anchorSelect="#toolbar-tip-close-tab"
                place="bottom-end"
                delayShow={150}
                delayHide={0}
                className="app-toolbar-tooltip"
                style={{ zIndex: 9999 }}
              >
                <span>{t("toolbar.closeTab")}</span>
                <kbd className="app-tooltip-kbd">{isMac ? "⌘W" : "Ctrl+W"}</kbd>
              </Tooltip>
            </Nav.Item>
          : null}
        </div>
      </div>
    </Navbar>
  );
}

export default EditorToolbar;
