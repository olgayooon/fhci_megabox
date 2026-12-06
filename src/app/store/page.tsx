import PhoneFrame from "@/components/phone/PhoneFrame";
import BottomNav from "@/components/phone/BottomNav";
import StoreScreen from "@/components/screens/StoreScreen";

export default function StorePage() {
  return (
    <PhoneFrame footer={<BottomNav />}>
      <StoreScreen />
    </PhoneFrame>
  );
}
