import type { UIConfig } from "../../types/UIConfig";
import type { UnionToObjectTuple } from "../../../common/types/Utility";
import { useConfig } from "../contexts/ConfigProvider";
import SelectRow from "./components/SelectRow";
import TextInputRow from "./components/TextInputRow";
import { Container, Tab, Tabs } from "react-bootstrap";
import { useMemo } from "react";
import type { FileExistsAction } from "patreon-dl";
import _ from "lodash";
import { useLanguage } from "../../../common/ui/contexts/LanguageProvider";

interface OutputBoxState {
  campaignDirNameFormat: string;
  contentDirNameFormat: string;
  mediaFilenameFormat: string;
  contentFileExistsAction: FileExistsAction;
  infoFileExistsAction: FileExistsAction;
  infoAPIFileExistsAction: FileExistsAction;
}

let oldState: OutputBoxState | null = null;

function getOutputBoxState(config: UIConfig): OutputBoxState {
  const state: OutputBoxState = {
    campaignDirNameFormat: config.output["campaign.dir.name.format"],
    contentDirNameFormat: config.output["content.dir.name.format"],
    mediaFilenameFormat: config.output["media.filename.format"],
    contentFileExistsAction: config.output["content.file.exists.action"],
    infoFileExistsAction: config.output["info.file.exists.action"],
    infoAPIFileExistsAction: config.output["info.api.file.exists.action"]
  };

  if (oldState && _.isEqual(oldState, state)) {
    return oldState;
  }
  oldState = _.cloneDeep(state);
  return state;
}

function OutputBox() {
  const { config } = useConfig();
  const { t } = useLanguage();
  const state = getOutputBoxState(config);

  const fileExistsOptions: UnionToObjectTuple<
    FileExistsAction,
    { label: string }
  > = useMemo(
    () => [
      { value: "skip", label: t("common.skip") },
      { value: "overwrite", label: t("common.overwrite") },
      { value: "saveAsCopy", label: t("common.saveAsCopy") },
      { value: "saveAsCopyIfNewer", label: t("common.saveAsCopyIfNewer") }
    ],
    [t]
  );

  return useMemo(() => {
    return (
      <Tabs
        defaultActiveKey="output-file-naming"
        variant="underline"
        className="mb-2 py-1 px-3"
      >
        <Tab className="pb-2" eventKey="output-file-naming" title={t("output.fileNaming")}>
          <Container fluid>
            <TextInputRow
              config={["output", "campaign.dir.name.format"]}
              label={t("output.campaignDir")}
              insertables={[
                { value: "{creator.vanity}", label: t("insertable.creatorVanity") },
                { value: "{creator.name}", label: t("insertable.creatorName") },
                { value: "{creator.id}", label: t("insertable.creatorId") },
                { value: "{campaign.name}", label: t("insertable.campaignName") },
                { value: "{campaign.id}", label: t("insertable.campaignId") }
              ]}
              helpTooltip={t("output.campaignDirTooltip")}
              helpHasMoreInfo
            />
            <TextInputRow
              config={["output", "content.dir.name.format"]}
              label={t("output.contentDir")}
              insertables={[
                { value: "{content.id}", label: t("insertable.contentId") },
                { value: "{content.slug}", label: t("insertable.slug") },
                { value: "{content.name}", label: t("insertable.name") },
                { value: "{content.type}", label: t("insertable.type") },
                { value: "{content.publishDate}", label: t("insertable.publishDate") }
              ]}
              helpTooltip={t("output.contentDirTooltip")}
              helpHasMoreInfo
            />
            <TextInputRow
              config={["output", "media.filename.format"]}
              label={t("output.mediaFile")}
              insertables={[
                { value: "{media.id}", label: t("insertable.mediaId") },
                { value: "{media.filename}", label: t("insertable.defaultFilename") },
                { value: "{media.type}", label: t("insertable.type") },
                { value: "{media.index}", label: t("insertable.index") },
                { value: "{media.variant}", label: t("insertable.variant") },
                { value: "{src.type}", label: t("insertable.sourceType") },
                { value: "{src.id}", label: t("insertable.sourceId") },
                { value: "{src.title}", label: t("insertable.sourceTitle") },
                { value: "{src.date}", label: t("insertable.sourceDate") }
              ]}
              helpTooltip={t("output.mediaFileTooltip")}
              helpHasMoreInfo
            />
          </Container>
        </Tab>

        <Tab
          className="pb-2"
          eventKey="output-file-exists-action"
          title={t("output.fileExistsAction")}
        >
          <Container fluid>
            <SelectRow
              config={["output", "content.file.exists.action"]}
              label={t("output.contentFileExists")}
              options={fileExistsOptions}
              helpTooltip={t("output.fileExistsTooltip")}
            />
            <SelectRow
              config={["output", "info.file.exists.action"]}
              label={t("output.infoFileExists")}
              options={fileExistsOptions}
              helpTooltip={t("output.fileExistsTooltip")}
            />
            <SelectRow
              config={["output", "info.api.file.exists.action"]}
              label={t("output.infoAPIFileExists")}
              options={fileExistsOptions}
              helpTooltip={t("output.fileExistsTooltip")}
            />
          </Container>
        </Tab>
      </Tabs>
    );
  }, [state, t, fileExistsOptions]);
}

export default OutputBox;
