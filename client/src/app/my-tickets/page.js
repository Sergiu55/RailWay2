import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MyTicketsView from "@/components/MyTicketsView";

export const metadata = { title: "My tickets - RailWay" };

export default function MyTicketsPage() {
  return (
    <>
      <Navbar />
      <Suspense fallback={null}>
        <MyTicketsView />
      </Suspense>
      <Footer />
    </>
  );
}
