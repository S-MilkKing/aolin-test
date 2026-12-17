import { moods, type MoodId } from "./moodStream";

export function Companion({ mood }: { mood: MoodId | null }) {
  const happy = mood === "happy",
    sad = mood === "sad",
    calm = mood === "calm",
    annoyed = mood === "annoyed";
  return (
    <svg className="buddy" viewBox="0 0 340 180" aria-hidden="true">
      <defs>
        <radialGradient id="plush" cx=".37" cy=".22" r=".8">
          <stop stopColor="#fff" />
          <stop offset=".65" stopColor="#fff6ee" />
          <stop offset="1" stopColor="#efb6a2" />
        </radialGradient>
        <radialGradient id="candy" cx=".34" cy=".18" r=".82">
          <stop stopColor="#ffc4d7" />
          <stop offset=".4" stopColor="#ff739a" />
          <stop offset="1" stopColor="#ea345a" />
        </radialGradient>
        <path
          id="spark"
          d="M0 -13 Q1 -1 10 0 Q1 1 0 13 Q-1 1 -10 0 Q-1 -1 0 -13"
          fill="#fff7ae"
          stroke="#ffbd48"
        />
      </defs>
      <g fill="white" opacity=".52">
        <path d="M10 72a14 14 0 0 1 16-15a22 22 0 0 1 42 4a12 12 0 1 1 3 23H20Q10 83 10 72" />
        <path d="M260 47a9 9 0 0 1 10-9a17 17 0 0 1 33 0a11 11 0 1 1 4 20h-37q-10 0-10-11" />
      </g>
      <use href="#spark" x="89" y="42" />
      <use href="#spark" x="262" y="103" />
      <ellipse cx="170" cy="164" rx="99" ry="11" fill="#8b3e461c" />
      <g key={mood} className="buddy-body">
        <ellipse cx="170" cy="91" rx="78" ry="75" fill="url(#plush)" />
        <g fill="#ff9c98" opacity=".65">
          <ellipse cx="127" cy="86" rx="12" ry="6" />
          <ellipse cx="213" cy="86" rx="12" ry="6" />
        </g>
        <g stroke="#492724" strokeWidth="5" strokeLinecap="round" fill="none">
          {happy ? (
            <path d="M132 74q8-14 16 0 M192 74q8-14 16 0" />
          ) : calm ? (
            <path d="M132 71q8 11 16 0 M192 71q8 11 16 0" />
          ) : annoyed ? (
            <path d="M133 64l15 8-14 6 M207 64l-15 8 14 6" />
          ) : (
            <path d="M141 69v6 M199 69v6" />
          )}
          {sad ? (
            <path d="M161 91q9-10 18 0 M132 62l10-5 M198 57l10 5" />
          ) : annoyed ? (
            <path d="M161 88l6-3 6 3 6-3" />
          ) : happy ? (
            <path fill="#fc7783" d="M159 81h22q-10 24-22 0Z" />
          ) : (
            <path d="M162 83q8 8 16 0" />
          )}
        </g>
        {sad && <path fill="#80c9fd" d="M202 80q-12 18 0 18t0-18" />}
        <path
          fill="url(#candy)"
          d="M170 112c-27-28-59 6-31 29l31 24 31-24c28-23-4-57-31-29"
        />
        <g fill="url(#plush)">
          <ellipse
            cx="122"
            cy="128"
            rx="26"
            ry="17"
            transform="rotate(28 122 128)"
          />
          <ellipse
            cx="218"
            cy="128"
            rx="26"
            ry="17"
            transform="rotate(-28 218 128)"
          />
        </g>
      </g>
      {mood && <circle cx="284" cy="95" r="4" fill={moods[mood].color} />}
    </svg>
  );
}
