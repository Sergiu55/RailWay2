import { Suspense } from "react";
import PassengersView from "@/components/PassengersView";

export const metadata = { title: "Passengers - RailWay" };

export default function PassengersPage() {
  return (
    <Suspense fallback={null}>
      <PassengersView />
    </Suspense>
  );
}
