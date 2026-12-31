import DownloadBox from "./DownloadBox";
import IncludeBox from "./IncludeBox";
import OutputBox from "./OutputBox";
import EmbedsBox from "./EmbedsBox";
import LoggingBox from "./LoggingBox";
import OtherBox from "./OtherBox";
import AlertsBox from "./AlertsBox";
import { Tab, Tabs } from "react-bootstrap";
import NetworkBox from "./NetworkBox";
import { useLanguage } from "../../../common/ui/contexts/LanguageProvider";

function EditorPanel() {
  const { t } = useLanguage();

  return (
    <>
      <AlertsBox />
      <DownloadBox />
      <Tabs className="w-100 mt-3" defaultActiveKey="editor-include">
        <Tab
          eventKey="editor-include"
          title={t("tab.include")}
          className="border border-secondary border-top-0"
          tabClassName="px-2"
        >
          <IncludeBox />
        </Tab>
        <Tab
          eventKey="editor-profile"
          title={t("tab.output")}
          className="border border-secondary border-top-0"
          tabClassName="px-2"
        >
          <OutputBox />
        </Tab>
        <Tab
          eventKey="editor-embeds"
          title={t("tab.embeds")}
          className="border border-secondary border-top-0"
          tabClassName="px-2"
        >
          <EmbedsBox />
        </Tab>
        <Tab
          eventKey="editor-network"
          title={t("tab.network")}
          className="border border-secondary border-top-0"
          tabClassName="px-2"
        >
          <NetworkBox />
        </Tab>
        <Tab
          eventKey="editor-logging"
          title={t("tab.logging")}
          className="border border-secondary border-top-0"
          tabClassName="px-2"
        >
          <LoggingBox />
        </Tab>
        <Tab
          eventKey="editor-other"
          title={t("tab.other")}
          className="border border-secondary border-top-0 py-1"
          tabClassName="px-2"
        >
          <OtherBox />
        </Tab>
      </Tabs>
    </>
  );
}

export default EditorPanel;
