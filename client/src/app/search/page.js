import { Suspense } from "react";
import TimetableView from "@/components/TimetableView";

export const metadata = { title: "Timetable - RailWay" };

export default function SearchPage() {
  return (
    <Suspense fallback={null}>
      <TimetableView />
    </Suspense>
  );
}
