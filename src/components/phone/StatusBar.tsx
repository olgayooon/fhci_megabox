/**
 * iOS-style status bar (clock, signal, wifi, battery) reused at the top of
 * every screen. `dark` controls the background a screen places it over:
 * `true` for a dark/colored header (white icons), `false` for a light
 * header (black icons) — matches the two variants seen across the Figma
 * screens (Home uses light, Movie select uses dark/purple).
 */
export default function StatusBar({
  time = "11:33",
  dark = false,
}: {
  time?: string;
  dark?: boolean;
}) {
  const iconColor = dark ? "white" : "black";
  const dim = dark ? "text-white/30" : "text-black/30";
  const solid = dark ? "bg-white" : "bg-black";
  const dimBg = dark ? "bg-white/30" : "bg-black/30";
  const textColor = dark ? "text-white" : "text-black";
  const barMuted = dark ? "bg-[#9a9a9a]" : "bg-[#9a9a9a]";

  return (
    <div className="absolute left-0 top-0 h-[47px] w-[390px]" data-name="Status Bar">
      <p className={`absolute left-[43.47px] top-[15.67px] whitespace-nowrap text-[17.727px] font-bold ${textColor}`}>
        {time}
      </p>

      {/* Signal bars */}
      <div className={`absolute left-[285.32px] top-[26.59px] h-[5.909px] w-[4.221px] rounded-[0.844px] ${solid}`} />
      <div className={`absolute left-[291.66px] top-[23.21px] h-[9.286px] w-[4.221px] rounded-[0.844px] ${solid}`} />
      <div className={`absolute left-[297.99px] top-[19.84px] h-[12.662px] w-[4.221px] rounded-[0.844px] ${dimBg}`} />
      <div className={`absolute left-[304.32px] top-[16.46px] h-[16.039px] w-[4.221px] rounded-[0.844px] ${dimBg}`} />

      {/* Wifi arcs */}
      <svg className={`absolute left-[309px] top-[20px] ${dim}`} width="20" height="12" viewBox="0 0 20 12" fill="none">
        <path d="M1 10.5 L3 8.3 L5.4 6.9 L8 6.3 L10.7 6.1 L13.4 6.3 L16 6.9 L18.4 8.3 L20.4 10.5" stroke={iconColor} strokeOpacity="1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <svg className="absolute left-[315px] top-[24.5px]" width="12" height="6" viewBox="0 0 12 6" fill="none">
        <path d="M1 5 L2.3 3.7 L4 2.9 L6 2.6 L8 2.9 L9.7 3.7 L11 5" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <svg className="absolute left-[318px] top-[28.5px]" width="6" height="3" viewBox="0 0 6 3" fill="none">
        <path d="M1 2.3 L1.7 1.7 L2.4 1.3 L3.2 1.1 L4 1.1 L4.9 1.3 L5.6 1.7 L6.3 2.3" stroke={iconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <svg className="absolute left-[318.88px] top-[30.18px]" width="4" height="4" viewBox="0 0 4 4" fill="none">
        <circle cx="1.9" cy="1.9" r="1.9" fill={iconColor} />
      </svg>

      {/* Battery */}
      <div className="absolute left-[336.4px] top-[19.42px] h-[13.506px] w-[25.325px] rounded-[5.909px] bg-[#34c759]" />
      <p className="absolute left-[349.06px] top-[19.17px] -translate-x-1/2 whitespace-nowrap text-center text-[11.818px] font-bold text-black">
        25
      </p>
      <div className={`absolute left-[362.99px] top-[23.21px] h-[5.909px] w-[1.688px] rounded-[0.844px] ${barMuted}`} />
    </div>
  );
}
