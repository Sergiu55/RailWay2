"use client";
import { useEffect, useState } from "react";
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  Checkbox,
  FormControlLabel,
  Slider,
  Button,
  Divider,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import CloseIcon from "@mui/icons-material/Close";

const fmtDuration = (m) => {
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h > 0 ? `${h} h ${r} m` : `${r} m`;
};

const sliderSx = {
  color: "#F5B041",
  "& .MuiSlider-thumb": { bgcolor: "#fff", border: "1px solid #ddd" },
};

const CLASS_LABELS = {
  economy: "Economy Class Seat",
  business: "1st Class Seat",
};

function Section({ title, children }) {
  return (
    <>
      <Box sx={{ py: 2 }}>
        <Typography sx={{ fontSize: 17, mb: 1 }}>{title}</Typography>
        {children}
      </Box>
      <Divider sx={{ borderStyle: "dashed" }} />
    </>
  );
}

export default function FiltersDrawer({
  open,
  onClose,
  bounds,
  filters,
  defaultFilters,
  onApply,
}) {
  const [draft, setDraft] = useState(filters);

  useEffect(() => {
    if (open) setDraft(filters);
  }, [open, filters]);

  if (!bounds) return null;

  const toggle = (key, value) =>
    setDraft((d) => ({
      ...d,
      [key]: d[key].includes(value)
        ? d[key].filter((v) => v !== value)
        : [...d[key], value],
    }));

  const duration = draft.duration ?? bounds.duration;
  const price = draft.price ?? bounds.price;

  const save = () => {
    const same = (a, b) => a && a[0] === b[0] && a[1] === b[1];
    onApply({
      ...draft,
      duration: same(draft.duration, bounds.duration) ? null : draft.duration,
      price: same(draft.price, bounds.price) ? null : draft.price,
    });
    onClose();
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{ paper: { sx: { width: { xs: "100%", sm: 380 } } } }}
    >
      <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: 3,
            pt: 3,
            pb: 1,
          }}
        >
          <Typography variant="h5">Filters</Typography>
          <Box>
            <IconButton
              aria-label="Reset filters"
              onClick={() => setDraft(defaultFilters)}
            >
              <RefreshIcon />
            </IconButton>
            <IconButton aria-label="Close" onClick={onClose}>
              <CloseIcon />
            </IconButton>
          </Box>
        </Box>

        <Box sx={{ flex: 1, overflowY: "auto", px: 3 }}>
          <Section title="Departure station">
            {bounds.depStations.map((s) => (
              <FormControlLabel
                key={s}
                control={
                  <Checkbox
                    checked={draft.dep.includes(s)}
                    onChange={() => toggle("dep", s)}
                  />
                }
                label={s}
                sx={{ display: "flex" }}
              />
            ))}
          </Section>

          <Section title="Arrival station">
            {bounds.arrStations.map((s) => (
              <FormControlLabel
                key={s}
                control={
                  <Checkbox
                    checked={draft.arr.includes(s)}
                    onChange={() => toggle("arr", s)}
                  />
                }
                label={s}
                sx={{ display: "flex" }}
              />
            ))}
          </Section>

          <Section title="Travel time">
            <Box sx={{ display: "flex", justifyContent: "space-between" }}>
              <Typography variant="body2">{fmtDuration(duration[0])}</Typography>
              <Typography variant="body2">{fmtDuration(duration[1])}</Typography>
            </Box>
            <Slider
              value={duration}
              min={bounds.duration[0]}
              max={bounds.duration[1]}
              disabled={bounds.duration[0] === bounds.duration[1]}
              onChange={(e, v) => setDraft((d) => ({ ...d, duration: v }))}
              sx={sliderSx}
            />
          </Section>

          <Section title="Price (per adult)">
            <Box sx={{ display: "flex", justifyContent: "space-between" }}>
              <Typography variant="body2">€{price[0]}</Typography>
              <Typography variant="body2">€{price[1]}</Typography>
            </Box>
            <Slider
              value={price}
              min={bounds.price[0]}
              max={bounds.price[1]}
              disabled={bounds.price[0] === bounds.price[1]}
              onChange={(e, v) => setDraft((d) => ({ ...d, price: v }))}
              sx={sliderSx}
            />
          </Section>

          <Section title="Travel class">
            {["economy", "business"].map((id) => (
              <Box
                key={id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={draft.classes.includes(id)}
                      onChange={() => toggle("classes", id)}
                    />
                  }
                  label={CLASS_LABELS[id]}
                />
                <Typography>€{bounds.classMin[id]}</Typography>
              </Box>
            ))}
          </Section>
        </Box>

        <Box sx={{ p: 3, bgcolor: "#F7F7F7" }}>
          <Button
            fullWidth
            variant="contained"
            onClick={save}
            sx={{
              bgcolor: "#FFB000",
              color: "#fff",
              py: 1.4,
              boxShadow: "none",
              "&:hover": { bgcolor: "#E69D00", boxShadow: "none" },
            }}
          >
            Save
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
}
