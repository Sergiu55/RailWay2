"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  Box,
  Typography,
  IconButton,
  Autocomplete,
  TextField,
  Button,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import SwapVertIcon from "@mui/icons-material/SwapVert";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import SearchIcon from "@mui/icons-material/Search";
import { cities } from "@/data/cities";

const fieldSx = {
  bgcolor: "#F4F5F7",
  borderRadius: 2,
  "& fieldset": { border: "none" },
};

function Counter({ label, hint, value, min, max, onChange }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        py: 1,
      }}
    >
      <Box>
        <Typography fontWeight={600}>{label}</Typography>
        <Typography variant="caption" color="text.secondary">
          {hint}
        </Typography>
      </Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <IconButton
          size="small"
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          sx={{ border: "1px solid #ddd" }}
        >
          <RemoveIcon fontSize="small" />
        </IconButton>
        <Typography sx={{ width: 24, textAlign: "center" }}>{value}</Typography>
        <IconButton
          size="small"
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          sx={{ border: "1px solid #ddd" }}
        >
          <AddIcon fontSize="small" />
        </IconButton>
      </Box>
    </Box>
  );
}

export default function EditSearchDialog({ open, onClose, initial }) {
  const router = useRouter();

  const [from, setFrom] = useState(null);
  const [to, setTo] = useState(null);
  const [date, setDate] = useState("");
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setFrom(initial.from || null);
      setTo(initial.to || null);
      setDate(initial.date || "");
      setAdults(initial.adults || 1);
      setChildren(initial.children || 0);
      setError("");
    }
  }, [open, initial]);

  const today = new Date().toISOString().slice(0, 10);
  const maxDate = new Date(Date.now() + 44 * 86400000)
    .toISOString()
    .slice(0, 10);

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const handleSearch = () => {
    if (!from || !to) {
      setError("Please choose a departure and an arrival city.");
      return;
    }
    if (from === to) {
      setError("Departure and arrival cities must be different.");
      return;
    }
    if (!date || date < today) {
      setError("Please choose a valid date.");
      return;
    }

    const params = new URLSearchParams({
      from,
      to,
      date,
      adults: String(adults),
      children: String(children),
    });
    router.push(`/search?${params.toString()}`);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{ paper: { sx: { borderRadius: 3 } } }}
    >
      <Box sx={{ p: 3 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            mb: 2,
          }}
        >
          <Typography variant="h6">Edit your search</Typography>
          <IconButton aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Box>

        <Autocomplete
          options={cities}
          value={from}
          onChange={(e, v) => setFrom(v)}
          renderInput={(params) => (
            <TextField {...params} placeholder="Departure city" sx={fieldSx} />
          )}
        />

        <Box sx={{ display: "flex", justifyContent: "center", my: 0.5 }}>
          <IconButton
            aria-label="Swap cities"
            onClick={swap}
            sx={{ border: "1px solid #e0e0e0" }}
          >
            <SwapVertIcon />
          </IconButton>
        </Box>

        <Autocomplete
          options={cities}
          value={to}
          onChange={(e, v) => setTo(v)}
          renderInput={(params) => (
            <TextField {...params} placeholder="Arrival city" sx={fieldSx} />
          )}
        />

        <TextField
          fullWidth
          type="date"
          label="Date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: { min: today, max: maxDate },
          }}
          sx={{ ...fieldSx, mt: 2 }}
        />

        <Box sx={{ mt: 2 }}>
          <Counter
            label="Adults"
            hint="12 years and older"
            value={adults}
            min={1}
            max={9}
            onChange={setAdults}
          />
          <Counter
            label="Children"
            hint="Under 12 years"
            value={children}
            min={0}
            max={9}
            onChange={setChildren}
          />
        </Box>

        {error && (
          <Typography variant="body2" sx={{ color: "error.main", mt: 1 }}>
            {error}
          </Typography>
        )}

        <Button
          fullWidth
          variant="contained"
          startIcon={<SearchIcon />}
          onClick={handleSearch}
          sx={{
            mt: 2,
            py: 1.4,
            bgcolor: "#FFB000",
            color: "#fff",
            boxShadow: "none",
            "&:hover": { bgcolor: "#E69D00", boxShadow: "none" },
          }}
        >
          Search
        </Button>
      </Box>
    </Dialog>
  );
}
