export function WashArt() {
  return (
    <svg
      className="wash-art"
      viewBox="0 0 338 158"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="washingBody"
          x1="180"
          y1="15"
          x2="280"
          y2="147"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#e8f3ff" />
          <stop offset="1" stopColor="#a1c8ff" />
        </linearGradient>
        <linearGradient
          id="washingDrum"
          x1="180"
          y1="70"
          x2="285"
          y2="125"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#4c88eb" />
          <stop offset="1" stopColor="#16489e" />
        </linearGradient>
      </defs>
      <g stroke="#9dc6ff" opacity=".34">
        <circle cx="224" cy="82" r="68" />
        <circle cx="224" cy="82" r="83" />
        <circle cx="224" cy="82" r="102" />
      </g>
      <ellipse cx="230" cy="149" rx="95" ry="7" fill="#173e91" opacity=".35" />
      <path d="M178 27h83l35 20v85l-35 14-83-8z" fill="#70a8fd" />
      <rect
        x="156"
        y="27"
        width="121"
        height="119"
        rx="13"
        fill="url(#washingBody)"
      />
      <path d="M160 53h114" stroke="#8ab5f0" />
      <circle cx="214" cy="98" r="37" fill="#80adfa" />
      <circle cx="214" cy="98" r="30" fill="url(#washingDrum)" />
      <path d="M186 101c17-16 32 15 56-2a29 29 0 0 1-56 2Z" fill="#7ab9ff" />
      <path
        d="M198 82c7-5 12-7 20-6"
        stroke="#dbeaff"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect x="167" y="36" width="24" height="8" rx="2" fill="#8cb6f7" />
      <circle cx="259" cy="42" r="4" fill="#2365cd" />
      <circle cx="247" cy="42" r="3" fill="#629df3" />
      <g>
        <rect x="107" y="118" width="55" height="12" rx="5" fill="#b9d7ff" />
        <rect x="102" y="131" width="66" height="12" rx="5" fill="#72a8fa" />
        <rect x="116" y="107" width="43" height="10" rx="5" fill="#e0edff" />
        <path d="M155 137h8M154 124h4" stroke="#e2f0ff" strokeLinecap="round" />
      </g>
      <g stroke="#a6d2ff" strokeWidth="1.6">
        <circle cx="143" cy="47" r="6" />
        <circle cx="125" cy="73" r="11" />
        <circle cx="303" cy="41" r="10" />
        <circle cx="319" cy="70" r="5" />
        <path d="M107 23v14m-7-7h14m203 69v16m-8-8h16m-34-94v10m-5-5h10" />
      </g>
    </svg>
  );
}
