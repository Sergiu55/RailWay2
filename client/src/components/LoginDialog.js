"use client";
import { useState, useEffect } from "react";
import {
  Dialog,
  IconButton,
  Box,
  Typography,
  TextField,
  Button,
  InputAdornment,
  Divider,
  Link as MuiLink,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import MailOutlineIcon from "@mui/icons-material/EmailOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import TrainIcon from "@mui/icons-material/Train";

const fieldSx = {
  bgcolor: "#F4F5F7",
  borderRadius: 3,
  "& fieldset": { border: "none" },
};

const yellowButtonSx = {
  bgcolor: "#FFB000",
  color: "#fff",
  boxShadow: "none",
  py: 1.4,
  "&:hover": { bgcolor: "#E69D00", boxShadow: "none" },
};

export default function LoginDialog({ open, onClose, initialMode = "login" }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [info, setInfo] = useState("");

  // La fiecare deschidere, setează modul cerut și curăță formularul
  useEffect(() => {
    if (!open) return;

    const frame = requestAnimationFrame(() => {
      setMode(initialMode);
      setErrors({});
      setInfo("");
      setUsername("");
      setEmail("");
      setPassword("");
      setShowPassword(false);
    });

    return () => cancelAnimationFrame(frame);
  }, [open, initialMode]);

  const isLogin = mode === "login";

  const switchMode = () => {
    setMode(isLogin ? "register" : "login");
    setErrors({});
    setInfo("");
  };

  const validate = () => {
    const nextErrors = {};

    if (isLogin) {
      if (!username.trim()) {
        nextErrors.username = "Enter your username or email";
      }
    } else {
      if (username.trim().length < 3) {
        nextErrors.username = "Username must be at least 3 characters";
      }
      if (!/^\S+@\S+\.\S+$/.test(email)) {
        nextErrors.email = "Enter a valid email";
      }
    }

    if (!password.trim()) {
      nextErrors.password = "Enter your password";
    } else if (password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters";
    }

    return nextErrors;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    console.log(isLogin ? "LOGIN" : "REGISTER", { username, email, password });
    setInfo("Backend login is not connected yet (next step).");
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            borderRadius: 3,
            overflow: "hidden",
            maxHeight: "90vh",
          },
        },
      }}
    >
      <Box sx={{ display: "flex", minHeight: 560 }}>
        <Box
          sx={{
            flex: 1,
            bgcolor: "#000000",
            p: 3,
            display: { xs: "none", sm: "flex" },
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            color: "#fff",
          }}
        >
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: "50%",
              bgcolor: "rgba(255,255,255,0.12)",
              display: "grid",
              placeItems: "center",
              mb: 2,
            }}
          >
            <TrainIcon sx={{ fontSize: 40 }} />
          </Box>
          <Typography variant="h5" fontWeight={700} mb={1}>
            RailWay
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.9, textAlign: "center" }}>
            Book your next journey with comfort and ease.
          </Typography>
        </Box>

        <Box sx={{ flex: 1.3, p: 3, position: "relative", bgcolor: "#F8FAFC" }}>
          <IconButton
            aria-label="close"
            onClick={onClose}
            sx={{ position: "absolute", top: 12, right: 12 }}
          >
            <CloseIcon />
          </IconButton>

          <Box component="form" onSubmit={handleSubmit} sx={{ pt: 5 }}>
            <Typography variant="h5" fontWeight={700} sx={{ mb: 1 }}>
              {isLogin ? "Log in to your account" : "Create your account"}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              {isLogin
                ? "Use your username or email and password."
                : "Choose a username and a password."}
            </Typography>

            <TextField
              fullWidth
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              error={Boolean(errors.username)}
              helperText={errors.username}
              placeholder={isLogin ? "Username or email" : "Username"}
              sx={{ ...fieldSx, mb: 2 }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <PersonOutlineIcon color="action" />
                    </InputAdornment>
                  ),
                },
              }}
            />

            {!isLogin && (
              <TextField
                fullWidth
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                error={Boolean(errors.email)}
                helperText={errors.email}
                placeholder="Email"
                sx={{ ...fieldSx, mb: 2 }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <MailOutlineIcon color="action" />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            )}

            <TextField
              fullWidth
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={Boolean(errors.password)}
              helperText={errors.password}
              placeholder="Password"
              sx={{ ...fieldSx, mb: 3 }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockOutlinedIcon color="action" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label="toggle password visibility"
                        onClick={() => setShowPassword((current) => !current)}
                        edge="end"
                        size="small"
                      >
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />

            <Button type="submit" fullWidth variant="contained" sx={yellowButtonSx}>
              {isLogin ? "Log in" : "Create account"}
            </Button>

            {info && (
              <Typography variant="body2" sx={{ mt: 2, color: "#1F2937", textAlign: "center" }}>
                {info}
              </Typography>
            )}

            <Box sx={{ display: "flex", alignItems: "center", gap: 2, my: 2.5 }}>
              <Box sx={{ flex: 1, height: 1, borderTop: "1px solid #D7DCE2" }} />
              <Typography variant="caption" color="text.secondary">
                or
              </Typography>
              <Box sx={{ flex: 1, height: 1, borderTop: "1px solid #D7DCE2" }} />
            </Box>

            <Button
              type="button"
              fullWidth
              variant="outlined"
              onClick={() => setInfo("Mail.ru login will be added later.")}
              sx={{ borderColor: "#ddd", color: "text.primary", py: 1.3 }}
            >
              Continue with Mail.ru
            </Button>

            <Typography variant="body2" align="center" sx={{ mt: 2.5, color: "text.secondary" }}>
              {isLogin ? "No account yet? " : "Already have an account? "}
              <MuiLink
                component="button"
                type="button"
                onClick={switchMode}
                sx={{ color: "#0F172A", fontWeight: 700, cursor: "pointer" }}
              >
                {isLogin ? "Register" : "Log in"}
              </MuiLink>
            </Typography>
          </Box>
        </Box>
      </Box>
    </Dialog>
  );
}
