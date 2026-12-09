import { useTranslation } from "next-i18next/pages";
import dynamic from "next/dynamic";
import { useCallback } from "react";

import { findItem, perSecond } from "../api-data";
import Block from "../components/block";
import Container from "../components/container";

import useDataPoints from "./use-data-points";

import { parseVersionForUrl } from "utils/proxy/api-helpers";
import useWidgetAPI from "utils/proxy/use-widget-api";

const ChartDual = dynamic(() => import("../components/chart_dual"), { ssr: false });

const defaultPointsLimit = 15;
const defaultInterval = 1000;

export default function Component({ service }) {
  const { t } = useTranslation();
  const { widget } = service;
  const { chart, refreshInterval = defaultInterval, pointsLimit = defaultPointsLimit, version = 3 } = widget;
  const apiVersion = parseVersionForUrl(version, 3);
  const [, diskName] = widget.metric.split(":");
  const rateKey = apiVersion === 5 ? "common.byterate" : "common.bitrate";

  const [dataPoints, addDataPoint] = useDataPoints(pointsLimit, { a: 0, b: 0 });

  const handleData = useCallback(
    (newData) => {
      if (!newData?.error) {
        const diskData = findItem(newData, diskName, "disk_name");
        if (diskData) {
          addDataPoint({
            a: perSecond(diskData, "read_bytes", apiVersion),
            b: perSecond(diskData, "write_bytes", apiVersion),
          });
        }
      }
    },
    [addDataPoint, apiVersion, diskName],
  );

  const { data, error } = useWidgetAPI(
    service.widget,
    `${apiVersion}/diskio`,
    {
      refreshInterval: Math.max(defaultInterval, refreshInterval),
    },
    { onSuccess: handleData },
  );

  if (error || (data && data.error)) {
    const finalError = error || data.error;
    return <Container error={finalError} widget={widget} />;
  }

  if (!data) {
    return (
      <Container chart={chart}>
        <Block position="bottom-3 left-3">-</Block>
      </Container>
    );
  }

  const diskData = findItem(data, diskName, "disk_name");

  if (!diskData) {
    return (
      <Container chart={chart}>
        <Block position="bottom-3 left-3">-</Block>
      </Container>
    );
  }

  const currentRate = dataPoints[dataPoints.length - 1];

  return (
    <Container chart={chart}>
      {chart && (
        <ChartDual
          chartMin={widget.chartMin}
          chartMax={widget.chartMax}
          dataPoints={dataPoints}
          label={[t("glances.read"), t("glances.write")]}
          max={diskData.critical}
          formatter={(value) =>
            t(rateKey, {
              value,
            })
          }
        />
      )}

      {currentRate && !error && (
        <Block position={chart ? "bottom-3 left-3" : "bottom-3 right-3"}>
          <div className="text-xs opacity-50 text-right">
            {t(rateKey, {
              value: currentRate.a,
            })}{" "}
            {t("glances.read")}
          </div>
          <div className="text-xs opacity-50 text-right">
            {t(rateKey, {
              value: currentRate.b,
            })}{" "}
            {t("glances.write")}
          </div>
        </Block>
      )}

      <Block position={chart ? "bottom-3 right-3" : "bottom-3 left-3"}>
        <div className="text-xs opacity-75">
          {t(rateKey, {
            value: currentRate.a + currentRate.b,
          })}
        </div>
      </Block>
    </Container>
  );
}
