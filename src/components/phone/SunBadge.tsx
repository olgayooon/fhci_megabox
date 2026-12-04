/** Small "조조"(early-morning showtime) sun icon used next to the first time slot of a day. */
export default function SunBadge({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      width="10"
      height="10"
      viewBox="0 0 14 14"
      fill="none"
      stroke="#F5A524"
      strokeWidth="1"
      strokeLinecap="round"
    >
      <circle cx="7" cy="7" r="3" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <line
          key={deg}
          x1="7"
          y1="2.2"
          x2="7"
          y2="0.8"
          transform={`rotate(${deg} 7 7)`}
        />
      ))}
    </svg>
  );
}
