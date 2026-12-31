import type { UIConfig } from "../../types/UIConfig";
import type { UnionToObjectTuple } from "../../../common/types/Utility";
import { useConfig } from "../contexts/ConfigProvider";
import SelectRow from "./components/SelectRow";
import CheckboxRow from "./components/CheckboxRow";
import TextInputRow from "./components/TextInputRow";
import { Container, Tab, Tabs } from "react-bootstrap";
import { useCallback, useMemo } from "react";
import type { LogLevel } from "patreon-dl";
import _ from "lodash";
import { useLanguage } from "../../../common/ui/contexts/LanguageProvider";

interface LoggingBoxState {
  consoleLogger: UIConfig["logger.console"];
  fileLogger: UIConfig["logger.file.1"];
}

let oldState: LoggingBoxState | null = null;

function getLoggingBoxState(config: UIConfig): LoggingBoxState {
  const state: LoggingBoxState = {
    consoleLogger: config["logger.console"],
    fileLogger: config["logger.file.1"]
  };

  if (oldState && _.isEqual(oldState, state)) {
    return oldState;
  }
  oldState = _.cloneDeep(state);
  return state;
}

function LoggingBox() {
  const { config } = useConfig();
  const { t } = useLanguage();
  const state = getLoggingBoxState(config);

  const logLevelOptions: UnionToObjectTuple<LogLevel, { label: string }> =
    useMemo(
      () => [
        { value: "debug", label: t("logging.levelDebug") },
        { value: "info", label: t("logging.levelInfo") },
        { value: "warn", label: t("logging.levelWarn") },
        { value: "error", label: t("logging.levelError") }
      ],
      [t]
    );

  const getCommonElements = useCallback(
    (forType: "logger.console" | "logger.file.1") => {
      return (
        <>
          <CheckboxRow
            config={[forType, "include.date.time"]}
            label={t("logging.includeDateTime")}
            helpTooltip={t("logging.includeDateTimeTooltip")}
          />
          <CheckboxRow
            config={[forType, "include.level"]}
            label={t("logging.includeLevel")}
            helpTooltip={t("logging.includeLevelTooltip")}
          />
          <CheckboxRow
            config={[forType, "include.originator"]}
            label={t("logging.includeOriginator")}
            helpTooltip={t("logging.includeOriginatorTooltip")}
          />
          <CheckboxRow
            config={[forType, "include.error.stack"]}
            label={t("logging.includeErrorStack")}
            helpTooltip={t("logging.includeErrorStackTooltip")}
          />
          <TextInputRow
            config={[forType, "date.time.format"]}
            label={t("logging.datetimeFormat")}
            helpTooltip={t("logging.datetimeFormatTooltip")}
            helpHasMoreInfo
          />
          <CheckboxRow
            config={[forType, "color"]}
            label={t("logging.colorize")}
            helpTooltip={t("logging.colorizeTooltip")}
          />
        </>
      );
    },
    [t]
  );

  return useMemo(() => {
    return (
      <Tabs
        defaultActiveKey="logging-console-logger"
        variant="underline"
        className="mb-2 py-1 px-3"
      >
        <Tab
          className="pb-2"
          eventKey="logging-console-logger"
          title={t("logging.consoleLogger")}
        >
          <Container fluid>
            <CheckboxRow
              config={["logger.console", "enabled"]}
              label={t("logging.enabled")}
              helpTooltip={t("logging.enableConsoleTooltip")}
              ariaLabel={t("logging.enableConsoleTooltip")}
            />
            <SelectRow
              config={["logger.console", "log.level"]}
              label={t("logging.logLevel")}
              options={logLevelOptions}
              helpTooltip={t("logging.logLevelTooltip")}
              helpHasMoreInfo
            />
            {getCommonElements("logger.console")}
          </Container>
        </Tab>

        <Tab
          className="pb-2"
          eventKey="logging-file-logger"
          title={t("logging.fileLogger")}
        >
          <Container fluid>
            <CheckboxRow
              config={["logger.file.1", "enabled"]}
              label={t("logging.enabled")}
              helpTooltip={t("logging.enableFileTooltip")}
              ariaLabel={t("logging.enableFileTooltip")}
            />
            <SelectRow
              config={["logger.file.1", "log.level"]}
              label={t("logging.logLevel")}
              options={logLevelOptions}
              helpTooltip={t("logging.logLevelTooltip")}
              helpHasMoreInfo
            />
            <TextInputRow
              type="dir"
              config={["logger.file.1", "log.dir"]}
              label={t("logging.directory")}
              insertables={[
                { value: "{out.dir}", label: t("insertable.outDir") },
                { value: "{target.url.path}", label: t("insertable.targetUrlPath") },
                { value: "{datetime.yyyymmdd}", label: t("insertable.logDate") }
              ]}
              helpTooltip={t("logging.directoryTooltip")}
              helpHasMoreInfo
            />
            <TextInputRow
              config={["logger.file.1", "log.filename"]}
              label={t("logging.filename")}
              insertables={[
                { value: "{target.url.path}", label: t("insertable.targetUrlPath") },
                { value: "{log.level}", label: t("insertable.logLevel") },
                { value: "{datetime.yyyymmdd}", label: t("insertable.logDate") }
              ]}
              helpTooltip={t("logging.filenameTooltip")}
              helpHasMoreInfo
            />
            <SelectRow
              config={["logger.file.1", "file.exists.action"]}
              label={t("logging.ifFileExists")}
              options={[
                { value: "append", label: t("common.append") },
                { value: "overwrite", label: t("common.overwrite") }
              ]}
              helpTooltip={t("logging.ifFileExistsTooltip")}
            />
            {getCommonElements("logger.file.1")}
          </Container>
        </Tab>
      </Tabs>
    );
  }, [state, t, getCommonElements, logLevelOptions]);
}

export default LoggingBox;
