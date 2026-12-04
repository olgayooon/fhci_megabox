import PhoneFrame from "@/components/phone/PhoneFrame";
import BottomNav from "@/components/phone/BottomNav";
import HomeScreen from "@/components/screens/HomeScreen";

export default function Home() {
  return (
    <PhoneFrame footer={<BottomNav />}>
      <HomeScreen />
    </PhoneFrame>
  );
}
