import React from 'react';

/**
 * The Streak Tree artwork.
 *
 * Six deterministic growth stages driven only by the current streak:
 *   1 Seed · 2 Sprout · 3 Young Plant · 4 Growing Tree ·
 *   5 Mature Tree · 6 Flourishing Tree
 *
 * `progress` (0..1 toward the next stage) progressively reveals extra
 * leaves from stage 4 up. `celebrate` adds a gentle glow for milestone
 * days. Colours are fixed greens/browns so the tree reads the same in
 * light and dark themes.
 */

const EXTRA_LEAVES: Array<{ cx: number; cy: number; rotate: number; fill: string }> = [
  { cx: 96, cy: 128, rotate: -30, fill: '#4ADE80' },
  { cx: 224, cy: 118, rotate: 28, fill: '#4ADE80' },
  { cx: 160, cy: 74, rotate: -8, fill: '#22C55E' },
  { cx: 118, cy: 176, rotate: -42, fill: '#22C55E' },
  { cx: 204, cy: 172, rotate: 40, fill: '#22C55E' },
  { cx: 138, cy: 96, rotate: -55, fill: '#86EFAC' },
  { cx: 186, cy: 92, rotate: 55, fill: '#86EFAC' },
  { cx: 160, cy: 150, rotate: 12, fill: '#4ADE80' },
];

const FRUITS: Array<{ cx: number; cy: number }> = [
  { cx: 128, cy: 118 },
  { cx: 196, cy: 104 },
  { cx: 160, cy: 132 },
  { cx: 108, cy: 156 },
  { cx: 214, cy: 152 },
  { cx: 142, cy: 86 },
  { cx: 182, cy: 140 },
  { cx: 122, cy: 178 },
  { cx: 200, cy: 180 },
];

const FLOWERS: Array<{ cx: number; cy: number; fill: string }> = [
  { cx: 92, cy: 150, fill: '#F472B6' },
  { cx: 230, cy: 140, fill: '#F9A8D4' },
  { cx: 160, cy: 66, fill: '#F472B6' },
  { cx: 132, cy: 104, fill: '#FBBF24' },
  { cx: 190, cy: 172, fill: '#F9A8D4' },
  { cx: 150, cy: 160, fill: '#FBBF24' },
];

interface StreakTreeArtProps {
  stageId: number;
  progress?: number;
  celebrate?: boolean;
  className?: string;
}

