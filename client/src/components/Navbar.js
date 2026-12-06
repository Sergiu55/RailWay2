"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AppBar,
  Toolbar,
  Box,
  Typography,
  Button,
  IconButton,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  Divider,
  Paper,
  Collapse,
} from "@mui/material";
import TrainIcon from "@mui/icons-material/Train";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import LoginIcon from "@mui/icons-material/Login";
import LogoutIcon from "@mui/icons-material/Logout";
import { europeCountries } from "@/data/europe";

const routeHref = (from, to) =>
  `/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

const whiteButtonSx = {
  bgcolor: "#fff",
  color: "#1F1F1F",
  boxShadow: "0 1px 3px rgba(0,0,0,.12)",
  "&:hover": { bgcolor: "#f5f5f5" },
};

export default function Navbar() {
  const router = useRouter();
  const [europeOpen, setEuropeOpen] = useState(false);
  const [activeSlug, setActiveSlug] = useState(europeCountries[0]?.slug || "");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileEuropeOpen, setMobileEuropeOpen] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      let savedUser;
      try {
        savedUser = localStorage.getItem("user");
      } catch (error) {
        console.error("Could not read the saved user session.", error);
        return;
      }

      if (!savedUser) return;

      try {
        const parsedUser = JSON.parse(savedUser);
        if (!parsedUser || typeof parsedUser.username !== "string") {
          console.warn("Ignoring invalid saved user data.");
          return;
        }
        setUser(parsedUser);
      } catch (error) {
        if (error instanceof SyntaxError) {
          console.warn("Ignoring malformed saved user data.");
          return;
        }
        console.error("Could not parse the saved user session.", error);
      }

    });

    return () => cancelAnimationFrame(frame);
  }, []);

  const activeCountry =
    europeCountries.find((country) => country.slug === activeSlug) || europeCountries[0];

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setDrawerOpen(false);
    router.push("/");
  };

  return (
    <>
      <AppBar
        position="sticky"
        sx={{
          background: "#000000",
          boxShadow: "0 2px 12px rgba(15, 23, 42, 0.18)",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <Toolbar sx={{ minHeight: { xs: 72, md: 88 }, px: { xs: 2, md: 3 } }}>
          <Box sx={{ display: "flex", alignItems: "center", flexGrow: 1, minWidth: 0 }}>
            <Link
              href="/"
              style={{
                display: "flex",
                alignItems: "center",
                color: "#fff",
                textDecoration: "none",
                marginRight: 24,
                minWidth: 0,
              }}
            >
              <Box
                sx={{
                  width: 34,
                  height: 34,
                  borderRadius: 2,
                  display: "grid",
                  placeItems: "center",
                  bgcolor: "rgba(255,255,255,0.12)",
                  mr: 1,
                }}
              >
                <TrainIcon fontSize="small" />
              </Box>
              <Typography
                variant="h6"
                component="div"
                sx={{
                  fontWeight: 800,
                  letterSpacing: 1.2,
                  whiteSpace: "nowrap",
                }}
              >
                RAILWAY
              </Typography>
            </Link>

            <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 1 }}>
              <Box sx={{ position: "relative" }}>
                <Button
                  color="inherit"
                  onClick={() => setEuropeOpen((open) => !open)}
                  endIcon={europeOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                  sx={{ fontWeight: 600, textTransform: "none", color: "#fff" }}
                >
                  Europe
                </Button>

                {europeOpen && (
                  <Paper
                    elevation={3}
                    sx={{
                      position: "absolute",
                      top: 54,
                      left: 0,
                      width: 740,
                      display: "flex",
                      borderRadius: 2,
                      overflow: "hidden",
                      border: "1px solid rgba(0,0,0,0.06)",
                    }}
                  >
                    <Box sx={{ width: 220, bgcolor: "#F8FAFC", borderRight: "1px solid #E2E8F0" }}>
                      {europeCountries.map((country) => (
                        <Button
                          key={country.slug}
                          fullWidth
                          onClick={() => setActiveSlug(country.slug)}
                          sx={{
                            justifyContent: "flex-start",
                            px: 2,
                            py: 1.5,
                            borderRadius: 0,
                            color: activeSlug === country.slug ? "primary.main" : "text.primary",
                            fontWeight: activeSlug === country.slug ? 700 : 500,
                            textTransform: "none",
                          }}
                        >
                          {country.name}
                        </Button>
                      ))}
                    </Box>

                    <Box sx={{ flex: 1, p: 2, bgcolor: "#fff" }}>
                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          {activeCountry.name}
                        </Typography>
                        <Button
                          component={Link}
                          href={`/country/${activeCountry.slug}`}
                          sx={{ textTransform: "none", fontWeight: 600 }}
                        >
                          All {activeCountry.name} Trains
                        </Button>
                      </Box>

                      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
                        {activeCountry.routes.map(([from, to], index) => (
                          <Button
                            key={`${from}-${to}-${index}`}
                            component={Link}
                            href={routeHref(from, to)}
                            onClick={() => setEuropeOpen(false)}
                            sx={{
                              justifyContent: "space-between",
                              textTransform: "none",
                              color: "text.primary",
                              border: "1px solid #E2E8F0",
                              borderRadius: 1.5,
                              px: 1.5,
                              py: 1,
                              "&:hover": { borderColor: "primary.main", color: "primary.dark" },
                            }}
                            endIcon={<ArrowForwardIcon fontSize="small" />}
                          >
                            {from} to {to}
                          </Button>
                        ))}
                      </Box>
                    </Box>
                  </Paper>
                )}
              </Box>

              <Button
                component={Link}
                href="/about"
                color="inherit"
                sx={{ fontWeight: 600, textTransform: "none", color: "#fff" }}
              >
                About
              </Button>
            </Box>
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Button
              component={Link}
              href="/my-tickets"
              sx={{
                bgcolor: "#fff",
                color: "#111",
                boxShadow: "none",
                "&:hover": { bgcolor: "#f0f0f0", boxShadow: "none" },
              }}
            >
              My tickets
            </Button>
            {user ? (
              <>
                <Typography
                  sx={{ color: "#fff", display: { xs: "none", md: "block" }, mr: 1 }}
                >
                  Hello, <b>{user.username}</b>
                </Typography>
                <Button
                  onClick={logout}
                  startIcon={<LogoutIcon />}
                  sx={{
                    display: { xs: "none", md: "inline-flex" },
                    bgcolor: "#FFB000",
                    color: "#fff",
                    boxShadow: "none",
                    "&:hover": { bgcolor: "#E69D00", boxShadow: "none" },
                  }}
                >
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Button
                  component={Link}
                  href="/login"
                  variant="contained"
                  color="primary"
                  startIcon={<LoginIcon />}
                  sx={{
                    display: { xs: "none", md: "inline-flex" },
                    textTransform: "none",
                    bgcolor: "#FFB000",
                    color: "#fff",
                    boxShadow: "none",
                    "&:hover": { bgcolor: "#E69D00", boxShadow: "none" },
                    fontWeight: 700,
                    borderRadius: 999,
                    px: 2,
                  }}
                >
                  Login
                </Button>

                <Button
                  component={Link}
                  href="/register"
                  variant="contained"
                  sx={{
                    bgcolor: "#FFB000",
                    color: "#fff",
                    boxShadow: "none",
                    "&:hover": { bgcolor: "#E69D00", boxShadow: "none" },
                    display: { xs: "none", md: "inline-flex" },
                    borderRadius: 999,
                    textTransform: "none",
                  }}
                >
                  Sign up
                </Button>
              </>
            )}

            <IconButton
              color="inherit"
              onClick={() => setDrawerOpen(true)}
              sx={{ display: { xs: "flex", md: "none" } }}
            >
              <MenuIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <Drawer anchor="right" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box sx={{ width: 280, minHeight: "100%", bgcolor: "#fff" }}>
          <Box sx={{ p: 2, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Typography fontWeight={700}>Menu</Typography>
            <IconButton onClick={() => setDrawerOpen(false)}>
              <CloseIcon />
            </IconButton>
          </Box>
          <Divider />
          <List>
            <ListItemButton onClick={() => setMobileEuropeOpen((open) => !open)}>
              <ListItemText primary="Europe" />
              {mobileEuropeOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </ListItemButton>

            <Collapse in={mobileEuropeOpen} timeout="auto" unmountOnExit>
              <List disablePadding>
                {europeCountries.map((country) => (
                  <ListItemButton
                    key={country.slug}
                    onClick={() => setActiveSlug(country.slug)}
                    sx={{ pl: 4 }}
                  >
                    <ListItemText primary={country.name} />
                  </ListItemButton>
                ))}
              </List>
            </Collapse>

            <ListItemButton component={Link} href="/about" onClick={() => setDrawerOpen(false)}>
              <ListItemText primary="About" />
            </ListItemButton>

            <ListItemButton
              component={Link}
              href="/my-tickets"
              onClick={() => setDrawerOpen(false)}
            >
              <ListItemText primary="My tickets" />
            </ListItemButton>

            {user ? (
              <ListItemButton onClick={logout}>
                <ListItemText primary={`Logout (${user.username})`} />
              </ListItemButton>
            ) : (
              <>
                <ListItemButton
                  component={Link}
                  href="/login"
                  onClick={() => setDrawerOpen(false)}
                >
                  <ListItemText primary="Login" />
                </ListItemButton>
                <ListItemButton
                  component={Link}
                  href="/register"
                  onClick={() => setDrawerOpen(false)}
                >
                  <ListItemText primary="Sign up" />
                </ListItemButton>
              </>
            )}
          </List>
        </Box>
      </Drawer>

    </>
  );
}
