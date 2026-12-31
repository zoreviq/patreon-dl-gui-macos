import { useEditor } from "../contexts/EditorContextProvider";
import type { Editor } from "../../types/App";
import { Button, Container, Nav, Navbar, NavDropdown } from "react-bootstrap";
import { useCommands } from "../contexts/CommandsProvider";
import { useEffect, useMemo, useState } from "react";
import type { RecentDocument } from "../../util/RecentDocuments";
import ToolbarButton from "../../../common/ui/components/ToolbarButton";
import { useLanguage } from "../../../common/ui/contexts/LanguageProvider";
import { formatEditorName } from "../../../common/i18n";

const getEditorName = (language: Parameters<typeof formatEditorName>[0], editor: Editor) => {
  return `${formatEditorName(language, editor.name, editor.filePath)}${editor.modified ? "*" : ""}`;
};

function EditorToolbar() {
  const { editors, activeEditor, setActiveEditor } = useEditor();
  const { language, setLanguage, t } = useLanguage();
  const [recentDocuments, setRecentDocuments] = useState<
    readonly RecentDocument[]
  >([]);
  const {
    createEditor,
    openFile,
    save,
    saveAs,
    preview,
    startDownload,
    closeActiveEditor
  } = useCommands();

  useEffect(() => {
    const removeListenerCallbacks = [
      window.mainAPI.on("recentDocumentsInfo", (info) => {
        setRecentDocuments(info.entries);
      })
    ];

    return () => {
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

  return (
    <Navbar bg="primary" sticky="top" style={{ height: "3rem" }}>
      <Container className="justify-content-start gap-1">
        {activeEditor ?
          <NavDropdown
            title={getEditorName(language, activeEditor)}
            className="me-2"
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
        <ToolbarButton icon="new_window" onClick={createEditor} tooltip={t("toolbar.new")} />
        <ToolbarButton
          icon="folder_open"
          onClick={() => openFile()}
          tooltip={t("toolbar.openFile")}
          split={recentDocumentSplitItems}
        />
        <ToolbarButton
          icon="save"
          disabled={!activeEditor}
          onClick={save}
          tooltip={t("toolbar.save")}
          split={[
            { label: t("toolbar.save"), onClick: save },
            { label: t("toolbar.saveAs"), onClick: saveAs },
            { label: t("toolbar.preview"), onClick: preview }
          ]}
        />
        <ToolbarButton
          icon="play_arrow"
          disabled={!activeEditor}
          onClick={startDownload}
          tooltip={t("toolbar.startDownload")}
        />
      </Container>
      <Container className="justify-content-end gap-1">
        <Nav.Item>
          <Button
            size="sm"
            variant="outline-light"
            title={t("common.toggleLanguageTooltip")}
            onClick={() => setLanguage(language === "zh-CN" ? "en" : "zh-CN")}
          >
            {t("common.toggleLanguage")}
          </Button>
        </Nav.Item>
        {activeEditor ?
          <Nav.Item>
            <Button
              size="sm"
              className="ms-1"
              title={t("common.close")}
              aria-label={t("common.close")}
              onClick={closeActiveEditor}
            >
              <span
                className="material-icons"
                style={{ lineHeight: "inherit" }}
              >
                close
              </span>
            </Button>
          </Nav.Item>
        : null}
      </Container>
    </Navbar>
  );
}

export default EditorToolbar;
