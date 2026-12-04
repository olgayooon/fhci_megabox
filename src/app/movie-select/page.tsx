import PhoneFrame from "@/components/phone/PhoneFrame";
import MovieSelectScreen from "@/components/screens/MovieSelectScreen";

// Booking sub-flow screens (this one included) don't show the bottom tab
// bar in the Figma file — only the Home screen does.
export default function MovieSelectPage() {
  return (
    <PhoneFrame>
      <MovieSelectScreen />
    </PhoneFrame>
  );
}
