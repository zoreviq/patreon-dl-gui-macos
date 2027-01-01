import { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Button,
  Form,
  ListGroup,
  Modal,
  ProgressBar,
  Spinner
} from "react-bootstrap";
import type { ToolDownloadProgress, ToolName, ToolStatus } from "../../util/ToolManager";
import { showToast } from "../helpers/Toast";
import { useLanguage } from "../../../common/ui/contexts/LanguageProvider";

function ExternalToolsModal() {
  const { t } = useLanguage();
  const [statuses, setStatuses] = useState<ToolStatus[] | null>(null);
  const [warnOnMissingTools, setWarnOnMissingTools] = useState(true);
  const [show, setShow] = useState(false);
  const [busyTool, setBusyTool] = useState<ToolName | null>(null);
  const [installingAll, setInstallingAll] = useState(false);
  const [batchInfo, setBatchInfo] = useState<{
    current: number;
    total: number;
    name: ToolName;
  } | null>(null);
  const [progress, setProgress] = useState<ToolDownloadProgress | null>(null);

  const isBusyAny = !!busyTool || installingAll;

  useEffect(() => {
    const removeListenerCallbacks = [
      window.mainAPI.on("externalToolsModalOpen", (initialStatuses) => {
        setStatuses(initialStatuses);
        setProgress(null);
        setBusyTool(null);
        setInstallingAll(false);
        setBatchInfo(null);
        setShow(true);
        void window.mainAPI
          .invoke("getWarnOnMissingTools")
          .then((warn) => setWarnOnMissingTools(warn))
          .catch(() => {
            // Ignore initial fetch errors
          });
      }),
      window.mainAPI.on("externalToolDownloadProgress", (info) => {
        setProgress(info);
      }),
      window.mainAPI.on("warnOnMissingToolsChanged", (warn) => {
        setWarnOnMissingTools(warn);
      })
    ];

    return () => {
      removeListenerCallbacks.forEach((cb) => cb());
    };
  }, []);

  const hide = useCallback(() => {
    if (isBusyAny) {
      return;
    }
    setShow(false);
  }, [isBusyAny]);

  const end = useCallback(() => {
    window.mainAPI.emitMainEvent("externalToolsModalClose");
  }, []);

  const refresh = useCallback(async () => {
    const latest = await window.mainAPI.invoke("getExternalToolStatuses");
    setStatuses(latest);
  }, []);

  const handleDownload = useCallback(
    async (name: ToolName) => {
      setBusyTool(name);
      setProgress({
        name,
        stage: "downloading",
        percent: 0,
        message: t("tools.startingDownload", { name })
      });
      try {
        const updated = await window.mainAPI.invoke("downloadExternalTool", name);
        setStatuses((prev) =>
          prev ? prev.map((item) => (item.name === name ? updated : item)) : [updated]
        );
        showToast("success", t("tools.installedToast", { name }));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        showToast("error", t("tools.installFailed", { name, message }));
      } finally {
        setBusyTool(null);
      }
    },
    [t]
  );

  const handleRemove = useCallback(async (name: ToolName) => {
    setBusyTool(name);
    try {
      const updated = await window.mainAPI.invoke("removeExternalTool", name);
      setStatuses((prev) =>
        prev ? prev.map((item) => (item.name === name ? updated : item)) : [updated]
      );
      showToast("success", t("tools.removedToast", { name }));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      showToast("error", t("tools.removeFailed", { name, message }));
    } finally {
      setBusyTool(null);
    }
  }, [t]);

  const handleInstallAll = useCallback(async () => {
    if (!statuses) {
      return;
    }
    const missing = statuses.filter((tool) => !tool.installed);
    if (missing.length === 0) {
      return;
    }
    setInstallingAll(true);
    let succeeded = 0;
    let failed = 0;
    try {
      for (let i = 0; i < missing.length; i++) {
        const name = missing[i].name;
        setBusyTool(name);
        setBatchInfo({ current: i + 1, total: missing.length, name });
        setProgress({
          name,
          stage: "downloading",
          percent: 0,
          message: t("tools.startingDownload", { name })
        });
        try {
          const updated = await window.mainAPI.invoke(
            "downloadExternalTool",
            name
          );
          setStatuses((prev) =>
            prev ?
              prev.map((item) => (item.name === name ? updated : item))
            : [updated]
          );
          succeeded++;
        } catch (error) {
          failed++;
          const message =
            error instanceof Error ? error.message : String(error);
          showToast("error", t("tools.installFailed", { name, message }));
        }
      }
      if (failed === 0) {
        showToast("success", t("tools.installAllSuccess"));
      } else {
        showToast(
          "warning",
          t("tools.installAllPartial", { succeeded, failed })
        );
      }
    } finally {
      setBusyTool(null);
      setBatchInfo(null);
      setInstallingAll(false);
    }
  }, [statuses, t]);

  const handleToggleWarnOnMissingTools = useCallback(async (checked: boolean) => {
    const saved = await window.mainAPI.invoke("setWarnOnMissingTools", checked);
    setWarnOnMissingTools(saved);
  }, []);

  if (!statuses) {
    return null;
  }

  const missingTools = statuses.filter((tool) => !tool.installed);

  const toolDescriptions: Record<ToolName, { title: string; description: string }> = {
    ffmpeg: {
      title: "FFmpeg",
      description: t("tools.ffmpegDesc")
    },
    "yt-dlp": {
      title: "yt-dlp",
      description: t("tools.ytdlpDesc")
    },
    deno: {
      title: t("tools.denoTitle"),
      description: t("tools.denoDesc")
    }
  };

  return (
    <Modal
      show={show}
      onHide={hide}
      onExited={end}
      backdrop="static"
      size="lg"
      centered
    >
      <Modal.Header closeButton={!isBusyAny}>
        <Modal.Title>{t("tools.title")}</Modal.Title>
      </Modal.Header>
      <Modal.Body className="bg-dark">
        <div className="text-secondary small mb-3">
          {t("tools.intro")}
        </div>
        <ListGroup>
          {statuses.map((tool) => {
            const meta = toolDescriptions[tool.name];
            const isBusy = busyTool === tool.name;
            const toolProgress = progress?.name === tool.name ? progress : null;
            return (
              <ListGroup.Item
                key={tool.name}
                className="d-flex flex-column gap-2 py-3"
              >
                <div className="d-flex justify-content-between align-items-start gap-3">
                  <div>
                    <div className="d-flex align-items-center gap-2">
                      <strong>{meta.title}</strong>
                      {tool.installed ? (
                        <Badge bg="success">
                          {tool.source === "managed"
                            ? t("tools.installedApp")
                            : t("tools.installedSystem")}
                        </Badge>
                      ) : (
                        <Badge bg="secondary">{t("tools.notInstalled")}</Badge>
                      )}
                    </div>
                    <div className="small text-secondary mt-1">{meta.description}</div>
                    {tool.path ? (
                      <div className="small text-info mt-1 text-break">
                        {tool.path}
                        {tool.version ? ` — ${tool.version}` : ""}
                      </div>
                    ) : null}
                  </div>
                  <div className="d-flex gap-2 flex-shrink-0">
                    {!tool.installed || tool.source === "managed" ? (
                      <Button
                        size="sm"
                        disabled={isBusyAny}
                        onClick={() => handleDownload(tool.name)}
                      >
                        {isBusy ? (
                          <>
                            <Spinner size="sm" className="me-1" />
                            {t("tools.working")}
                          </>
                        ) : tool.installed ? (
                          t("tools.update")
                        ) : (
                          t("tools.install")
                        )}
                      </Button>
                    ) : null}
                    {tool.source === "managed" ? (
                      <Button
                        size="sm"
                        variant="outline-danger"
                        disabled={isBusyAny}
                        onClick={() => handleRemove(tool.name)}
                      >
                        {t("tools.remove")}
                      </Button>
                    ) : null}
                  </div>
                </div>
                {isBusy && toolProgress ? (
                  <div>
                    <div className="small mb-1">{toolProgress.message}</div>
                    <ProgressBar
                      animated
                      now={toolProgress.percent ?? 100}
                      label={
                        toolProgress.percent !== null ? `${toolProgress.percent}%` : undefined
                      }
                    />
                  </div>
                ) : null}
              </ListGroup.Item>
            );
          })}
        </ListGroup>
        <div className="mt-3 pt-3 border-top border-secondary">
          <Form.Check
            type="switch"
            id="external-tools-warn-switch"
            label={t("tools.warnOnMissingTools")}
            checked={warnOnMissingTools}
            onChange={(e) => handleToggleWarnOnMissingTools(e.target.checked)}
          />
        </div>
      </Modal.Body>
      <Modal.Footer className="justify-content-between">
        <div>
          {missingTools.length > 0 || installingAll ? (
            <Button
              variant="primary"
              disabled={isBusyAny}
              onClick={handleInstallAll}
            >
              {installingAll && batchInfo ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  {t("tools.installingAllProgress", {
                    current: batchInfo.current,
                    total: batchInfo.total,
                    name: batchInfo.name
                  })}
                </>
              ) : (
                t("tools.installAllMissing", { count: missingTools.length })
              )}
            </Button>
          ) : null}
        </div>
        <div className="d-flex gap-2">
          <Button
            variant="outline-secondary"
            disabled={isBusyAny}
            onClick={refresh}
          >
            {t("tools.recheck")}
          </Button>
          <Button variant="secondary" disabled={isBusyAny} onClick={hide}>
            {t("common.close")}
          </Button>
        </div>
      </Modal.Footer>
    </Modal>
  );
}

export default ExternalToolsModal;
