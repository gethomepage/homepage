import classNames from "classnames";
import { Info } from "luxon";
import { useTranslation } from "next-i18next/pages";

import Event, { compareDateTimezone } from "./event";

const cellStyle = "relative w-10 flex items-center justify-center flex-col";
const monthButton = "pl-6 pr-6 ml-2 mr-2 hover:bg-theme-100/20 dark:hover:bg-white/5 rounded-md cursor-pointer";

export function Day({ cellDate, events, colorVariants, showDate, setShowDate, currentDate }) {
  const filteredEvents = events?.filter((event) => compareDateTimezone(cellDate, event));

  const dayStyles = (displayDate) => {
    let style = "h-9 ";

    if ([6, 7].includes(displayDate.weekday)) {
      // weekend style
      style += "text-red-500 ";
      // different month style
      style += displayDate.month !== showDate.month ? "text-red-500/40 " : "";
    } else if (displayDate.month !== showDate.month) {
      // different month style
      style += "text-gray-500 ";
    }

    // selected same day style
    style +=
      displayDate.startOf("day").ts === showDate.startOf("day").ts
        ? "text-black-500 bg-black/10 dark:bg-white/10 rounded-md "
        : "";

    if (displayDate.startOf("day").ts === currentDate.startOf("day").ts) {
      // today style
      style += "text-black-500 bg-black/20! dark:bg-black/20! rounded-md ";
    } else {
      style += "calendar-day-hover rounded-md cursor-pointer";
    }

    return style;
  };

  return (
    <button
      type="button"
      className={classNames(dayStyles(cellDate), cellStyle)}
      style={{ width: "14%" }}
      onClick={() => setShowDate(cellDate)}
    >
      {cellDate.day}
      <span className="flex justify-center items-center absolute w-full -mb-6">
        {filteredEvents &&
          filteredEvents
            .slice(0, 4)
            .map((event) => (
              <span
                key={`${event.date.ts}+${event.color}-${event.title}-${event.additional}`}
                className={classNames("inline-flex h-1 w-1 m-0.5 rounded-sm", colorVariants[event.color] ?? "gray")}
              />
            ))}
      </span>
    </button>
  );
}

const dayInWeekId = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
  sunday: 7,
};

export default function Monthly({ service, colorVariants, events, showDate, setShowDate, currentDate }) {
  const { widget } = service;
  const { i18n } = useTranslation();

  const dayNames = Info.weekdays("short", { locale: i18n.language });

  const firstDayInWeekCalendar = widget?.firstDayInWeek ? widget?.firstDayInWeek?.toLowerCase() : "monday";
  for (let i = 1; i < dayInWeekId[firstDayInWeekCalendar]; i += 1) {
    dayNames.push(dayNames.shift());
  }

  if (!showDate) {
    return <div className="w-full text-center" />;
  }

  const firstDay = showDate.startOf("month");
  const offset = (firstDay.weekday - dayInWeekId[firstDayInWeekCalendar] + 7) % 7;
  const calendarStart = firstDay.minus({ days: offset });
  const calendarDays = Array.from({ length: 42 }, (_, i) => calendarStart.plus({ days: i }));

  const eventsArray = Object.keys(events).map((eventKey) => events[eventKey]);
  eventsArray.sort((a, b) => a.date - b.date);

  return (
    <div className="w-full text-center">
      <style jsx>{`
        :global(.calendar-day-hover:hover) {
          background-color: rgb(0 0 0 / 10%);
        }
        :global(.dark:not(.theme-white) .calendar-day-hover:hover) {
          background-color: rgb(255 255 255 / 5%);
        }
      `}</style>
      <div className="flex-col">
        <span>
          <button
            type="button"
            onClick={() => setShowDate(showDate.minus({ months: 1 }).startOf("day"))}
            className={classNames(monthButton)}
          >
            &lt;
          </button>
        </span>
        <span>
          <button type="button" onClick={() => setShowDate(currentDate.startOf("day"))}>
            {showDate.setLocale(i18n.language).toFormat("MMMM y")}
          </button>
        </span>
        <span>
          <button
            type="button"
            onClick={() => setShowDate(showDate.plus({ months: 1 }).startOf("day"))}
            className={classNames(monthButton)}
          >
            &gt;
          </button>
        </span>
      </div>

      <div className="pl-1 pr-1 pb-1 w-full">
        <div className="flex justify-between flex-wrap">
          {dayNames.map((name) => (
            <span key={name} className={classNames(cellStyle)} style={{ width: "14%" }}>
              {name}
            </span>
          ))}
        </div>

        <div
          className={classNames(
            "flex justify-between flex-wrap pb-1",
            !eventsArray.length && widget?.integrations?.length && "animate-pulse",
          )}
        >
          {calendarDays.map((cellDate) => (
            <Day
              key={cellDate.toISODate()}
              cellDate={cellDate}
              events={eventsArray}
              colorVariants={colorVariants}
              showDate={showDate}
              setShowDate={setShowDate}
              currentDate={currentDate}
            />
          ))}
        </div>

        <div className="flex flex-col">
          {eventsArray
            ?.filter((event) => compareDateTimezone(showDate, event))
            .slice(0, widget?.maxEvents ?? 10)
            .map((event) => (
              <Event
                key={`event-monthly-${event.title}-${event.date}-${event.additional}`}
                event={event}
                colorVariants={colorVariants}
                showDateColumn={widget?.showTime ?? false}
                showTime={widget?.showTime && compareDateTimezone(showDate, event)}
              />
            ))}
        </div>
      </div>
    </div>
  );
}
