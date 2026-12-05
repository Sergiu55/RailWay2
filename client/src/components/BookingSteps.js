import Link from "next/link";
import { Box, Typography } from "@mui/material";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import TrainIcon from "@mui/icons-material/Train";

const steps = ["Search", "Timetable", "Passengers", "Payment"];

export default function BookingSteps({ active = 1 }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        flexWrap: "wrap",
        gap: { xs: 1.5, md: 3 },
      }}
    >
      <Box
        component={Link}
        href="/"
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          color: "#111",
          textDecoration: "none",
          mr: 1,
        }}
      >
        <TrainIcon sx={{ color: "#FFB000" }} />
        <Typography sx={{ fontWeight: 700, letterSpacing: 2 }}>
          RAILWAY
        </Typography>
      </Box>

      {steps.map((label, i) => {
        const color = i === active ? "#FFB000" : i < active ? "#111" : "#9E9E9E";
        return (
          <Box key={label} sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            {i === 0 ? (
              <Typography
                component={Link}
                href="/"
                sx={{ color, textDecoration: "none", fontSize: 15 }}
              >
                {label}
              </Typography>
            ) : (
              <Typography sx={{ color, fontSize: 15 }}>{label}</Typography>
            )}
            {i < steps.length - 1 && (
              <ChevronRightIcon sx={{ color, fontSize: 20 }} />
            )}
          </Box>
        );
      })}
    </Box>
  );
}
