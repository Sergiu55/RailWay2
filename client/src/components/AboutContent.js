"use client";

import Link from "next/link";
import { Box, Button, Container, Typography } from "@mui/material";

const AMBER = "#FFB000";

function Section({ title, children, last = false }) {
  return (
    <Box
      sx={{
        position: "relative",
        pl: { xs: 3, md: 6 },
        pb: last ? 0 : { xs: 6, md: 9 },
        borderLeft: last ? "none" : "1px solid #F3D88A",
        ml: 1,
        "&::before": {
          content: '""',
          position: "absolute",
          left: -6,
          top: 8,
          width: 11,
          height: 11,
          borderRadius: "50%",
          bgcolor: AMBER,
        },
      }}
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "300px 1fr" },
          gap: { xs: 2, md: 6 },
        }}
      >
        <Typography
          variant="h4"
          component="h2"
          sx={{
            fontWeight: 800,
            fontSize: { xs: 28, md: 34 },
            lineHeight: 1.15,
          }}
        >
          {title}
        </Typography>
        <Box sx={{ maxWidth: 720 }}>{children}</Box>
      </Box>
    </Box>
  );
}

const body = { fontSize: 17, lineHeight: 1.7, color: "#222" };

function Point({ title, children, divider = true }) {
  return (
    <Box
      sx={{
        pb: 3,
        mb: 3,
        borderBottom: divider ? "1px solid #E5E5E5" : "none",
      }}
    >
      <Typography sx={{ fontWeight: 700, fontSize: 18, mb: 1 }}>
        {title}
      </Typography>
      <Typography sx={body}>{children}</Typography>
    </Box>
  );
}

const cards = [
  {
    title: "Your account",
    text: "Create an account and log in with your username or email.",
  },
  {
    title: "Adults and children",
    text: "Add several passengers. Children travel at a lower fare.",
  },
  {
    title: "Seat preference",
    text: "Ask for a forward-facing seat near the window.",
  },
  {
    title: "My tickets",
    text: "See your current and completed trips in one place.",
  },
];

export default function AboutContent() {
  return (
    <>
      <Box sx={{ bgcolor: "#000", color: "#fff", py: { xs: 6, md: 9 } }}>
        <Container maxWidth="lg">
          <Typography
            variant="h2"
            component="h1"
            sx={{ fontSize: { xs: 36, md: 56 }, fontWeight: 400 }}
          >
            About RailWay
          </Typography>
        </Container>
      </Box>

      <Box sx={{ bgcolor: "#F7F7F7", py: { xs: 6, md: 10 } }}>
        <Container maxWidth="lg">
          <Section title="We're not a railway. That's the point.">
            <Typography sx={body}>
              RailWay is an independent booking service for train tickets. We
              don&apos;t own trains, we don&apos;t run stations, and we&apos;re
              not the official site of any rail company.
            </Typography>
            <Typography sx={{ ...body, mt: 2, color: "#666" }}>
              RailWay is a university course project. The routes, timetables
              and prices you see are sample data, so no real tickets are sold.
            </Typography>
          </Section>

          <Section title="Why we exist">
            <Typography sx={{ fontWeight: 700, fontSize: 18, mb: 1.5 }}>
              Trains are a great way to travel. Finding them across borders is
              harder than it should be.
            </Typography>
            <Typography sx={body}>
              Every country has its own site and its own rules. RailWay puts
              routes from Moldova, Romania, Ukraine, Bulgaria, Hungary and
              Austria in a single search, so you pick a route, a date and the
              number of passengers, and see the options in one place.
            </Typography>
          </Section>

          <Section title="What we do differently">
            <Point title="One search for many countries">
              Choose where you leave from and where you go. We list the
              departures for that day, so you can compare times and prices.
            </Point>
            <Point title="Know what you're paying for">
              Each train comes with two classes, Economy and 1st Class. You
              see the price per adult and per child, and the total for your
              whole group before you continue.
            </Point>
            <Point title="Your trips in one place" divider={false}>
              After you book, the trip appears in My tickets, with the booking
              code, the passengers and their seats.
            </Point>
          </Section>

          <Section title="Beyond the ticket" last>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                gap: 1.5,
                mb: 4,
              }}
            >
              {cards.map((card) => (
                <Box
                  key={card.title}
                  sx={{
                    bgcolor: "#F2F2F2",
                    border: "1px solid #D9D9D9",
                    borderRadius: 1,
                    p: 2.5,
                  }}
                >
                  <Typography sx={{ fontSize: 20, mb: 1 }}>
                    {card.title}
                  </Typography>
                  <Typography
                    sx={{ fontSize: 14, color: "#555", lineHeight: 1.5 }}
                  >
                    {card.text}
                  </Typography>
                </Box>
              ))}
            </Box>

            <Button
              component={Link}
              href="/"
              variant="contained"
              size="large"
              sx={{
                bgcolor: AMBER,
                color: "#fff",
                px: 5,
                boxShadow: "none",
                "&:hover": { bgcolor: "#E69D00", boxShadow: "none" },
              }}
            >
              Search trains
            </Button>
          </Section>
        </Container>
      </Box>
    </>
  );
}
