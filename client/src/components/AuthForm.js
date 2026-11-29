"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from "@mui/material";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import TrainIcon from "@mui/icons-material/Train";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import { postJson } from "@/lib/api";

const fieldSx = {
  bgcolor: "#F4F5F7",
  borderRadius: 3,
  "& fieldset": { border: "none" },
};

export default function AuthForm({ mode }) {
  const isLogin = mode === "login";
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const nextErrors = {};

    if (isLogin) {
      if (!username.trim()) nextErrors.username = "Enter your username or email";
    } else {
      if (username.trim().length < 3) nextErrors.username = "At least 3 characters";
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
        nextErrors.email = "Enter a valid email";
      }
    }

    if (password.length < 6) nextErrors.password = "At least 6 characters";
    return nextErrors;
  };

  const saveSession = (data) => {
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");

    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    try {
      if (isLogin) {
        const data = await postJson("/api/auth/login", {
          identifier: username.trim(),
          password,
        });
        saveSession(data);
      } else {
        const normalizedUsername = username.trim();
        await postJson("/api/auth/register", {
          username: normalizedUsername,
          email: email.trim(),
          password,
        });
        const data = await postJson("/api/auth/login", {
          identifier: normalizedUsername,
          password,
        });
        saveSession(data);
      }
      router.push("/");
    } catch (error) {
      if (error instanceof TypeError) {
        setServerError("Cannot reach the server. Is the backend running?");
      } else {
        setServerError(error instanceof Error ? error.message : "Something went wrong");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "calc(100vh - 68px)",
        bgcolor: "#F4F5F7",
        p: 2,
      }}
    >
      <Box
        sx={{
          display: "flex",
          width: "100%",
          maxWidth: 900,
          minHeight: 520,
          bgcolor: "#fff",
          borderRadius: 4,
          overflow: "hidden",
          boxShadow: "0 10px 40px rgba(0,0,0,.12)",
        }}
      >
        <Box
          sx={{
            display: { xs: "none", md: "flex" },
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            width: "38%",
            bgcolor: "#000",
            color: "#fff",
            p: 3,
          }}
        >
          <Box
            sx={{
              width: 100,
              height: 100,
              borderRadius: "50%",
              bgcolor: "#1F1F1F",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              mb: 2,
            }}
          >
            <TrainIcon sx={{ fontSize: 52 }} />
          </Box>
          <Typography variant="h5">RailWay</Typography>
          <Typography variant="body2" sx={{ mt: 1, opacity: 0.85 }}>
            Book your next journey with comfort and ease.
          </Typography>
        </Box>

        <Box
          component="form"
          onSubmit={handleSubmit}
          noValidate
          sx={{ flex: 1, p: { xs: 3, md: 5 } }}
        >
          <Typography variant="h5" sx={{ mb: 0.5 }}>
            {isLogin ? "Log in to your account" : "Create your account"}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {isLogin
              ? "Use your username or email and password."
              : "Choose a username and a password."}
          </Typography>

          {serverError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {serverError}
            </Alert>
          )}

          <TextField
            fullWidth
            placeholder={isLogin ? "Username or email" : "Username"}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            error={Boolean(errors.username)}
            helperText={errors.username}
            sx={{ ...fieldSx, mb: 2 }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonOutlinedIcon />
                  </InputAdornment>
                ),
              },
            }}
          />

          {!isLogin && (
            <TextField
              fullWidth
              type="email"
              placeholder="Email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={Boolean(errors.email)}
              helperText={errors.email}
              sx={{ ...fieldSx, mb: 2 }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <EmailOutlinedIcon />
                    </InputAdornment>
                  ),
                },
              }}
            />
          )}

          <TextField
            fullWidth
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={Boolean(errors.password)}
            helperText={errors.password}
            sx={{ ...fieldSx, mb: 3 }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <LockOutlinedIcon />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      type="button"
                      aria-label="Show or hide password"
                      onClick={() => setShowPassword((visible) => !visible)}
                      edge="end"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          <Button
            type="submit"
            variant="contained"
            fullWidth
            size="large"
            disabled={loading}
            sx={{
              bgcolor: "#FFB000",
              color: "#fff",
              boxShadow: "none",
              py: 1.4,
              "&:hover": { bgcolor: "#E69D00", boxShadow: "none" },
            }}
          >
            {loading ? "Please wait..." : isLogin ? "Log in" : "Create account"}
          </Button>

          <Typography variant="body2" sx={{ mt: 3, textAlign: "center" }}>
            {isLogin ? "No account yet? " : "Already have an account? "}
            <Link href={isLogin ? "/register" : "/login"}>
              {isLogin ? "Register" : "Log in"}
            </Link>
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
