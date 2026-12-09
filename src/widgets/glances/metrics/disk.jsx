import { useTranslation } from "next-i18next/pages";
import dynamic from "next/dynamic";
import { useCallback } from "react";

import Block from "../components/block";
import Container from "../components/container";

import useDataPoints from "./use-data-points";

import { parseVersionForUrl } from "utils/proxy/api-helpers";
import useWidgetAPI from "utils/proxy/use-widget-api";

const ChartDual = dynamic(() => import("../components/chart_dual"), { ssr: false });

const defaultPointsLimit = 15;
const defaultInterval = 1000;

// Glances 5 already reports per-second rates
const perSecond = (item, key, widgetVersion) => (widgetVersion === 5 ? item[key] : item[key] / item.time_since_update);

export default function Component({ service }) {
  const { t } = useTranslation();
  const { widget } = service;
  const { chart, refreshInterval = defaultInterval, pointsLimit = defaultPointsLimit, version = 3 } = widget;
  const widgetVersion = parseVersionForUrl(version, 3);
  const [, diskName] = widget.metric.split(":");

  const [dataPoints, addDataPoint] = useDataPoints(pointsLimit, {
    read_bytes: 0,
    write_bytes: 0,
    time_since_update: 0,
  });

  const handleData = useCallback(
    (newData) => {
      if (!newData?.error) {
        const diskData = newData.find((item) => item.disk_name === diskName);
        if (diskData) addDataPoint(diskData);
      }
    },
    [addDataPoint, diskName],
  );

  const { data, error } = useWidgetAPI(
    service.widget,
    `${widgetVersion}/diskio`,
    {
      refreshInterval: Math.max(defaultInterval, refreshInterval),
    },
    { onSuccess: handleData },
  );

  const calculateRates = (d) =>
    d.map((item) => ({
      a: perSecond(item, "read_bytes", widgetVersion),
      b: perSecond(item, "write_bytes", widgetVersion),
    }));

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

  const diskData = data.find((item) => item.disk_name === diskName);

  if (!diskData) {
    return (
      <Container chart={chart}>
        <Block position="bottom-3 left-3">-</Block>
      </Container>
    );
  }

  const diskRates = calculateRates(dataPoints);
  const currentRate = diskRates[diskRates.length - 1];

  return (
    <Container chart={chart}>
      {chart && (
        <ChartDual
          chartMin={widget.chartMin}
          chartMax={widget.chartMax}
          dataPoints={diskRates}
          label={[t("glances.read"), t("glances.write")]}
          max={diskData.critical}
          formatter={(value) =>
            t("common.byterate", {
              value,
            })
          }
        />
      )}

      {currentRate && !error && (
        <Block position={chart ? "bottom-3 left-3" : "bottom-3 right-3"}>
          <div className="text-xs opacity-50 text-right">
            {t("common.byterate", {
              value: currentRate.a,
            })}{" "}
            {t("glances.read")}
          </div>
          <div className="text-xs opacity-50 text-right">
            {t("common.byterate", {
              value: currentRate.b,
            })}{" "}
            {t("glances.write")}
          </div>
        </Block>
      )}

      <Block position={chart ? "bottom-3 right-3" : "bottom-3 left-3"}>
        <div className="text-xs opacity-75">
          {t("common.byterate", {
            value: currentRate.a + currentRate.b,
          })}
        </div>
      </Block>
    </Container>
  );
}
