import classNames from "classnames";
import Container from "components/services/widget/container";
import { useEffect, useState } from "react";

export default function Component({ service }) {
  const [refreshTimer, setRefreshTimer] = useState(0);

  const { widget } = service;

  useEffect(() => {
    if (!widget?.refreshInterval) return undefined;

    const interval = setInterval(() => setRefreshTimer((timer) => timer + 1), Math.max(1000, widget.refreshInterval));
    return () => clearInterval(interval);
  }, [widget?.refreshInterval]);

  const scrollingDisableStyle = widget?.allowScrolling === "no" ? { pointerEvents: "none", overflow: "hidden" } : {};

  const classes = widget?.classes || "h-60 sm:h-60 md:h-60 lg:h-60 xl:h-60 2xl:h-72";

  return (
    <Container service={service}>
      <div
        className={classNames(
          "bg-theme-200/50 dark:bg-theme-900/20 rounded-sm m-1 flex-1 flex flex-col items-center justify-center text-center scheme-light",
          "service-block",
        )}
      >
        <iframe
          src={widget?.src}
          key={`${widget?.name}-${refreshTimer}`}
          name={widget?.name}
          title={widget?.name}
          allow={widget?.allowPolicy}
          allowFullScreen={widget?.allowfullscreen}
          referrerPolicy={widget?.referrerPolicy}
          loading={widget?.loadingStrategy}
          scrolling={widget?.allowScrolling}
          style={{
            scrollingDisableStyle,
          }}
          className={`rounded-sm w-full ${classes}`}
        />
      </div>
    </Container>
  );
}
