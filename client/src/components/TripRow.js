"use client";
import { useState } from "react";
import { Box, Typography, Button, Collapse } from "@mui/material";
import WifiIcon from "@mui/icons-material/Wifi";
import PowerIcon from "@mui/icons-material/Power";
import CheckIcon from "@mui/icons-material/Check";

const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });

const formatDuration = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} h ${m} m` : `${m} m`;
};

const CLASS_INFO = {
  economy: { title: "Economy Class Seat", image: "/images/economy.jpg" },
  business: { title: "1st Class Seat", image: "/images/business.jpg" },
};

function ClassCard({ cls, selected, passengers, onSelect, onContinue }) {
  const info = CLASS_INFO[cls.id];

  return (
    <Box
      onClick={onSelect}
      sx={{
        flex: 1,
        borderRadius: 2,
        overflow: "hidden",
        cursor: "pointer",
        bgcolor: selected ? "#FFFAF0" : "#F4F4F4",
        border: "1px solid",
        borderColor: selected ? "#FFB000" : "transparent",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Box
        sx={{
          position: "relative",
          height: 170,
          bgcolor: "#3A3A3A",
          backgroundImage: `url('${info.image}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        {selected && (
          <Box
            sx={{
              position: "absolute",
              left: 8,
              bottom: 8,
              bgcolor: "#FFB000",
              color: "#fff",
              borderRadius: 1,
              px: 1.2,
              py: 0.4,
              fontSize: 13,
              display: "flex",
              alignItems: "center",
              gap: 0.5,
            }}
          >
            <CheckIcon sx={{ fontSize: 16 }} /> Selected
          </Box>
        )}
      </Box>

      <Box sx={{ p: 2, display: "flex", flexDirection: "column", flex: 1 }}>
        <Typography sx={{ fontSize: 19, mb: 1 }}>{info.title}</Typography>

        <Box sx={{ display: "flex", gap: 1, color: "#666", mb: 1.5 }}>
          <PowerIcon fontSize="small" />
          <WifiIcon fontSize="small" />
        </Box>

        <Typography sx={{ fontSize: 14, color: "#555", textAlign: "right" }}>
          per seat
        </Typography>
        <Box sx={{ display: "flex", justifyContent: "space-between" }}>
          <Typography sx={{ fontSize: 14 }}>Adult</Typography>
          <Typography sx={{ fontSize: 14 }}>€{cls.pricePerAdult}</Typography>
        </Box>
        <Box sx={{ display: "flex", justifyContent: "space-between" }}>
          <Typography sx={{ fontSize: 14 }}>Child</Typography>
          <Typography sx={{ fontSize: 14 }}>€{cls.pricePerChild}</Typography>
        </Box>

        <Typography sx={{ fontSize: 16, my: 2 }}>
          €{cls.total} for {passengers} passenger{passengers > 1 ? "s" : ""}
        </Typography>

        <Box sx={{ mt: "auto" }}>
          {selected ? (
            <Button
              fullWidth
              variant="contained"
              onClick={(e) => {
                e.stopPropagation();
                onContinue();
              }}
              sx={{
                bgcolor: "#FFB000",
                color: "#fff",
                py: 1.2,
                boxShadow: "none",
                "&:hover": { bgcolor: "#E69D00", boxShadow: "none" },
              }}
            >
              Continue to booking
            </Button>
          ) : (
            <Button
              fullWidth
              variant="outlined"
              onClick={(e) => {
                e.stopPropagation();
                onSelect();
              }}
              sx={{
                bgcolor: "#fff",
                color: "#111",
                borderColor: "#ddd",
                py: 1.2,
                "&:hover": { bgcolor: "#fafafa", borderColor: "#ccc" },
              }}
            >
              Select
            </Button>
          )}
        </Box>
      </Box>
    </Box>
  );
}

export default function TripRow({
  trip,
  priceClassId = "economy",
  expanded = false,
  onToggle,
  onContinue,
  passengers = 1,
}) {
  const [selectedClass, setSelectedClass] = useState("economy");
  const shown =
    trip.classes.find((c) => c.id === priceClassId) || trip.classes[0];

  return (
    <Box
      sx={{
        bgcolor: "#fff",
        borderRadius: 2,
        p: 2,
        mb: 1.5,
        boxShadow: "0 1px 3px rgba(0,0,0,.08)",
        border: "1px solid",
        borderColor: expanded ? "#FFB000" : "transparent",
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <Typography sx={{ fontSize: 22 }}>
          {formatTime(trip.departureTime)}
        </Typography>

        <Box sx={{ flex: 1, display: "flex", alignItems: "center", gap: 1 }}>
          <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "#FFB000" }} />
          <Box sx={{ flex: 1, height: "1px", bgcolor: "#FFB000" }} />
          <Typography sx={{ fontSize: 12, color: "#555", whiteSpace: "nowrap" }}>
            Direct {formatDuration(trip.durationMinutes)}
          </Typography>
          <Box sx={{ flex: 1, height: "1px", bgcolor: "#FFB000" }} />
          <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "#FFB000" }} />
        </Box>

        <Typography sx={{ fontSize: 22 }}>
          {formatTime(trip.arrivalTime)}
        </Typography>
      </Box>

      <Box sx={{ display: "flex", justifyContent: "space-between", mt: 0.5 }}>
        <Typography sx={{ textDecoration: "underline", fontSize: 14 }}>
          {trip.from.station}
        </Typography>
        <Typography sx={{ textDecoration: "underline", fontSize: 14 }}>
          {trip.to.station}
        </Typography>
      </Box>

      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          mt: 1.5,
          gap: 2,
        }}
      >
        <Typography sx={{ color: "#666", fontSize: 14 }}>
          High-speed train #{trip.trainNumber}
        </Typography>

        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Box sx={{ textAlign: "right" }}>
            <Typography sx={{ fontSize: 15 }}>
              From €{shown.pricePerAdult}
            </Typography>
            <Typography sx={{ fontSize: 13, color: "#666" }}>per person</Typography>
          </Box>
          <Button
            variant="contained"
            onClick={onToggle}
            sx={{
              bgcolor: expanded ? "#E69D00" : "#FFB000",
              color: "#fff",
              boxShadow: "none",
              "&:hover": { bgcolor: "#E69D00", boxShadow: "none" },
            }}
          >
            {expanded ? "Close" : "Select seats"}
          </Button>
        </Box>
      </Box>

      <Collapse in={expanded} unmountOnExit>
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            gap: 2,
            mt: 2,
          }}
        >
          {trip.classes.map((cls) => (
            <ClassCard
              key={cls.id}
              cls={cls}
              selected={selectedClass === cls.id}
              passengers={passengers}
              onSelect={() => setSelectedClass(cls.id)}
              onContinue={() => onContinue?.(selectedClass)}
            />
          ))}
        </Box>
      </Collapse>
    </Box>
  );
}
