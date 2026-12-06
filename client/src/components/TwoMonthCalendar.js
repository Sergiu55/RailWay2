"use client";

import { useState } from "react";
import dayjs from "dayjs";
import { Box, IconButton, Typography } from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const AMBER = "#FFB000";

function Month({ month, value, marked, minDate, maxDate, onPick, left, right }) {
  const offset = (month.startOf("month").day() + 6) % 7;
  const cells = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: month.daysInMonth() }, (_, i) => month.date(i + 1)),
  ];

  return (
    <Box sx={{ width: 280 }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: 40,
          mb: 1,
        }}
      >
        <Box sx={{ width: 40 }}>{left}</Box>
        <Typography fontWeight={600}>{month.format("MMMM YYYY")}</Typography>
        <Box sx={{ width: 40 }}>{right}</Box>
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          rowGap: 0.5,
        }}
      >
        {WEEKDAYS.map((day) => (
          <Typography
            key={day}
            variant="caption"
            sx={{ textAlign: "center", color: "text.secondary", pb: 0.5 }}
          >
            {day}
          </Typography>
        ))}

        {cells.map((day, i) => {
          if (!day) return <Box key={`empty-${i}`} />;

          const disabled =
            (minDate && day.isBefore(minDate, "day")) ||
            (maxDate && day.isAfter(maxDate, "day"));
          const selected = value && day.isSame(value, "day");
          const isMarked = marked && day.isSame(marked, "day");
          const inRange =
            value &&
            marked &&
            day.isAfter(marked, "day") &&
            day.isBefore(value, "day");
          const isToday = day.isSame(dayjs(), "day");

          return (
            <Box
              key={day.format("YYYY-MM-DD")}
              component="button"
              type="button"
              disabled={disabled}
              onClick={() => onPick(day)}
              sx={{
                height: 36,
                border: "none",
                cursor: disabled ? "default" : "pointer",
                font: "inherit",
                fontSize: 14,
                borderRadius: selected || isMarked ? "50%" : inRange ? 0 : "50%",
                bgcolor:
                  selected || isMarked
                    ? AMBER
                    : inRange
                      ? "#FFF1CC"
                      : "transparent",
                color:
                  selected || isMarked ? "#fff" : disabled ? "#C4C4C4" : "#111",
                fontWeight: selected || isMarked ? 700 : 400,
                outline: isToday && !selected ? "1px solid #ddd" : "none",
                "&:hover": {
                  bgcolor: disabled
                    ? "transparent"
                    : selected || isMarked
                      ? "#E69D00"
                      : "#F4F4F4",
                },
              }}
            >
              {day.date()}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

export default function TwoMonthCalendar({
  value,
  onChange,
  minDate,
  maxDate,
  marked,
}) {
  const [view, setView] = useState((value || minDate || dayjs()).startOf("month"));

  const firstAllowed = (minDate || dayjs()).startOf("month");
  const canPrev = view.isAfter(firstAllowed, "month");
  const canNext =
    !maxDate || !view.add(1, "month").isAfter(maxDate, "month");

  const prevButton = canPrev ? (
    <IconButton
      size="small"
      aria-label="Previous month"
      onClick={() => setView(view.subtract(1, "month"))}
      sx={{ color: AMBER }}
    >
      <ChevronLeftIcon />
    </IconButton>
  ) : null;

  const nextButton = (
    <IconButton
      size="small"
      aria-label="Next month"
      disabled={!canNext}
      onClick={() => setView(view.add(1, "month"))}
      sx={{ color: AMBER }}
    >
      <ChevronRightIcon />
    </IconButton>
  );

  const shared = { value, marked, minDate, maxDate, onPick: onChange };

  return (
    <Box sx={{ display: "flex", gap: 4, p: 2 }}>
      <Month
        month={view}
        left={prevButton}
        right={
          <Box sx={{ display: { xs: "block", md: "none" } }}>{nextButton}</Box>
        }
        {...shared}
      />
      <Box sx={{ display: { xs: "none", md: "block" } }}>
        <Month month={view.add(1, "month")} right={nextButton} {...shared} />
      </Box>
    </Box>
  );
}
