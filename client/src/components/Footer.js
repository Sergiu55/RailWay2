import Link from "next/link";
import { Box, Container, Typography } from "@mui/material";

const footerLinkSx = {
  color: "#9E9E9E",
  fontSize: 13,
  textDecoration: "none",
  "&:hover": { color: "#fff" },
};

export default function Footer() {
  return (
    <Box component="footer" sx={{ bgcolor: "#0D0D0D", color: "#fff" }}>
      <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 2.5 } }}>
        <Box
          sx={{
            borderBottom: "1px solid rgba(255,255,255,0.08)",
            py: { xs: 3, md: 4 },
          }}
        >
          <Typography
            sx={{
              color: "#fff",
              fontWeight: 600,
              lineHeight: 1.4,
              width: "100%",
              textAlign: "left",
              fontSize: { xs: 18, sm: 20 },
            }}
          >
            Plan every step of your train journey across Europe. Booking a trip has
            never been this simple!
          </Typography>
        </Box>

        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 3,
            py: { xs: 3, md: 4 },
            flexWrap: "wrap",
          }}
        >
          <Box sx={{ flex: 1, minWidth: 260 }}>
            <Typography sx={{ color: "#fff", fontWeight: 700, fontSize: 14 }}>
              RailWay ®
            </Typography>
            <Typography sx={{ color: "#9E9E9E", mt: 0.5, fontSize: 12 }}>
              All Rights Reserved © {new Date().getFullYear()}
            </Typography>
            <Typography
              sx={{
                color: "#9E9E9E",
                mt: 1.75,
                maxWidth: 450,
                fontSize: 12.5,
                lineHeight: 1.6,
              }}
            >
              RailWay is an online service for booking train tickets. It does not
              own or operate the trains.
            </Typography>
          </Box>

          <Box
            sx={{
              display: "grid",
              gap: 1,
              alignItems: "flex-start",
              minWidth: 200,
            }}
          >
            <Link href="/support" style={footerLinkSx}>
              Customer support
            </Link>
            <Link href="/terms" style={footerLinkSx}>
              Terms and conditions
            </Link>
            <Link href="/privacy" style={footerLinkSx}>
              Privacy policy
            </Link>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
