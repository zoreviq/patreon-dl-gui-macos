import type { UIConfig } from "../../types/UIConfig";
import CheckboxRow from "./components/CheckboxRow";
import TextInputRow from "./components/TextInputRow";
import BrowserObtainableInputRow from "./components/BrowserObtainableInputRow";
import { useConfig } from "../contexts/ConfigProvider";
import { Container, Card, Row, Col } from "react-bootstrap";
import { useMemo } from "react";
import _ from "lodash";
import type { StopOnCondition } from "patreon-dl";
import SelectRow from "./components/SelectRow";
import { useLanguage } from "../../../common/ui/contexts/LanguageProvider";

interface DownloadBoxState {
  target: UIConfig["downloader"]["target"];
  outDir: string;
  cookie: UIConfig["downloader"]["cookie"];
  useStatusCache: boolean;
  stopOn: StopOnCondition;
  postsPublishedType: UIConfig["include"]["posts.published"]["type"];
  productsPublishedType: UIConfig["include"]["products.published"]["type"];
}

let oldState: DownloadBoxState | null = null;

function getDownloadBoxState(config: UIConfig): DownloadBoxState {
  const state = {
    target: config.downloader.target,
    outDir: config.output["out.dir"],
    cookie: config.downloader.cookie,
    useStatusCache: config.downloader["use.status.cache"],
    stopOn: config.downloader["stop.on"],
    postsPublishedType: config.include["posts.published"].type,
    productsPublishedType: config.include["products.published"].type
  };
  if (oldState && _.isEqual(oldState, state)) {
    return oldState;
  }
  oldState = _.cloneDeep(state);
  return state;
}

function DownloadBox() {
  const { config } = useConfig();
  const { t } = useLanguage();
  const state = getDownloadBoxState(config);

  return useMemo(() => {
    let stopConditionHint = "";
    if (state.stopOn === "previouslyDownloaded" && !state.useStatusCache) {
      stopConditionHint = t("download.stopPrevNoCacheHint");
    } else if (state.stopOn === "publishDateOutOfRange") {
      if (
        state.postsPublishedType === "anytime" &&
        state.productsPublishedType === "anytime"
      ) {
        stopConditionHint = t("download.stopDateNoRangeHint");
      } else if (
        state.postsPublishedType === "before" ||
        state.productsPublishedType === "before"
      ) {
        stopConditionHint = t("download.stopDateBeforeHint");
      }
    }

    return (
      <Card className="bg-transparent border border-secondary">
        <Card.Header>{t("download.header")}</Card.Header>
        <Card.Body className="p-1">
          <Container fluid>
            <BrowserObtainableInputRow
              config={["downloader", "target"]}
              label={t("download.target")}
              disableManualInput
              helpTooltip={t("download.targetTooltip")}
              helpHasMoreInfo
            />
            <TextInputRow
              type="dir"
              config={["output", "out.dir"]}
              label={t("download.destination")}
              helpTooltip={t("download.destinationTooltip")}
            />
            <BrowserObtainableInputRow
              config={["downloader", "cookie"]}
              label={t("download.cookie")}
              helpTooltip={t("download.cookieTooltip")}
              helpHasMoreInfo
            />
            <CheckboxRow
              config={["downloader", "use.status.cache"]}
              label={t("download.useStatusCache")}
              helpTooltip={t("download.useStatusCacheTooltip")}
              helpHasMoreInfo
            />
            <SelectRow
              config={["downloader", "stop.on"]}
              label={t("download.stopCondition")}
              options={[
                { label: t("download.stopNever"), value: "never" },
                {
                  label: t("download.stopPrev"),
                  value: "previouslyDownloaded"
                },
                {
                  label: t("download.stopDate"),
                  value: "publishDateOutOfRange"
                }
              ]}
              helpTooltip={t("download.stopConditionTooltip")}
              helpHasMoreInfo
            />
            {stopConditionHint ?
              <Row className="pb-1">
                <Col xs={4} />
                <Col>
                  <div className="inline-hint inline-hint-warning">
                    <span className="material-icons" aria-hidden="true">
                      warning_amber
                    </span>
                    <span>{stopConditionHint}</span>
                  </div>
                </Col>
              </Row>
            : null}
          </Container>
        </Card.Body>
      </Card>
    );
  }, [state, t]);
}

export default DownloadBox;