export const StreakTreeArt: React.FC<StreakTreeArtProps> = ({
  stageId,
  progress = 0,
  celebrate = false,
  className = 'h-72 w-auto',
}) => {
  const stage = Math.min(6, Math.max(1, stageId));
  const extraLeafCount =
    stage >= 6 ? EXTRA_LEAVES.length : stage >= 4 ? Math.min(8, 4 + Math.floor(progress * 5)) : 0;
  const fruitCount = stage >= 6 ? FRUITS.length : stage >= 5 ? 6 : stage >= 4 && progress > 0.4 ? 3 : 0;

  return (
    <svg viewBox="0 0 320 300" className={className} role="img" aria-label="Your streak tree" focusable="false">
      {/* Milestone glow */}
      {(celebrate || stage >= 6) && (
        <circle cx="160" cy="125" r="80" fill="#FDE68A" opacity="0.18" className={celebrate ? 'tree-glow' : undefined} />
      )}

      {/* Clouds (from Young Plant onwards, so early stages stay focused) */}
      {stage >= 3 && (
        <g fill="#E5E7EB" opacity="0.55">
          <ellipse cx="58" cy="48" rx="26" ry="10" />
          <ellipse cx="76" cy="42" rx="18" ry="8" />
          <ellipse cx="256" cy="62" rx="22" ry="9" />
          <ellipse cx="272" cy="56" rx="14" ry="7" />
        </g>
      )}

      {/* Birds (flourishing stage) */}
      {stage >= 6 && (
        <g stroke="#4B5563" strokeWidth="2.5" fill="none" strokeLinecap="round">
          <path d="M58 86 q7 -7 14 0 q7 -7 14 0" />
          <path d="M238 44 q5 -5 10 0 q5 -5 10 0" />
        </g>
      )}

      {/* Ground */}
      <ellipse cx="160" cy="285" rx="135" ry="13" fill="#4ADE80" opacity="0.35" />
      <path d="M25 280 Q160 268 295 280" stroke="#16A34A" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.65" />
      <g stroke="#16A34A" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.8">
        <path d="M52 281 C50 273 46 269 41 267 M54 281 C54 272 56 267 60 263" />
        <path d="M262 281 C260 273 256 269 251 267 M264 281 C264 272 266 267 270 263" />
        <path d="M104 284 C103 278 100 275 96 273 M106 284 C106 277 108 273 111 270" />
      </g>
      {stage >= 4 && (
        <g>
          <circle cx="80" cy="277" r="3.2" fill="#F472B6" />
          <circle cx="238" cy="279" r="3.2" fill="#FBBF24" />
          <circle cx="206" cy="285" r="2.6" fill="#F472B6" />
        </g>
      )}

      <g className={stage >= 2 ? 'tree-sway' : undefined}>
        {/* Stage 1 — Seed */}
        {stage === 1 && (
          <g>
            <ellipse cx="160" cy="277" rx="27" ry="8" fill="#B45309" opacity="0.5" />
            <ellipse cx="160" cy="267" rx="11" ry="8" fill="#92400E" transform="rotate(-15 160 267)" />
            <path d="M153 263 Q160 268 167 262" stroke="#451A03" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path
              d="M160 275 C158 281 154 284 149 285 M160 275 C163 280 167 282 172 283"
              stroke="#92400E"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
            />
            <circle cx="136" cy="252" r="2.4" fill="#F59E0B" />
            <circle cx="186" cy="248" r="2.4" fill="#F59E0B" />
            <circle cx="160" cy="240" r="2" fill="#FBBF24" />
          </g>
        )}

        {/* Stage 2 — Sprout */}
        {stage === 2 && (
          <g>
            <ellipse cx="160" cy="280" rx="22" ry="6" fill="#B45309" opacity="0.45" />
            <path d="M160 282 C160 252 158 236 158 218" stroke="#16A34A" strokeWidth="5" fill="none" strokeLinecap="round" />
            <path d="M158 231 C138 231 124 219 122 198 C142 198 156 211 158 231 Z" fill="#22C55E" />
            <path d="M158 221 C178 221 192 209 194 188 C174 188 160 201 158 221 Z" fill="#4ADE80" />
            <path d="M152 281 Q160 272 168 281" stroke="#92400E" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        )}

        {/* Stage 3 — Young Plant (branches reach the leaves they carry) */}
        {stage === 3 && (
          <g>
            <ellipse cx="160" cy="281" rx="24" ry="6.5" fill="#B45309" opacity="0.45" />
            <path d="M160 282 C159 238 160 205 160 162" stroke="#16A34A" strokeWidth="6" fill="none" strokeLinecap="round" />
            <path
              d="M160 210 C148 202 139 195 131 185 M160 196 C172 188 181 181 189 171 M160 178 C152 170 147 163 142 154 M160 174 C168 166 173 159 178 150"
              stroke="#16A34A"
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
            />
            <ellipse cx="124" cy="178" rx="16" ry="8" fill="#22C55E" transform="rotate(-35 124 178)" />
            <ellipse cx="196" cy="164" rx="16" ry="8" fill="#4ADE80" transform="rotate(35 196 164)" />
            <ellipse cx="136" cy="146" rx="15" ry="7.5" fill="#4ADE80" transform="rotate(-20 136 146)" />
            <ellipse cx="184" cy="142" rx="15" ry="7.5" fill="#22C55E" transform="rotate(20 184 142)" />
            <ellipse cx="160" cy="152" rx="13" ry="7" fill="#86EFAC" transform="rotate(-4 160 152)" />
          </g>
        )}

        {/* Stages 4–6 — Trees */}
        {stage >= 4 && (
          <g>
            <path
              d="M160 282 C156 240 157 208 160 182"
              stroke="#92400E"
              strokeWidth={stage >= 5 ? 14 : 11}
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M160 218 C140 202 126 194 110 180 M160 206 C180 190 196 182 212 166 M160 196 C160 180 158 168 155 154"
              stroke="#92400E"
              strokeWidth={stage >= 5 ? 8 : 6}
              fill="none"
              strokeLinecap="round"
            />
            {stage === 4 && (
              <g>
                <circle cx="112" cy="162" r="30" fill="#22C55E" />
                <circle cx="212" cy="152" r="32" fill="#22C55E" />
                <circle cx="160" cy="132" r="39" fill="#16A34A" />
                <circle cx="160" cy="166" r="24" fill="#4ADE80" />
              </g>
            )}
            {stage === 5 && (
              <g>
                <circle cx="100" cy="148" r="36" fill="#22C55E" />
                <circle cx="220" cy="142" r="38" fill="#22C55E" />
                <circle cx="160" cy="108" r="48" fill="#16A34A" />
                <circle cx="128" cy="178" r="27" fill="#4ADE80" />
                <circle cx="196" cy="176" r="27" fill="#4ADE80" />
                {/* Nest with eggs */}
                <path d="M192 170 Q206 181 220 170" stroke="#92400E" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                <circle cx="201" cy="166" r="3.4" fill="#FFFFFF" />
                <circle cx="212" cy="166" r="3.4" fill="#FFFFFF" />
              </g>
            )}
            {stage >= 6 && (
              <g>
                <circle cx="84" cy="138" r="30" fill="#4ADE80" />
                <circle cx="236" cy="132" r="30" fill="#4ADE80" />
                <circle cx="104" cy="158" r="34" fill="#22C55E" />
                <circle cx="216" cy="152" r="36" fill="#22C55E" />
                <circle cx="160" cy="96" r="50" fill="#16A34A" />
                <circle cx="126" cy="176" r="27" fill="#22C55E" />
                <circle cx="196" cy="178" r="27" fill="#22C55E" />
              </g>
            )}

            {/* Progressive leaves appear as stage progress grows */}
            {EXTRA_LEAVES.slice(0, extraLeafCount).map((leaf, i) => (
              <ellipse
                key={i}
                cx={leaf.cx}
                cy={leaf.cy}
                rx="14"
                ry="7"
                fill={leaf.fill}
                transform={`rotate(${leaf.rotate} ${leaf.cx} ${leaf.cy})`}
              />
            ))}

            {/* Fruit appears with progress */}
            {FRUITS.slice(0, fruitCount).map((fruit, i) => (
              <circle key={i} cx={fruit.cx} cy={fruit.cy} r="3.6" fill="#F59E0B" />
            ))}

            {/* Flowers on the flourishing tree */}
            {stage >= 6 &&
              FLOWERS.map((flower, i) => <circle key={i} cx={flower.cx} cy={flower.cy} r="3.4" fill={flower.fill} />)}
          </g>
        )}
      </g>
    </svg>
  );
};
