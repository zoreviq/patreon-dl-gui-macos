import type { UIConfig } from "../../types/UIConfig";
import { useConfig } from "../contexts/ConfigProvider";
import SelectRow from "./components/SelectRow";
import TextInputRow from "./components/TextInputRow";
import { Button, Container, Tab, Tabs } from "react-bootstrap";
import type { CSSProperties } from "react";
import { useMemo } from "react";
import _ from "lodash";
import CheckboxRow from "./components/CheckboxRow";
import { useCommands } from "../contexts/CommandsProvider";
import { useEditor } from "../contexts/EditorContextProvider";
import EmbedDownloaderList from "./EmbedDownloaderList";
import { useLanguage } from "../../../common/ui/contexts/LanguageProvider";

interface EmbedsBoxState {
  embedDownloaderYouTube: UIConfig["embed.downloader.youtube"];
  embedDownloaderVimeo: UIConfig["embed.downloader.vimeo"];
  embedDownloaderSproutVideo: UIConfig["embed.downloader.sproutvideo"];
  connectYouTube: UIConfig["patreon.dl.gui"]["connect.youtube"];
}

let oldState: EmbedsBoxState | null = null;

function getEmbedsBoxState(config: UIConfig): EmbedsBoxState {
  const state: EmbedsBoxState = {
    embedDownloaderYouTube: config["embed.downloader.youtube"],
    embedDownloaderVimeo: config["embed.downloader.vimeo"],
    embedDownloaderSproutVideo: config["embed.downloader.sproutvideo"],
    connectYouTube: config["patreon.dl.gui"]["connect.youtube"]
  };
  if (oldState && _.isEqual(oldState, state)) {
    return oldState;
  }
  oldState = _.cloneDeep(state);
  return state;
}

