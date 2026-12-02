import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import QueueEntry from "../../components/widgets/queue/queueEntry";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";
const DEFAULT_FIELDS = ["leech", "download", "seed", "upload"];
const SEEDING_STATES = ["uploading", "stalledUP", "forcedUP"];
const LEECHING_STATES = [ // Listed by priority for sorting the queue
  "downloading",
  "forcedDL",
  "metaDL",
  "forcedMetaDL",
  "checkingDL",
  "stalledDL",
  "queuedDL",
  "pausedDL",
];
const leechOrder = new Map(
  LEECHING_STATES.map((state, index) => [state, index])
);

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS);
  const { widget } = service;

  const { data: torrentData, error: torrentError } = useWidgetAPI(widget, "torrents");

  if (torrentError) {
    return <Container service={service} error={torrentError} />;
  }

  if (!torrentData) {
    return (
      <Container service={service}>
        <Block label="qbittorrent.leech" />
        <Block label="qbittorrent.download" />
        <Block label="qbittorrent.seed" />
        <Block label="qbittorrent.upload" />
        <Block label="qbittorrent.complete" />
      </Container>
    );
  }

  let rateDl = 0;
  let rateUl = 0;
  let completed = 0;
  let seeded = 0;
  const leechTorrents = [];

  for (let i = 0; i < torrentData.length; i += 1) {
    const torrent = torrentData[i];
    rateDl += torrent.dlspeed;
    rateUl += torrent.upspeed;
    if (torrent.progress === 1) {
      completed += 1;
    }

    if (SEEDING_STATES.includes(torrent.state)) seeded += 1;
    if (LEECHING_STATES.includes(torrent.state)) leechTorrents.push(torrent);

  }

  const leech = torrentData.length - completed;
  leechTorrents.sort((firstTorrent, secondTorrent) => {
    const firstStateIndex = leechOrder.get(firstTorrent.state);
    const secondStateIndex = leechOrder.get(secondTorrent.state);
    if (firstStateIndex !== secondStateIndex) {
      return firstStateIndex - secondStateIndex;
    }
    return secondTorrent.progress - firstTorrent.progress;
  });

  return (
    <>
      <Container service={service}>
        <Block label="qbittorrent.leech" value={t("common.number", { value: leech })} />
        <Block
          label="qbittorrent.download"
          value={t("common.bibyterate", { value: rateDl, decimals: 1 })}
          highlightValue={rateDl}
        />
        <Block label="qbittorrent.seed" value={t("common.number", { value: seeded })} />
        <Block
          label="qbittorrent.upload"
          value={t("common.bibyterate", { value: rateUl, decimals: 1 })}
          highlightValue={rateUl}
        />
        <Block label="qbittorrent.complete" value={t("common.number", { value: completed })} />
      </Container>
      {widget?.enableLeechProgress &&
        leechTorrents.map((queueEntry) => (
          <QueueEntry
            progress={queueEntry.progress * 100}
            timeLeft={t("common.duration", { value: queueEntry.eta })}
            title={queueEntry.name}
            activity={queueEntry.state}
            size={
              widget?.enableLeechSize
                ? t("common.bbytes", { value: queueEntry.size, maximumFractionDigits: 1 })
                : undefined
            }
            key={`${queueEntry.name}-${queueEntry.amount_left}`}
          />
        ))}
    </>
  );
}
