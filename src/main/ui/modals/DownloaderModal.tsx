import type {
  DownloaderEndInfo,
  DownloaderInitInfo
} from "../../types/MainEvents";
import type { DownloaderLogMessage } from "../../DownloaderConsoleLogger";
import { useCallback, useEffect, useRef, useState, useMemo } from "react";
import type { JSX } from "react";
import { Button, Modal } from "react-bootstrap";
import ReactDOMServer from "react-dom/server";
import { encode } from "html-entities";
import { useLanguage } from "../../../common/ui/contexts/LanguageProvider";

const MAX_MESSAGES = 1000;
const isMac = /mac/i.test(navigator.platform || navigator.userAgent);

type DownloaderState =
  | {
      status: "init";
      info: DownloaderInitInfo;
    }
  | {
      status: "running";
    }
  | {
      status: "end";
      info: DownloaderEndInfo;
    };

type ContentType = "string" | "element" | "object" | "log";
type ContentValue<T extends ContentType> =
  T extends "string" ? string
  : T extends "element" ? JSX.Element
  : T extends "object" ? object
  : T extends "log" ? DownloaderLogMessage
  : never;

interface ContentsScrollParams {
  autoScroll: boolean;
  ignoreNextScroll: boolean;
}

function DownloaderModal() {
  const { t } = useLanguage();
  const tRef = useRef(t);
  tRef.current = t;
  const [state, setState] = useState<DownloaderState | null>(null);
  const [show, setShow] = useState(false);
  const [outDir, setOutDir] = useState<string | null>(null);
  const contentsBufferRef = useRef("");
  const contentsFlushTimerRef = useRef<NodeJS.Timeout>(null);
  const contentsElRef = useRef<HTMLDivElement>(null);
  const contentsScrollParamsRef = useRef<ContentsScrollParams>({
    autoScroll: true,
    ignoreNextScroll: false
  });
  const messagesDisplayedCountRef = useRef(0);

  const flushContentsBuffer = useCallback(() => {
    const contentsEl = contentsElRef.current;
    if (contentsEl) {
      contentsEl.innerHTML += contentsBufferRef.current;
      contentsBufferRef.current = "";
      if (messagesDisplayedCountRef.current > MAX_MESSAGES) {
        for (
          let i = 0;
          i < messagesDisplayedCountRef.current - MAX_MESSAGES;
          i++
        ) {
          contentsEl.firstChild?.remove();
        }
        messagesDisplayedCountRef.current = MAX_MESSAGES;
      }
      if (contentsScrollParamsRef.current.autoScroll) {
        contentsEl.scrollTop = contentsEl.scrollHeight;
      }
    }
  }, []);

  const clearContentsFlushTimer = useCallback(() => {
    if (contentsFlushTimerRef.current) {
      clearTimeout(contentsFlushTimerRef.current);
      contentsFlushTimerRef.current = null;
    }
  }, []);

  const startContentsFlushTimer = useCallback(() => {
    if (contentsFlushTimerRef.current) {
      return;
    }
    contentsFlushTimerRef.current = setTimeout(() => {
      flushContentsBuffer();
      contentsFlushTimerRef.current = null;
    }, 200);

    return () => {
      clearContentsFlushTimer();
    };
  }, [flushContentsBuffer, clearContentsFlushTimer]);

  const updateContents = useCallback(
    <T extends ContentType>(
      type: T,
      value: ContentValue<T>,
      append = false
    ) => {
      let content = "";
      switch (type) {
        case "string":
          content = encode(value as string);
          break;
        case "object":
          content = encode(JSON.stringify(value, null, 2));
          break;
        case "element":
          content = ReactDOMServer.renderToString(value as JSX.Element);
          break;
        case "log":
          content = (value as DownloaderLogMessage).text;
          break;
      }
      if (!append) {
        contentsBufferRef.current = "";
        if (contentsElRef.current) {
          contentsElRef.current.innerHTML = "";
        }
        messagesDisplayedCountRef.current = 0;
      }
      if (content) {
        contentsBufferRef.current += `<div>${content}</div>`;
        messagesDisplayedCountRef.current++;
      }
      startContentsFlushTimer();
    },
    [clearContentsFlushTimer, startContentsFlushTimer]
  );

  const clearMessages = useCallback(() => {
    updateContents("string", "");
  }, [updateContents]);

  const wrapText = useCallback(() => {
    const contentsEl = contentsElRef.current;
    if (contentsEl) {
      if (contentsEl.style.whiteSpace === "pre") {
        contentsEl.style.whiteSpace = "pre-wrap";
      } else {
        contentsEl.style.whiteSpace = "pre";
      }
    }
  }, []);

  const close = useCallback(() => {
    setShow(false);
  }, []);

  const end = useCallback(() => {
    window.mainAPI.emitMainEvent("downloaderModalClose");
  }, []);

  const confirmStartDownload = useCallback(
    (confirmed: boolean) => {
      window.mainAPI.emitMainEvent("confirmStartDownload", {
        confirmed
      });
      if (!confirmed) {
        close();
      }
    },
    [close]
  );

  useEffect(() => {
    const removeListenerCallbacks = [
      window.mainAPI.on("downloaderInit", (info) => {
        contentsScrollParamsRef.current.autoScroll = false;
        if (info.hasError) {
          setOutDir(null);
          updateContents("string", info.error);
        } else {
          setOutDir(info.outDir);
          const { fileLoggerConfig, downloaderConfig } = info;
          let s = "";
          if (fileLoggerConfig.enabled) {
            s += `${tRef.current("downloader.logFile", { path: fileLoggerConfig.logFilePath })}\n\n`;
          }
          const configHeader = tRef.current("downloader.configHeader");
          s += `${configHeader}\n`;
          s += `${"-".repeat(configHeader.length)}\n`;
          s += JSON.stringify(downloaderConfig, null, 2);
          updateContents("string", s);
        }
        setState({
          status: "init",
          info
        });
        setShow(true);
        if (!info.hasError && !info.prompt) {
          confirmStartDownload(true);
        }
      }),
      window.mainAPI.on("downloaderStart", () => {
        contentsScrollParamsRef.current.autoScroll = true;
        setState({
          status: "running"
        });
        setShow(true);
      }),
      window.mainAPI.on("downloaderEnd", (info) => {
        clearContentsFlushTimer();
        flushContentsBuffer();
        if (info.hasError) {
          updateContents(
            "string",
            tRef.current("downloader.exitedError", { error: info.error }),
            true
          );
        } else if (info.aborted) {
          updateContents("string", tRef.current("downloader.exitedAborted"), true);
        } else {
          updateContents("string", tRef.current("downloader.exited"), true);
        }
        setState({
          status: "end",
          info
        });
        setShow(true);
      }),
      window.mainAPI.on("downloaderLogMessage", (message) => {
        updateContents("log", message, true);
      })
    ];

    return () => {
      removeListenerCallbacks.forEach((cb) => cb());
    };
  }, [
    updateContents,
    clearContentsFlushTimer,
    flushContentsBuffer,
    confirmStartDownload
  ]);

  const abortDownload = useCallback(async () => {
    await window.mainAPI.invoke("abortDownload");
  }, []);

  const title = useMemo(() => {
    if (!state) {
      return "";
    }
    switch (state.status) {
      case "init":
        return state.info.hasError ?
            t("downloader.initError")
          : t("downloader.ready");
      case "running":
        return t("downloader.inProgress");
      case "end":
        return (
          state.info.hasError ? t("downloader.endedError")
          : state.info.aborted ? t("downloader.aborted")
          : t("downloader.finished")
        );
    }
  }, [state, t]);

  const message =
    state?.status === "init" && !state.info.hasError ?
      state.info.prompt ?
        t("downloader.proceedPrompt")
      : t("downloader.startingShortly")
    : null;

  const headerButtons = useMemo(() => {
    if (!state) {
      return;
    }
    return (
      <>
        <Button
          size="sm"
          variant="dark"
          className="rounded me-2"
          title={t("downloader.wrapText")}
          onClick={wrapText}
          aria-label={t("downloader.wrapText")}
        >
          <span
            className="material-symbols-outlined"
            style={{ lineHeight: "inherit" }}
          >
            wrap_text
          </span>
        </Button>
        <Button
          size="sm"
          variant="dark"
          className="rounded me-2"
          title={t("downloader.clearMessages")}
          onClick={clearMessages}
          aria-label={t("downloader.clearMessages")}
        >
          <span
            className="material-symbols-outlined"
            style={{ lineHeight: "inherit" }}
          >
            delete
          </span>
        </Button>
      </>
    );
  }, [state, t]);

  const footerButtons = useMemo(() => {
    if (!state) {
      return null;
    }
    switch (state.status) {
      case "init":
        return (
          state.info.hasError ?
            <Button variant="secondary" onClick={close} aria-label={t("common.close")}>
              {t("common.close")}
            </Button>
          : state.info.prompt ?
            <>
              <Button
                variant="secondary"
                onClick={() => confirmStartDownload(false)}
                aria-label={t("common.cancel")}
              >
                {t("common.cancel")}
              </Button>
              <Button
                onClick={() => confirmStartDownload(true)}
                aria-label={t("common.proceed")}
              >
                {t("common.proceed")}
              </Button>
            </>
          : null
        );
      case "running":
        return (
          <Button
            variant="danger"
            onClick={abortDownload}
            aria-label={t("common.abort")}
          >
            {t("common.abort")}
          </Button>
        );
      case "end":
        return (
          <>
            {outDir ?
              <Button
                variant="outline-info"
                onClick={() => window.mainAPI.invoke("openDirectory", outDir)}
              >
                {isMac ?
                  t("downloader.openOutputDirMac")
                : t("downloader.openOutputDir")}
              </Button>
            : null}
            <Button
              variant="secondary"
              onClick={close}
              aria-label={t("common.close")}
            >
              {t("common.close")}
            </Button>
          </>
        );
    }
  }, [state, t, outDir]);

  const onContentsScroll = useCallback(() => {
    const bodyEl = contentsElRef.current;
    const scrollParams = contentsScrollParamsRef.current;
    if (bodyEl) {
      if (!scrollParams.ignoreNextScroll) {
        scrollParams.autoScroll =
          bodyEl.scrollTop >= bodyEl.scrollHeight - bodyEl.clientHeight - 100;
      } else {
        scrollParams.ignoreNextScroll = false;
      }
    }
  }, []);

  if (!state) {
    return null;
  }

  return (
    <>
      <Modal
        contentClassName="h-100"
        show={show}
        onHide={close}
        onExited={end}
        backdrop="static"
        keyboard={false}
        scrollable={true}
        size="xl"
        fullscreen="lg-down"
        centered
      >
        <Modal.Header className="bg-dark">
          <Modal.Title>
            <div className="d-flex flex-column">
              <span>{title}</span>
              {message ?
                <span className="mt-2 fs-5">{message}</span>
              : null}
            </div>
          </Modal.Title>
          <div className="d-flex flex-grow-1 justify-content-end">
            {headerButtons}
          </div>
        </Modal.Header>
        <Modal.Body
          className="p-2 flex-grow-1 overflow-auto bg-black text-light font-monospace"
          style={{ whiteSpace: "pre" }}
          ref={(node) => {
            contentsElRef.current = node;
            if (node) {
              flushContentsBuffer();
            }
          }}
          onScroll={onContentsScroll}
        ></Modal.Body>
        <Modal.Footer className="bg-dark justify-content-center">
          {footerButtons}
        </Modal.Footer>
      </Modal>
    </>
  );
}

export default DownloaderModal;
