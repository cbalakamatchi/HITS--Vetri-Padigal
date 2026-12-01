import React from 'react';

interface CollegeCrestLogoProps {
  className?: string;
  size?: number;
}

export const CollegeCrestLogo: React.FC<CollegeCrestLogoProps> = ({
  className = '',
  size = 88,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Vetri Padigal ’26 College Crest Emblem"
    >
      {/* Outer Laurel Wreath */}
      <path
        d="M25 82C16 68 15 47 26 31"
        stroke="#D97706"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M95 82C104 68 105 47 94 31"
        stroke="#D97706"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Laurel leaves left */}
      <ellipse cx="19" cy="67" rx="4.5" ry="2.2" transform="rotate(-35 19 67)" fill="#D97706" />
      <ellipse cx="17" cy="54" rx="4.5" ry="2.2" transform="rotate(-15 17 54)" fill="#D97706" />
      <ellipse cx="20" cy="41" rx="4.5" ry="2.2" transform="rotate(15 20 41)" fill="#D97706" />
      {/* Laurel leaves right */}
      <ellipse cx="101" cy="67" rx="4.5" ry="2.2" transform="rotate(35 101 67)" fill="#D97706" />
      <ellipse cx="103" cy="54" rx="4.5" ry="2.2" transform="rotate(15 103 54)" fill="#D97706" />
      <ellipse cx="100" cy="41" rx="4.5" ry="2.2" transform="rotate(-15 100 41)" fill="#D97706" />

      {/* Flame of Knowledge above Shield */}
      <path
        d="M60 7C64 13 67 17 65 22C63.5 25 60 26 60 26C60 26 56.5 25 55 22C53 17 56 13 60 7Z"
        fill="#F59E0B"
      />
      <path
        d="M60 14C62 17 63 19.5 62 22C61.2 23.5 60 24 60 24C60 24 58.8 23.5 58 22C57 19.5 58 17 60 14Z"
        fill="#FEF3C7"
      />

      {/* Main Institutional Shield */}
      <path
        d="M32 30H88V62C88 80 73 93 60 99C47 93 32 80 32 62V30Z"
        fill="#1E3A8A"
        stroke="#D97706"
        strokeWidth="3"
      />
      <path
        d="M37 35H83V61C83 76 70 87 60 93C50 87 37 76 37 61V35Z"
        stroke="#93C5FD"
        strokeOpacity="0.35"
        strokeWidth="1.2"
      />

      {/* Ascending Golden Staircase (Vetri Padigal Motif) */}
      <path
        d="M42 75H50V67H58V59H66V51H78V57H71V65H63V73H55V81H42V75Z"
        fill="#FBBF24"
      />

      {/* Star above the Summit */}
      <path
        d="M60 40L61.9 44.2L66.5 44.7L63 47.8L64 52.3L60 49.9L56 52.3L57 47.8L53.5 44.7L58.1 44.2L60 40Z"
        fill="#FEF3C7"
      />

      {/* Open Book Accent */}
      <path
        d="M44 43C47 41.5 50 42 52 43.5V51.5C50 50.2 47 49.8 44 51V43Z"
        fill="#E0E7FF"
        fillOpacity="0.9"
      />
      <path
        d="M52 43.5C54 42 57 41.5 60 43V51C57 49.8 54 50.2 52 51.5V43.5Z"
        fill="#C7D2FE"
        fillOpacity="0.9"
      />

      {/* Ribbon Banner */}
      <path
        d="M23 94L34 91L37 104L24 106L27 100L23 94Z"
        fill="#B45309"
      />
      <path
        d="M97 94L86 91L83 104L96 106L93 100L97 94Z"
        fill="#B45309"
      />
      <rect
        x="32"
        y="91"
        width="56"
        height="15"
        rx="2.5"
        fill="#F59E0B"
        stroke="#78350F"
        strokeWidth="1.2"
      />
      <text
        x="60"
        y="101.5"
        textAnchor="middle"
        fill="#0F172A"
        fontSize="7.5"
        fontWeight="700"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        letterSpacing="0.5"
      >
        VETRI ’26
      </text>
    </svg>
  );
};
