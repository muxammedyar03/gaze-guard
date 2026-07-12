export default function FloatingIsland() {
  return (
    <div className="relative w-full max-w-[280px] mx-auto aspect-square flex items-center justify-center">
      {/* Bulutlar */}
      <svg
        viewBox="0 0 280 200"
        className="absolute inset-0 w-full h-full"
        aria-hidden
      >
        <g fill="#fff" opacity="0.95">
          <polygon points="60,50 75,35 95,40 90,55 70,58" />
          <polygon points="85,45 100,30 125,38 118,52 92,55" />
          <polygon points="170,42 188,28 210,35 202,50 178,52" />
          <polygon points="195,48 212,36 232,42 225,56 200,58" />
        </g>
      </svg>

      {/* Orol */}
      <svg
        viewBox="0 0 280 280"
        className="w-full h-full drop-shadow-lg"
        aria-hidden
      >
        {/* Pastki qism (tuproq) */}
        <polygon
          points="140,175 55,175 90,250 190,250 225,175"
          fill="#8B5E3C"
        />
        <polygon points="140,175 70,175 100,230 180,230 210,175" fill="#A0714F" />
        <polygon points="140,175 85,175 115,210 165,210 195,175" fill="#6B4423" />

        {/* Yuqori qism (maysa) */}
        <ellipse cx="140" cy="172" rx="88" ry="22" fill="#4CAF50" />
        <ellipse cx="140" cy="168" rx="82" ry="18" fill="#66BB6A" />

        {/* Toshlar */}
        <polygon points="95,165 102,158 110,166 103,172" fill="#E8E8E8" />
        <polygon points="165,168 172,160 180,169 173,175" fill="#F0F0F0" />
        <polygon points="130,170 136,164 143,171 137,176" fill="#DCDCDC" />

        {/* Daraxt */}
        <rect x="136" y="130" width="8" height="38" fill="#6B4423" rx="2" />
        <line x1="140" y1="145" x2="125" y2="135" stroke="#6B4423" strokeWidth="3" />
        <line x1="140" y1="150" x2="155" y2="140" stroke="#6B4423" strokeWidth="3" />
        <circle cx="122" cy="130" r="10" fill="#4CAF50" />
        <circle cx="158" cy="135" r="10" fill="#66BB6A" />
        <circle cx="140" cy="118" r="12" fill="#43A047" />
      </svg>
    </div>
  );
}
