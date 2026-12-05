"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Box,
  Typography,
  IconButton,
  CircularProgress,
  Alert,
  Button,
  Menu,
  MenuItem,
  Badge,
} from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import SortIcon from "@mui/icons-material/Sort";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import CheckIcon from "@mui/icons-material/Check";
import BookingSteps from "./BookingSteps";
import TripRow from "./TripRow";
import FiltersDrawer from "./FiltersDrawer";
import EditSearchDialog from "./EditSearchDialog";
import { API_URL } from "@/lib/api";

const SORTS = {
  earliest: "Earliest",
  fastest: "Fastest",
  cheapest: "Cheapest",
};

const SLOTS = {
  night: { label: "Night 12 AM-5 AM", from: 0, to: 5 },
  morning: { label: "Morning 5 AM-12 PM", from: 5, to: 12 },
  afternoon: { label: "Afternoon 12 PM-6 PM", from: 12, to: 18 },
  evening: { label: "Evening 6 PM-12 AM", from: 18, to: 24 },
};

const DEFAULT_FILTERS = {
  dep: [],
  arr: [],
  duration: null,
  price: null,
  classes: [],
};

const formatDateLong = (dateStr) =>
  new Date(`${dateStr}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

const shiftDate = (dateStr, days) => {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const iconBtnSx = (active) => ({
  bgcolor: active ? "#111" : "#fff",
  color: active ? "#fff" : "#111",
  borderRadius: 1,
  "&:hover": { bgcolor: active ? "#333" : "#f0f0f0" },
  "&.Mui-disabled": { bgcolor: "#f5f5f5", color: "#bbb" },
});

export default function TimetableView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";
  const date = searchParams.get("date") || "";
  const adults = Number(searchParams.get("adults") || 1);
  const children = Number(searchParams.get("children") || 0);
  const passengers = adults + children;

  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sortKey, setSortKey] = useState("earliest");
  const [slotKey, setSlotKey] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortAnchor, setSortAnchor] = useState(null);
  const [timeAnchor, setTimeAnchor] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [openTripId, setOpenTripId] = useState(null);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!from || !to || !date) {
      setLoading(false);
      setError("Missing search data. Please start a new search.");
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");

    const params = new URLSearchParams({
      from,
      to,
      date,
      adults: String(adults),
      children: String(children),
    });

    fetch(`${API_URL}/api/trips?${params}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Something went wrong");
        return data;
      })
      .then((data) => {
        if (cancelled) return;
        setTrips(data.trips);
        setOpenTripId(null);
        setFilters(DEFAULT_FILTERS);
      })
      .catch((err) => {
        if (cancelled) return;
        setTrips([]);
        setError(
          err instanceof TypeError
            ? "Cannot reach the server. Is the backend running?"
            : err.message
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [from, to, date, adults, children]);

  const bounds = useMemo(() => {
    if (trips.length === 0) return null;

    const durations = trips.map((t) => t.durationMinutes);
    const prices = trips.flatMap((t) => t.classes.map((c) => c.pricePerAdult));
    const minOf = (id) =>
      Math.min(
        ...trips.map((t) => {
          const item = t.classes.find((c) => c.id === id);
          return item ? item.pricePerAdult : Infinity;
        }).filter((price) => price !== Infinity)
      );

    return {
      duration: [Math.min(...durations), Math.max(...durations)],
      price: [Math.floor(Math.min(...prices)), Math.ceil(Math.max(...prices))],
      depStations: [...new Set(trips.map((t) => t.from.station))],
      arrStations: [...new Set(trips.map((t) => t.to.station))],
      classMin: {
        economy: minOf("economy"),
        business: minOf("business"),
      },
    };
  }, [trips]);

  const priceClassId =
    filters.classes.length === 1 ? filters.classes[0] : "economy";

  const visible = useMemo(() => {
    const slot = slotKey ? SLOTS[slotKey] : null;
    const priceOf = (trip) =>
      trip.classes.find((c) => c.id === priceClassId)?.pricePerAdult ??
      trip.classes[0].pricePerAdult;

    const list = trips.filter((t) => {
      if (slot) {
        const hour = new Date(t.departureTime).getUTCHours();
        if (hour < slot.from || hour >= slot.to) return false;
      }
      if (filters.dep.length && !filters.dep.includes(t.from.station)) return false;
      if (filters.arr.length && !filters.arr.includes(t.to.station)) return false;
      if (
        filters.duration &&
        (t.durationMinutes < filters.duration[0] ||
          t.durationMinutes > filters.duration[1])
      )
        return false;
      if (filters.price) {
        const p = priceOf(t);
        if (p < filters.price[0] || p > filters.price[1]) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortKey === "fastest") return a.durationMinutes - b.durationMinutes;
      if (sortKey === "cheapest") return priceOf(a) - priceOf(b);
      return new Date(a.departureTime) - new Date(b.departureTime);
    });
  }, [trips, slotKey, filters, sortKey, priceClassId]);

  const activeFilters =
    (filters.dep.length ? 1 : 0) +
    (filters.arr.length ? 1 : 0) +
    (filters.duration ? 1 : 0) +
    (filters.price ? 1 : 0) +
    (filters.classes.length ? 1 : 0);

  const clearAll = () => {
    setFilters(DEFAULT_FILTERS);
    setSlotKey(null);
  };

  const goToDate = (newDate) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("date", newDate);
    router.push(`/search?${params.toString()}`);
  };

  const continueBooking = (trip, classId) => {
    const params = new URLSearchParams({
      tripId: String(trip.id),
      classId,
      adults: String(adults),
      children: String(children),
    });
    router.push(`/passengers?${params.toString()}`);
  };

  const today = new Date().toISOString().slice(0, 10);
  const canGoBack = date > today;
  const fromStation = trips[0]?.from.station || from;
  const toStation = trips[0]?.to.station || to;

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#F7F7F7" }}>
      <Box sx={{ px: { xs: 2, md: 5 }, py: 2.5 }}>
        <BookingSteps active={1} />
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          gap: { xs: 3, md: 0 },
        }}
      >
        <Box sx={{ px: { xs: 2, md: 5 }, pb: 4 }}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 1.5,
              mb: 3,
            }}
          >
            <Typography>{date && formatDateLong(date)}</Typography>
            <Typography sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              {from} <ArrowForwardIcon sx={{ fontSize: 18 }} /> {to}
            </Typography>
            <Typography color="text.secondary">
              {passengers} passenger{passengers > 1 ? "s" : ""}
            </Typography>
            <Typography
              component="button"
              type="button"
              onClick={() => setEditOpen(true)}
              sx={{
                color: "#FFB000",
                background: "none",
                border: "none",
                p: 0,
                font: "inherit",
                cursor: "pointer",
              }}
            >
              Edit
            </Typography>
          </Box>

          <Box
            sx={{
              display: { xs: "none", md: "block" },
              height: 300,
              borderRadius: 2,
              bgcolor: "#2B2B2B",
              backgroundImage: "url('/images/search-hero.jpg')",
              backgroundSize: "cover",
              backgroundPosition: "center",
              mb: 3,
            }}
          />

          <Typography variant="h5" sx={{ mt: 2 }}>{from}</Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Stations: <span style={{ color: "#111" }}>{fromStation}</span>
          </Typography>
          <Typography variant="h5">{to}</Typography>
          <Typography color="text.secondary">
            Stations: <span style={{ color: "#111" }}>{toStation}</span>
          </Typography>
        </Box>

        <Box
          sx={{
            bgcolor: "#EFEFEF",
            px: { xs: 2, md: 4 },
            py: 3,
            minHeight: "100vh",
          }}
        >
          <Typography variant="h4" sx={{ mb: 3 }}>
            {loading
              ? "Searching..."
              : `${visible.length} Departure${visible.length === 1 ? "" : "s"}`}
          </Typography>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 1.5,
              mb: 2,
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                bgcolor: "#fff",
                borderRadius: 1,
                px: 0.5,
              }}
            >
              <IconButton
                size="small"
                disabled={!canGoBack}
                onClick={() => goToDate(shiftDate(date, -1))}
                aria-label="Previous day"
                sx={{ color: "#FFB000" }}
              >
                <ChevronLeftIcon />
              </IconButton>
              <Typography sx={{ px: 1.5, fontSize: 15 }}>
                {date && formatDateLong(date)}
              </Typography>
              <IconButton
                size="small"
                onClick={() => goToDate(shiftDate(date, 1))}
                aria-label="Next day"
                sx={{ color: "#FFB000" }}
              >
                <ChevronRightIcon />
              </IconButton>
            </Box>

            <Box sx={{ ml: "auto", display: "flex", gap: 1 }}>
              <IconButton
                aria-label="Sort"
                onClick={(e) => setSortAnchor(e.currentTarget)}
                sx={iconBtnSx(Boolean(sortAnchor))}
              >
                <SortIcon />
              </IconButton>
              <IconButton
                aria-label="Departure time"
                onClick={(e) => setTimeAnchor(e.currentTarget)}
                sx={iconBtnSx(Boolean(slotKey) || Boolean(timeAnchor))}
              >
                <AccessTimeIcon />
              </IconButton>
              <IconButton
                aria-label="Filters"
                disabled={!bounds}
                onClick={() => setFiltersOpen(true)}
                sx={iconBtnSx(activeFilters > 0)}
              >
                <Badge
                  badgeContent={activeFilters}
                  sx={{
                    "& .MuiBadge-badge": { bgcolor: "#FFB000", color: "#fff" },
                  }}
                >
                  <FilterAltIcon />
                </Badge>
              </IconButton>
            </Box>
          </Box>

          <Menu
            anchorEl={sortAnchor}
            open={Boolean(sortAnchor)}
            onClose={() => setSortAnchor(null)}
          >
            <Typography variant="caption" sx={{ px: 2, color: "text.secondary" }}>
              Sort
            </Typography>
            {Object.entries(SORTS).map(([key, label]) => (
              <MenuItem
                key={key}
                selected={sortKey === key}
                onClick={() => {
                  setSortKey(key);
                  setSortAnchor(null);
                }}
                sx={{ minWidth: 180, justifyContent: "space-between" }}
              >
                {label}
                {sortKey === key && (
                  <CheckIcon fontSize="small" sx={{ color: "#FFB000" }} />
                )}
              </MenuItem>
            ))}
          </Menu>

          <Menu
            anchorEl={timeAnchor}
            open={Boolean(timeAnchor)}
            onClose={() => setTimeAnchor(null)}
          >
            <Typography variant="caption" sx={{ px: 2, color: "text.secondary" }}>
              Departure time
            </Typography>
            {Object.entries(SLOTS).map(([key, slot]) => (
              <MenuItem
                key={key}
                selected={slotKey === key}
                onClick={() => {
                  setSlotKey(slotKey === key ? null : key);
                  setTimeAnchor(null);
                }}
                sx={{ minWidth: 220, justifyContent: "space-between" }}
              >
                {slot.label}
                {slotKey === key && (
                  <CheckIcon fontSize="small" sx={{ color: "#FFB000" }} />
                )}
              </MenuItem>
            ))}
          </Menu>

          <FiltersDrawer
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            bounds={bounds}
            filters={filters}
            defaultFilters={DEFAULT_FILTERS}
            onApply={setFilters}
          />

          <EditSearchDialog
            open={editOpen}
            onClose={() => setEditOpen(false)}
            initial={{ from, to, date, adults, children }}
          />

          {loading && (
            <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
              <CircularProgress sx={{ color: "#FFB000" }} />
            </Box>
          )}

          {!loading && error && <Alert severity="error">{error}</Alert>}

          {!loading && !error && trips.length === 0 && (
            <Alert severity="info">
              No trains found for this day. Try another date with the arrows
              above, or change the route.
            </Alert>
          )}

          {!loading && !error && trips.length > 0 && visible.length === 0 && (
            <Alert
              severity="info"
              action={
                <Button color="inherit" size="small" onClick={clearAll}>
                  Clear
                </Button>
              }
            >
              No trains match your filters.
            </Alert>
          )}

          {!loading &&
            !error &&
            visible.map((trip) => (
              <TripRow
                key={trip.id}
                trip={trip}
                priceClassId={priceClassId}
                passengers={passengers}
                expanded={openTripId === trip.id}
                onToggle={() =>
                  setOpenTripId(openTripId === trip.id ? null : trip.id)
                }
                onContinue={(classId) => continueBooking(trip, classId)}
              />
            ))}
        </Box>
      </Box>
    </Box>
  );
}
