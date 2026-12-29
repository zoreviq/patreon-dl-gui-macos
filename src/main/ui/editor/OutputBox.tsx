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
                { value: "{creator.vanity}", label: "creator vanity" },
                { value: "{creator.name}", label: "creator name" },
                { value: "{creator.id}", label: "creator id" },
                { value: "{campaign.name}", label: "campaign name" },
                { value: "{campaign.id}", label: "campaign id" }
              ]}
              helpTooltip={t("output.campaignDirTooltip")}
              helpHasMoreInfo
              ariaLabel="Campaign directory name format"
            />
            <TextInputRow
              config={["output", "content.dir.name.format"]}
              label={t("output.contentDir")}
              insertables={[
                { value: "{content.id}", label: "content id" },
                { value: "{content.slug}", label: "slug" },
                { value: "{content.name}", label: "name" },
                { value: "{content.type}", label: "type" },
                { value: "{content.publishDate}", label: "publish date" }
              ]}
              helpTooltip={t("output.contentDirTooltip")}
              helpHasMoreInfo
              ariaLabel="Content directory name format"
            />
            <TextInputRow
              config={["output", "media.filename.format"]}
              label={t("output.mediaFile")}
              insertables={[
                { value: "{media.id}", label: "media id" },
                { value: "{media.filename}", label: "default filename" },
                { value: "{media.type}", label: "type" },
                { value: "{media.index}", label: "index" },
                { value: "{media.variant}", label: "variant" },
                { value: "{src.type}", label: "source type" },
                { value: "{src.id}", label: "source id" },
                { value: "{src.title}", label: "source title" },
                { value: "{src.date}", label: "source date" }
              ]}
              helpTooltip={t("output.mediaFileTooltip")}
              helpHasMoreInfo
              ariaLabel="Media filename format"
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
              ariaLabel="Content file exists action"
            />
            <SelectRow
              config={["output", "info.file.exists.action"]}
              label={t("output.infoFileExists")}
              options={fileExistsOptions}
              helpTooltip={t("output.fileExistsTooltip")}
              ariaLabel="Information file exists action"
            />
            <SelectRow
              config={["output", "info.api.file.exists.action"]}
              label={t("output.infoAPIFileExists")}
              options={fileExistsOptions}
              helpTooltip={t("output.fileExistsTooltip")}
              ariaLabel="API file exists action"
            />
          </Container>
        </Tab>
      </Tabs>
    );
  }, [state, t, fileExistsOptions]);
}

export default OutputBox;
