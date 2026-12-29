import type { MaxVideoResolution, UIConfig } from "../../types/UIConfig";
import { useConfig } from "../contexts/ConfigProvider";
import TextInputRow from "./components/TextInputRow";
import { Container } from "react-bootstrap";
import { useMemo } from "react";
import _ from "lodash";
import CheckboxRow from "./components/CheckboxRow";
import SelectRow from "./components/SelectRow";
import type { UnionToObjectTuple } from "../../../common/types/Utility";
import { useLanguage } from "../../../common/ui/contexts/LanguageProvider";

interface OtherBoxState {
  pathToFFmpeg: string;
  pathToDeno: string;
  maxVideoResolution: MaxVideoResolution;
  noPrompt: boolean;
  dryRun: boolean;
}

let oldState: OtherBoxState | null = null;

function getOtherBoxState(config: UIConfig): OtherBoxState {
  const state: OtherBoxState = {
    pathToFFmpeg: config["downloader"]["path.to.ffmpeg"],
    pathToDeno: config["downloader"]["path.to.deno"],
    maxVideoResolution: config["downloader"]["max.video.resolution"],
    noPrompt: config.downloader["no.prompt"],
    dryRun: config.downloader["dry.run"]
  };

  if (oldState && _.isEqual(oldState, state)) {
    return oldState;
  }
  oldState = _.cloneDeep(state);
  return state;
}

function OtherBox() {
  const { config } = useConfig();
  const { t } = useLanguage();
  const state = getOtherBoxState(config);

  const maxVideoResOptions: UnionToObjectTuple<
    MaxVideoResolution,
    { label: string }
  > = useMemo(
    () => [
      { value: "none", label: t("other.bestQuality") },
      { value: "360p", label: "360p" },
      { value: "480p", label: "480p" },
      { value: "720p", label: "720p" },
      { value: "1080p", label: "1080p" },
      { value: "1440p", label: "1440p" },
      { value: "2160p", label: "2160p" }
    ],
    [t]
  );

  return useMemo(() => {
    return (
      <Container fluid>
        <TextInputRow
          type="file"
          config={["downloader", "path.to.ffmpeg"]}
          label={t("other.pathToFFmpeg")}
          helpTooltip={t("other.pathToFFmpegTooltip")}
          helpHasMoreInfo
        />
        <TextInputRow
          type="file"
          config={["downloader", "path.to.deno"]}
          label={t("other.pathToDeno")}
          helpTooltip={t("other.pathToDenoTooltip")}
          helpHasMoreInfo
        />
        <SelectRow
          config={["downloader", "max.video.resolution"]}
          label={t("other.maxVideoRes")}
          options={maxVideoResOptions}
          helpTooltip={t("other.maxVideoResTooltip")}
          helpHasMoreInfo
        />
        <CheckboxRow
          config={["downloader", "no.prompt"]}
          label={t("other.noPrompt")}
          helpTooltip={t("other.noPromptTooltip")}
        />
        <CheckboxRow
          config={["downloader", "dry.run"]}
          label={t("other.dryRun")}
          helpTooltip={t("other.dryRunTooltip")}
        />
      </Container>
    );
  }, [state, t, maxVideoResOptions]);
}

export default OtherBox;
