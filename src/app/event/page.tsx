import PhoneFrame from "@/components/phone/PhoneFrame";
import BottomNav from "@/components/phone/BottomNav";
import EventScreen from "@/components/screens/EventScreen";

export default function EventPage() {
  return (
    <PhoneFrame footer={<BottomNav />}>
      <EventScreen />
    </PhoneFrame>
  );
}