function EmbedsBox() {
  const { config } = useConfig();
  const { youtubeConnectionStatus } = useEditor();
  const { configureYouTube } = useCommands();
  const { t } = useLanguage();
  const state = getEmbedsBoxState(config);

  const execInsertables = useMemo(
    () => [
      { value: "{post.id}", label: t("insertable.postId") },
      { value: "{post.url}", label: t("insertable.postUrl") },
      { value: "{embed.provider}", label: t("insertable.provider") },
      { value: "{embed.provider.url}", label: t("insertable.providerUrl") },
      { value: "{embed.url}", label: t("insertable.contentUrl") },
      { value: "{embed.subject}", label: t("insertable.subject") },
      { value: "{embed.html}", label: t("insertable.embedHtml") },
      { value: "{cookie}", label: t("insertable.cookie") },
      { value: "{dest.dir}", label: t("insertable.destDir") }
    ],
    [t]
  );

  const ytConnectionStatusEl = useMemo(() => {
    if (!youtubeConnectionStatus) {
      return null;
    }

    let label: string;
    let icon: { className: string; style?: CSSProperties; symbol: string };
    if (youtubeConnectionStatus.isConnected) {
      label = t("embeds.connected");
      icon = { className: "text-success", symbol: "check_circle" };
    } else {
      label = t("embeds.notConnected");
      icon = {
        className: "text-danger",
        style: { position: "relative", top: "0.05rem" },
        symbol: "cancel"
      };
    }

    return (
      <div
        className="ms-2 ps-1 d-flex align-items-center bg-secondary"
        style={{ borderRadius: "var(--bs-border-radius)" }}
      >
        <span
          className={`material-symbols-outlined me-2 ${icon.className}`}
          style={{ fontSize: "large", ...icon.style }}
        >
          {icon.symbol}
        </span>
        <span
          style={{ fontSize: "smaller", position: "relative", top: "0.05rem" }}
        >
          {label}
        </span>
        <Button
          size="sm"
          className="ms-2"
          style={{ borderTopLeftRadius: "0", borderBottomLeftRadius: "0" }}
          onClick={configureYouTube}
          title={t("embeds.openYouTubeConfig")}
          aria-label={t("embeds.openYouTubeConfig")}
        >
          <span
            className="material-symbols-outlined"
            style={{ fontSize: "large", lineHeight: "inherit" }}
          >
            settings
          </span>
        </Button>
      </div>
    );
  }, [youtubeConnectionStatus, t]);

  return useMemo(() => {
    const {
      embedDownloaderYouTube,
      embedDownloaderVimeo,
      embedDownloaderSproutVideo
    } = state;
    return (
      <Tabs
        defaultActiveKey="embed-downloader-youtube"
        variant="underline"
        className="mb-2 py-1 px-3"
      >
        <Tab
          className="pb-2"
          eventKey="embed-downloader-youtube"
          title="YouTube"
        >
          <Container fluid>
            <SelectRow
              config={["embed.downloader.youtube", "type"]}
              label={t("embeds.downloadMethod")}
              options={[
                { value: "default", label: t("embeds.builtInDownloader") },
                { value: "custom", label: t("embeds.externalCommand") }
              ]}
            />
            {embedDownloaderYouTube.type === "default" ?
              <CheckboxRow
                config={["patreon.dl.gui", "connect.youtube"]}
                label={t("embeds.connectYouTube")}
                helpTooltip={t("embeds.connectYouTubeTooltip")}
                helpHasMoreInfo
                appendElements={
                  ytConnectionStatusEl ? [ytConnectionStatusEl] : undefined
                }
              />
            : null}
            {embedDownloaderYouTube.type === "custom" ?
              <TextInputRow
                config={["embed.downloader.youtube", "exec"]}
                label={t("embeds.externalCommandLabel")}
                insertables={execInsertables}
                helpTooltip={t("embeds.ytExternalTooltip")}
                helpHasMoreInfo
              />
            : null}
          </Container>
        </Tab>
        <Tab className="pb-2" eventKey="embed-downloader-vimeo" title="Vimeo">
          <Container fluid>
            <SelectRow
              config={["embed.downloader.vimeo", "type"]}
              label={t("embeds.downloadMethod")}
              options={[
                {
                  value: "helper",
                  label: t("embeds.useHelperScript")
                },
                { value: "custom", label: t("embeds.externalCommand") }
              ]}
              helpTooltip={t("embeds.vimeoMethodTooltip")}
              helpHasMoreInfo
            />
            {embedDownloaderVimeo.type === "helper" ?
              <>
                <TextInputRow
                  type="file"
                  config={["embed.downloader.vimeo", "helper.ytdlp.path"]}
                  label={t("embeds.ytdlpPath")}
                  helpTooltip={t("embeds.ytdlpPathTooltip")}
                  helpHasMoreInfo
                />
                <TextInputRow
                  config={["embed.downloader.vimeo", "helper.password"]}
                  label={t("embeds.privatePassword")}
                  helpTooltip={t("embeds.vimeoPasswordTooltip")}
                />
                <TextInputRow
                  config={["embed.downloader.vimeo", "helper.ytdlp.args"]}
                  label={t("embeds.ytdlpArgs")}
                  helpTooltip={t("embeds.ytdlpArgsTooltip")}
                />
              </>
            : null}
            {embedDownloaderVimeo.type === "custom" ?
              <TextInputRow
                config={["embed.downloader.vimeo", "exec"]}
                label={t("embeds.externalCommandLabel")}
                insertables={execInsertables}
                helpTooltip={t("embeds.vimeoExternalTooltip")}
                helpHasMoreInfo
              />
            : null}
          </Container>
        </Tab>
        <Tab
          className="pb-2"
          eventKey="embed-downloader-sproutvideo"
          title="SproutVideo"
        >
          <Container fluid>
            <SelectRow
              config={["embed.downloader.sproutvideo", "type"]}
              label={t("embeds.downloadMethod")}
              options={[
                {
                  value: "helper",
                  label: t("embeds.useHelperScript")
                },
                { value: "custom", label: t("embeds.externalCommand") }
              ]}
              helpTooltip={t("embeds.sproutMethodTooltip")}
              helpHasMoreInfo
            />
            {embedDownloaderSproutVideo.type === "helper" ?
              <>
                <TextInputRow
                  type="file"
                  config={["embed.downloader.sproutvideo", "helper.ytdlp.path"]}
                  label={t("embeds.ytdlpPath")}
                  helpTooltip={t("embeds.ytdlpPathTooltip")}
                  helpHasMoreInfo
                />
                <TextInputRow
                  config={["embed.downloader.sproutvideo", "helper.password"]}
                  label={t("embeds.privatePassword")}
                  helpTooltip={t("embeds.sproutPasswordTooltip")}
                />
                <TextInputRow
                  config={["embed.downloader.sproutvideo", "helper.ytdlp.args"]}
                  label={t("embeds.ytdlpArgs")}
                  helpTooltip={t("embeds.ytdlpArgsTooltip")}
                />
              </>
            : null}
            {embedDownloaderSproutVideo.type === "custom" ?
              <TextInputRow
                config={["embed.downloader.sproutvideo", "exec"]}
                label={t("embeds.externalCommandLabel")}
                insertables={execInsertables}
                helpTooltip={t("embeds.sproutExternalTooltip")}
                helpHasMoreInfo
              />
            : null}
          </Container>
        </Tab>
        <Tab className="pb-2" eventKey="embed-downloader-others" title={t("embeds.others")}>
          <EmbedDownloaderList />
        </Tab>
      </Tabs>
    );
  }, [state, ytConnectionStatusEl, t, execInsertables]);
}

export default EmbedsBox;
