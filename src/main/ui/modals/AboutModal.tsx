import { useCallback, useEffect, useState } from "react";
import { Button, Modal } from "react-bootstrap";
import type { AboutInfo } from "../../types/MainEvents";
import { useLanguage } from "../../../common/ui/contexts/LanguageProvider";

function AboutModal() {
  const { t } = useLanguage();
  const [info, setInfo] = useState<AboutInfo | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const removeListenerCallbacks = [
      window.mainAPI.on("aboutInfo", (info) => {
        setInfo(info);
        setShow(true);
      })
    ];

    return () => {
      removeListenerCallbacks.forEach((cb) => cb());
    };
  }, []);

  const hide = useCallback(() => {
    setShow(false);
  }, []);

  const end = useCallback(() => {
    window.mainAPI.emitMainEvent("aboutModalClose");
  }, []);

  if (!info) {
    return null;
  }

  const { appName, appVersion, appURL, upstreamURL } = info;

  return (
    <>
      <Modal show={show} onHide={hide} onExited={end} centered>
        <Modal.Header className="bg-dark border-0" closeButton></Modal.Header>
        <Modal.Body className="d-flex p-5 pt-0 bg-dark align-items-center flex-column text-center">
          <div className="fs-4">{appName}</div>
          <div>{t("about.subtitle", { version: appVersion })}</div>
          <div className="small text-secondary mt-2">
            {t("about.unofficial")}
          </div>
          <div className="mt-3 small">
            <div className="text-secondary">{t("about.macosRepo")}</div>
            <a
              href="#"
              onClick={async (e) => {
                e.preventDefault();
                await window.mainAPI.invoke("openExternalBrowser", appURL);
              }}
            >
              {appURL}
            </a>
          </div>
          <div className="mt-2 small">
            <div className="text-secondary">{t("about.upstreamRepo")}</div>
            <a
              href="#"
              onClick={async (e) => {
                e.preventDefault();
                await window.mainAPI.invoke("openExternalBrowser", upstreamURL);
              }}
            >
              {upstreamURL}
            </a>
          </div>
          <div className="mt-3">
            <Button
              size="sm"
              variant="outline-secondary"
              onClick={async () => {
                await window.mainAPI.invoke("openThirdPartyLicenses");
              }}
            >
              {t("about.thirdPartyLicenses")}
            </Button>
          </div>
        </Modal.Body>
      </Modal>
    </>
  );
}

export default AboutModal;
