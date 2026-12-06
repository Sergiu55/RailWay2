"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  MenuItem,
  Radio,
  TextField,
  Typography,
} from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import BookingSteps from "./BookingSteps";
import { getJson, postJson } from "@/lib/api";

const NAME_RE = /^[\p{L}][\p{L}\s'-]*$/u;
const EMAIL_RE = /^\S+@\S+\.\S+$/;
const TITLES = ["Mr", "Mrs", "Miss"];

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

const fieldSx = {
  bgcolor: "#fff",
  borderRadius: 1,
};

const PREFERENCES = [
  { id: "window", label: "Forward-facing seat near window" },
  { id: "none", label: "No preferences" },
];

export default function PassengersView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tripId = searchParams.get("tripId");
  const classId = searchParams.get("classId");
  const adults = Number(searchParams.get("adults") || 1);
  const children = Number(searchParams.get("children") || 0);

  const [token, setToken] = useState(null);
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [passengers, setPassengers] = useState(() => [
    ...Array.from({ length: adults }, () => ({
      type: "adult",
      title: "",
      firstName: "",
      lastName: "",
    })),
    ...Array.from({ length: children }, () => ({
      type: "child",
      title: "",
      firstName: "",
      lastName: "",
    })),
  ]);
  const [email, setEmail] = useState("");
  const [seatPreference, setSeatPreference] = useState("none");
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const goToLogin = () => {
    const here = window.location.pathname + window.location.search;
    router.replace(`/login?next=${encodeURIComponent(here)}`);
  };

  useEffect(() => {
    const saved = localStorage.getItem("token");
    if (!saved) {
      goToLogin();
      return;
    }
    // Keep browser storage access after hydration to avoid server/client markup mismatches.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(saved);
    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      if (user?.email) setEmail(user.email);
    } catch {
      // If stored user data is invalid, leave the email field blank.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!token) return;
    if (!tripId || !classId) return;

    let cancelled = false;
    getJson(`/api/trips/${tripId}?adults=${adults}&children=${children}`)
      .then((data) => {
        if (!cancelled) setTrip(data.trip);
      })
      .catch((err) => {
        if (cancelled) return;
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
  }, [token, tripId, classId, adults, children]);

  const missingTripData = token && (!tripId || !classId);
  const cls = trip?.classes.find((c) => c.id === classId);

  const update = (index, key, value) => {
    setPassengers((list) =>
      list.map((p, i) => (i === index ? { ...p, [key]: value } : p))
    );
  };

  const validate = () => {
    const errors = {};
    passengers.forEach((p, i) => {
      if (!TITLES.includes(p.title)) errors[`${i}-title`] = "Choose a title";
      const first = p.firstName.trim();
      const last = p.lastName.trim();
      if (!first || !NAME_RE.test(first)) {
        errors[`${i}-firstName`] = "Enter a valid first name";
      }
      if (!last || !NAME_RE.test(last)) {
        errors[`${i}-lastName`] = "Enter a valid last name";
      }
    });
    if (!EMAIL_RE.test(email.trim())) errors.email = "Enter a valid email";
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const data = await postJson(
        "/api/bookings",
        {
          tripId: Number(tripId),
          classId,
          contactEmail: email.trim(),
          seatPreference,
          passengers,
        },
        token
      );
      router.push(`/my-tickets?booked=${data.booking.bookingCode}`);
    } catch (err) {
      if (err.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        goToLogin();
        return;
      }
      setServerError(
        err instanceof TypeError
          ? "Cannot reach the server. Is the backend running?"
          : err.message
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      noValidate
      sx={{
        minHeight: "100vh",
        bgcolor: "#F7F7F7",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Box sx={{ px: { xs: 2, md: 5 }, py: 2.5 }}>
        <BookingSteps active={2} />
      </Box>

      {(!token || loading) && !error && !missingTripData && (
        <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
          <CircularProgress sx={{ color: "#FFB000" }} />
        </Box>
      )}

      {(error || missingTripData) && (
        <Box sx={{ px: { xs: 2, md: 5 } }}>
          <Alert severity="error">
            {error || "Missing train data. Please choose a train again."}
          </Alert>
        </Box>
      )}

      {trip && cls && (
        <>
          <Box
            sx={{
              flex: 1,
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
                  mb: 2,
                }}
              >
                <Typography>{formatDate(trip.departureTime)}</Typography>
                <Typography
                  sx={{ display: "flex", alignItems: "center", gap: 1 }}
                >
                  {trip.from.city} <ArrowForwardIcon sx={{ fontSize: 18 }} />{" "}
                  {trip.to.city}
                </Typography>
                <Typography color="text.secondary">
                  {adults + children} passenger{adults + children > 1 ? "s" : ""}
                </Typography>
              </Box>

              <Box sx={{ bgcolor: "#fff", borderRadius: 2, p: 2.5 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <Typography sx={{ fontSize: 22 }}>
                    {formatTime(trip.departureTime)}
                  </Typography>
                  <Box
                    sx={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                    }}
                  >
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

                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    mt: 0.5,
                  }}
                >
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
                    mt: 2,
                    gap: 1,
                    flexWrap: "wrap",
                  }}
                >
                  <Typography sx={{ color: "#666", fontSize: 14 }}>
                    High-speed train #{trip.trainNumber}
                  </Typography>
                  <Box
                    sx={{
                      bgcolor: "#F0F0F0",
                      borderRadius: 1,
                      px: 1.5,
                      py: 0.5,
                      fontSize: 13,
                    }}
                  >
                    {cls.id === "business"
                      ? "1st Class Seat"
                      : "Economy Class Seat"}
                  </Box>
                </Box>
              </Box>

              <Typography variant="h5" sx={{ mt: 4, mb: 2 }}>
                How do you like to travel?
              </Typography>

              {PREFERENCES.map((opt) => {
                const selected = seatPreference === opt.id;
                return (
                  <Box
                    key={opt.id}
                    onClick={() => setSeatPreference(opt.id)}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      cursor: "pointer",
                      borderRadius: 2,
                      px: 2,
                      py: 1.5,
                      mb: 1.5,
                      bgcolor: selected ? "#FBF1DA" : "#fff",
                      border: "1px solid",
                      borderColor: selected ? "#F0D9A0" : "#E5E5E5",
                    }}
                  >
                    <Typography>{opt.label}</Typography>
                    <Radio
                      checked={selected}
                      onChange={() => setSeatPreference(opt.id)}
                      sx={{ "&.Mui-checked": { color: "#FFB000" } }}
                    />
                  </Box>
                );
              })}
              <Typography variant="caption" color="text.secondary">
                Your preference is saved with the booking. It isn&apos;t a
                guaranteed seat.
              </Typography>
            </Box>

            <Box sx={{ bgcolor: "#EFEFEF", px: { xs: 2, md: 4 }, py: 3 }}>
              {passengers.map((p, i) => (
                <Box key={i} sx={{ mb: 3 }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "baseline",
                      gap: 1.5,
                      mb: 1.5,
                    }}
                  >
                    <Typography variant="h6">Passenger {i + 1}</Typography>
                    <Typography color="text.secondary">
                      {p.type === "adult" ? "Adult" : "Child"}
                    </Typography>
                  </Box>

                  <Box sx={{ bgcolor: "#fff", borderRadius: 2, p: 2 }}>
                    <Typography variant="caption" color="text.secondary">
                      Name as in passport
                    </Typography>
                    <Box
                      sx={{
                        display: "flex",
                        gap: 2,
                        flexDirection: { xs: "column", sm: "row" },
                        mt: 1,
                      }}
                    >
                      <TextField
                        fullWidth
                        label="First name"
                        value={p.firstName}
                        onChange={(e) => update(i, "firstName", e.target.value)}
                        error={Boolean(fieldErrors[`${i}-firstName`])}
                        helperText={fieldErrors[`${i}-firstName`]}
                        sx={fieldSx}
                      />
                      <TextField
                        fullWidth
                        label="Last name"
                        value={p.lastName}
                        onChange={(e) => update(i, "lastName", e.target.value)}
                        error={Boolean(fieldErrors[`${i}-lastName`])}
                        helperText={fieldErrors[`${i}-lastName`]}
                        sx={fieldSx}
                      />
                    </Box>
                    <TextField
                      select
                      fullWidth
                      label="Title"
                      value={p.title}
                      onChange={(e) => update(i, "title", e.target.value)}
                      error={Boolean(fieldErrors[`${i}-title`])}
                      helperText={fieldErrors[`${i}-title`]}
                      sx={{ ...fieldSx, mt: 2 }}
                    >
                      {TITLES.map((title) => (
                        <MenuItem key={title} value={title}>
                          {title}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Box>
                </Box>
              ))}

              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                  bgcolor: "#fff",
                  borderRadius: 2,
                  p: 2,
                  mb: 1.5,
                }}
              >
                <InfoOutlinedIcon />
                <Typography>We&apos;ll send your e-tickets here</Typography>
              </Box>
              <Box sx={{ bgcolor: "#fff", borderRadius: 2, p: 2 }}>
                <TextField
                  fullWidth
                  type="email"
                  label="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={Boolean(fieldErrors.email)}
                  helperText={fieldErrors.email}
                  sx={fieldSx}
                />
              </Box>

              {serverError && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {serverError}
                </Alert>
              )}
            </Box>
          </Box>

          <Box
            sx={{
              position: "sticky",
              bottom: 0,
              bgcolor: "#F7F7F7",
              borderTop: "1px solid #E5E5E5",
              px: { xs: 2, md: 5 },
              py: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
              flexWrap: "wrap",
            }}
          >
            <Box>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 1.5,
                  flexWrap: "wrap",
                }}
              >
                <Typography>
                  Total amount{" "}
                  <span style={{ fontSize: 26, marginLeft: 6 }}>
                    €{cls.total}
                  </span>
                </Typography>
                <Typography
                  sx={{ fontSize: 13, textDecoration: "underline", color: "#555" }}
                >
                  Includes all taxes and fees
                </Typography>
              </Box>
              <Typography
                sx={{
                  fontSize: 13,
                  color: "#555",
                  mt: 0.5,
                  display: "flex",
                  alignItems: "center",
                  gap: 0.5,
                }}
              >
                Your personal information is encrypted
                <LockOutlinedIcon sx={{ fontSize: 14 }} />
              </Typography>
            </Box>

            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={submitting}
              endIcon={<ArrowForwardIcon />}
              sx={{
                bgcolor: "#FFB000",
                color: "#fff",
                px: 6,
                py: 1.6,
                boxShadow: "none",
                "&:hover": { bgcolor: "#E69D00", boxShadow: "none" },
              }}
            >
              {submitting ? "Please wait..." : "Continue"}
            </Button>
          </Box>
        </>
      )}
    </Box>
  );
}
