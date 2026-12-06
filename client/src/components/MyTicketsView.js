"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Collapse,
  Container,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { getJson } from "@/lib/api";

const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

const formatDuration = (m) => {
  const h = Math.floor(m / 60);
  return h > 0 ? `${h} h ${m % 60} m` : `${m} m`;
};

function TicketCard({ booking, highlight }) {
  const [open, setOpen] = useState(highlight);
  const { trip } = booking;
  const count = booking.passengers.length;

  return (
    <Box
      sx={{
        bgcolor: "#fff",
        borderRadius: 2,
        p: 2.5,
        mb: 2,
        boxShadow: "0 1px 3px rgba(0,0,0,.08)",
        border: "1px solid",
        borderColor: highlight ? "#FFB000" : "transparent",
      }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1,
        }}
      >
        <Typography color="text.secondary">
          {formatDate(trip.departureTime)}
        </Typography>
        <Typography sx={{ fontWeight: 600, letterSpacing: 1 }}>
          {booking.bookingCode}
        </Typography>
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", gap: 1, my: 1 }}>
        <Typography variant="h6">{trip.from.city}</Typography>
        <ArrowForwardIcon />
        <Typography variant="h6">{trip.to.city}</Typography>
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <Typography sx={{ fontSize: 22 }}>
          {formatTime(trip.departureTime)}
        </Typography>
        <Box sx={{ flex: 1, display: "flex", alignItems: "center", gap: 1 }}>
          <Box
            sx={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              bgcolor: "#FFB000",
            }}
          />
          <Box sx={{ flex: 1, height: "1px", bgcolor: "#FFB000" }} />
          <Typography
            sx={{ fontSize: 12, color: "#555", whiteSpace: "nowrap" }}
          >
            Direct {formatDuration(trip.durationMinutes)}
          </Typography>
          <Box sx={{ flex: 1, height: "1px", bgcolor: "#FFB000" }} />
          <Box
            sx={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              bgcolor: "#FFB000",
            }}
          />
        </Box>
        <Typography sx={{ fontSize: 22 }}>
          {formatTime(trip.arrivalTime)}
        </Typography>
      </Box>

      <Box sx={{ display: "flex", justifyContent: "space-between", mt: 0.5 }}>
        <Typography sx={{ fontSize: 14, textDecoration: "underline" }}>
          {trip.from.station}
        </Typography>
        <Typography sx={{ fontSize: 14, textDecoration: "underline" }}>
          {trip.to.station}
        </Typography>
      </Box>

      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 1.5,
          mt: 2,
        }}
      >
        <Typography sx={{ color: "#666", fontSize: 14 }}>
          Train #{trip.trainNumber} ·{" "}
          {booking.classId === "business" ? "1st Class Seat" : "Economy Class Seat"} ·{" "}
          {count} passenger{count > 1 ? "s" : ""}
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Typography sx={{ fontSize: 18 }}>€{booking.totalPrice}</Typography>
          <Button
            variant="outlined"
            onClick={() => setOpen((o) => !o)}
            sx={{ color: "#111", borderColor: "#ddd" }}
          >
            {open ? "Hide details" : "Details"}
          </Button>
        </Box>
      </Box>

      <Collapse in={open} unmountOnExit>
        <Box sx={{ mt: 2, pt: 2, borderTop: "1px solid #eee" }}>
          <Typography fontWeight={600} sx={{ mb: 1 }}>
            Passengers
          </Typography>
          {booking.passengers.map((p, i) => (
            <Box
              key={i}
              sx={{
                display: "flex",
                justifyContent: "space-between",
                py: 0.5,
              }}
            >
              <Typography>
                {p.title} {p.firstName} {p.lastName}{" "}
                <span style={{ color: "#777" }}>
                  ({p.type === "adult" ? "Adult" : "Child"})
                </span>
              </Typography>
              <Typography>Seat {p.seatNumber}</Typography>
            </Box>
          ))}

          <Typography sx={{ mt: 1.5 }} color="text.secondary">
            E-tickets for: {booking.contactEmail || "-"}
          </Typography>
          {booking.seatPreference === "window" && (
            <Typography color="text.secondary">
              Preference: forward-facing seat near window
            </Typography>
          )}
        </Box>
      </Collapse>
    </Box>
  );
}

export default function MyTicketsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const bookedCode = searchParams.get("booked");

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("current");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace(`/login?next=${encodeURIComponent("/my-tickets")}`);
      return;
    }

    let cancelled = false;
    getJson("/api/bookings", token)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          router.replace(`/login?next=${encodeURIComponent("/my-tickets")}`);
          return;
        }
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const list = data ? data[tab] : [];

  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 8 }, minHeight: "60vh" }}>
      <Typography
        variant="h3"
        component="h1"
        sx={{ fontSize: { xs: 32, md: 44 }, mb: 3 }}
      >
        My tickets
      </Typography>

      {bookedCode && (
        <Alert severity="success" sx={{ mb: 3 }}>
          Booking confirmed! Your booking code is <b>{bookedCode}</b>.
        </Alert>
      )}

      <Tabs
        value={tab}
        onChange={(e, value) => setTab(value)}
        slotProps={{ indicator: { sx: { bgcolor: "#FFB000" } } }}
        sx={{ borderBottom: "1px solid #ddd", mb: 3 }}
      >
        <Tab
          value="current"
          label="Current"
          sx={{ "&.Mui-selected": { color: "#111" } }}
        />
        <Tab
          value="completed"
          label="Completed"
          sx={{ "&.Mui-selected": { color: "#111" } }}
        />
      </Tabs>

      {loading && (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress sx={{ color: "#FFB000" }} />
        </Box>
      )}

      {!loading && error && <Alert severity="error">{error}</Alert>}

      {!loading && !error && list.length === 0 && (
        <Typography sx={{ textAlign: "center", fontSize: 20, py: 4 }}>
          You can{" "}
          <Link href="/" style={{ color: "#FFB000", textDecoration: "none" }}>
            book a ticket
          </Link>
          . Your trip will appear here
        </Typography>
      )}

      {!loading &&
        !error &&
        list.map((booking) => (
          <TicketCard
            key={booking.id}
            booking={booking}
            highlight={booking.bookingCode === bookedCode}
          />
        ))}
    </Container>
  );
}
