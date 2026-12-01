import React, { useId } from 'react';
import type { CharacterVisualTraits } from '../../../shared/types';
import { ATMOSPHERE_PALETTES, mixHex, seededRand, shadeHex } from './colorUtils';

interface Props {
  traits: CharacterVisualTraits;
  className?: string;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

export const ChibiPortrait: React.FC<Props> = ({ traits, className = '', svgRef }) => {
  const reactUid = useId().replace(/:/g, '');
  const uid = `${reactUid}_chibi_${traits.seed}`;
  const bg = ATMOSPHERE_PALETTES[traits.atmosphere];
  const ink = '#31212c';
  const skin = traits.skinTone;
  const skinSh = mixHex(skin, '#d47c80', 0.2);
  const hair = traits.hairColor;
  const hairDk = shadeHex(hair, -0.35);
  const hairLt = shadeHex(hair, 0.38);
  const outfit = traits.outfitPrimaryColor;
  const accent = traits.outfitAccentColor;
  const eyeL = traits.eyeColor;
  const eyeR = traits.eyeColorSecondary || traits.eyeColor;

  const sparkles = Array.from({ length: 14 }, (_, i) => ({
    x: Math.round(seededRand(traits.seed, i * 3 + 1) * 520 + 40),
    y: Math.round(seededRand(traits.seed, i * 3 + 2) * 680 + 40),
    s: Number((seededRand(traits.seed, i * 3 + 3) * 0.8 + 0.5).toFixed(2)),
  }));

  const renderChibiEye = (cx: number, color: string) => (
    <g>
      <ellipse cx={cx} cy="348" rx="34" ry="38" fill="#ffffff" stroke={ink} strokeWidth="4.5" />
      <ellipse cx={cx} cy="352" rx="26" ry="31" fill={color} />
      <ellipse cx={cx} cy="364" rx="20" ry="14" fill={shadeHex(color, 0.48)} opacity="0.85" />
      <ellipse cx={cx} cy="348" rx="14" ry="17" fill="#1e1526" />
      {/* Huge kawaii sparkles */}
      <circle cx={cx - 11} cy="336" r="10" fill="#ffffff" />
      <circle cx={cx + 12} cy="362" r="5" fill="#ffffff" />
      <circle cx={cx + 9} cy="338" r="3.2" fill="#ffffff" />
      {/* Thick upper eyelash arc */}
      <path d={`M ${cx - 38} 336 Q ${cx} 298 ${cx + 38} 336`} fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round" />
    </g>
  );

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 600 760"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
      role="img"
      aria-label="Chân dung nhân vật phong cách Chibi dễ thương"
    >
      <defs>
        <linearGradient id={`${uid}_bg`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={shadeHex(bg.mid, 0.45)} />
          <stop offset="100%" stopColor={shadeHex(bg.bot, 0.55)} />
        </linearGradient>
        <filter id={`${uid}_sticker`} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#1c1917" floodOpacity="0.22" />
        </filter>
      </defs>

      {/* Cute Pastel Backdrop with Dots */}
      <rect width="600" height="760" fill={`url(#${uid}_bg)`} />
      {sparkles.map((sp, i) => (
        <path
          key={i}
          transform={`translate(${sp.x}, ${sp.y}) scale(${sp.s})`}
          d="M 0 -14 L 3 -3 L 14 0 L 3 3 L 0 14 L -3 3 L -14 0 L -3 -3 Z"
          fill="#ffffff"
          opacity="0.72"
        />
      ))}

      {/* Sticker Character Group */}
      <g filter={`url(#${uid}_sticker)`}>
        {/* Halo & Chibi Wings */}
        {traits.fantasyFeatures.includes('halo') && (
          <ellipse cx="300" cy="128" rx="82" ry="18" fill="none" stroke="#fde047" strokeWidth="9" />
        )}
        {(traits.fantasyFeatures.includes('wings_dark') ||
          traits.fantasyFeatures.includes('wings_light')) && (
          <g
            fill={traits.fantasyFeatures.includes('wings_dark') ? '#27272a' : '#ffffff'}
            stroke={ink}
            strokeWidth="5"
          >
            <path d="M 228 525 C 122 455, 86 520, 128 575 C 146 602, 186 604, 232 586 Z" />
            <path d="M 372 525 C 478 455, 514 520, 472 575 C 454 602, 414 604, 368 586 Z" />
          </g>
        )}

        {/* Back Chibi Hair */}
        {traits.hairStyle !== 'bald' && (
          <g fill={hairDk} stroke={ink} strokeWidth="5.5" strokeLinejoin="round">
            {traits.hairStyle === 'twin_tails' && (
              <>
                <path d="M 155 280 C 66 300, 62 470, 122 548 C 148 486, 152 405, 174 334 Z" fill={hair} />
                <path d="M 445 280 C 534 300, 538 470, 478 548 C 452 486, 448 405, 426 334 Z" fill={hair} />
                <circle cx="152" cy="282" r="18" fill={accent} />
                <circle cx="448" cy="282" r="18" fill={accent} />
              </>
            )}
            {traits.hairStyle === 'ancient_bun' && (
              <>
                <circle cx="300" cy="144" r="46" fill={hair} />
                <rect x="256" y="162" width="88" height="16" rx="8" fill={accent} />
              </>
            )}
            {traits.hairStyle === 'high_ponytail' && (
              <path d="M 340 162 C 446 146, 512 248, 480 412 C 444 358, 434 275, 368 214 Z" fill={hair} />
            )}
            {(traits.hairStyle === 'long_straight' ||
              traits.hairStyle === 'long_wavy' ||
              traits.hairStyle === 'ancient_bun' ||
              traits.hairStyle === 'braid') && (
              <path d="M 142 325 C 122 440, 120 568, 152 632 L 448 632 C 480 568, 478 440, 458 325 C 442 195, 384 152, 300 152 C 216 152, 158 195, 142 325 Z" />
            )}
          </g>
        )}

        {/* Chibi Petite Body & Cute Outfit */}
        <g stroke={ink} strokeWidth="5.5" strokeLinejoin="round">
          {/* Tiny Legs */}
          <rect x="250" y="618" width="34" height="62" rx="16" fill={skin} />
          <rect x="316" y="618" width="34" height="62" rx="16" fill={skin} />
          {/* Cute Shoes */}
          <ellipse cx="266" cy="680" rx="26" ry="15" fill={shadeHex(outfit, -0.35)} />
          <ellipse cx="334" cy="680" rx="26" ry="15" fill={shadeHex(outfit, -0.35)} />

          {/* Chibi Torso / Outfit */}
          <path d="M 244 484 Q 300 472 356 484 L 392 634 Q 300 656 208 634 Z" fill={outfit} />
          {/* Collar / Trim */}
          <path d="M 252 484 L 300 542 L 348 484" fill="#ffffff" />
          <circle cx="300" cy="534" r="14" fill={accent} />
          <path d="M 222 598 Q 300 618 378 598" fill="none" stroke={accent} strokeWidth="10" />

          {/* Tiny Chibi Arms / Hands */}
          <ellipse cx="212" cy="542" rx="24" ry="34" transform="rotate(24 212 542)" fill={outfit} />
          <circle cx="198" cy="566" r="18" fill={skin} />
          <ellipse cx="388" cy="542" rx="24" ry="34" transform="rotate(-24 388 542)" fill={outfit} />
          <circle cx="402" cy="566" r="18" fill={skin} />
        </g>

        {/* Mini Chibi Prop in Hand */}
        {traits.propItem === 'sword' && (
          <g transform="translate(420, 520) rotate(18)" stroke={ink} strokeWidth="4.5">
            <polygon points="0,-135 14,15 -14,15" fill="#e2e8f0" />
            <rect x="-26" y="14" width="52" height="12" rx="6" fill={accent} />
            <rect x="-7" y="26" width="14" height="34" rx="5" fill="#44403c" />
          </g>
        )}
        {traits.propItem === 'staff' && (
          <g transform="translate(432, 515) rotate(12)" stroke={ink} strokeWidth="4.5">
            <rect x="-6" y="-110" width="12" height="240" rx="6" fill="#78350f" />
            <circle cx="0" cy="-126" r="28" fill={accent} />
            <circle cx="0" cy="-126" r="16" fill={bg.glow} stroke="none" />
          </g>
        )}
        {traits.propItem === 'flower' && (
          <g transform="translate(418, 535) rotate(15)" stroke={ink} strokeWidth="4">
            <line x1="0" y1="28" x2="0" y2="-36" stroke="#16a34a" strokeWidth="6" />
            <circle cx="0" cy="-46" r="22" fill="#f43f5e" />
            <circle cx="0" cy="-46" r="9" fill="#fde047" />
          </g>
        )}

        {/* Scarf */}
        {traits.accessories.includes('scarf') && (
          <rect x="228" y="468" width="144" height="34" rx="17" fill={accent} stroke={ink} strokeWidth="5" />
        )}

        {/* Chibi Ears */}
        {traits.fantasyFeatures.includes('elf_ears') ? (
          <g fill={skin} stroke={ink} strokeWidth="5">
            <polygon points="154,344 92,316 156,382" />
            <polygon points="446,344 508,316 444,382" />
          </g>
        ) : (
          <g fill={skin} stroke={ink} strokeWidth="5">
            <circle cx="152" cy="360" r="22" />
            <circle cx="448" cy="360" r="22" />
          </g>
        )}

        {/* Oversized Cute Chibi Head */}
        <path
          d="M 150 326 C 150 202, 218 164, 300 164 C 382 164, 450 202, 450 326 C 450 426, 396 486, 300 486 C 204 486, 150 426, 150 326 Z"
          fill={skin}
          stroke={ink}
          strokeWidth="6"
        />

        {/* Rosy Chibi Cheeks */}
        <ellipse cx="196" cy="398" rx="30" ry="15" fill="#fb7185" opacity="0.45" />
        <ellipse cx="404" cy="398" rx="30" ry="15" fill="#fb7185" opacity="0.45" />

        {/* Cute Tiny Dot Nose */}
        <circle cx="300" cy="382" r="3.5" fill={skinSh} />

        {/* Huge Sparkling Chibi Eyes */}
        {renderChibiEye(236, eyeL)}
        {renderChibiEye(364, eyeR)}

        {/* Cute Mouth */}
        {traits.expression === 'cheerful' || traits.expression === 'gentle_smile' ? (
          <path d="M 278 416 Q 300 444 322 416 Q 300 424 278 416 Z" fill="#f43f5e" stroke={ink} strokeWidth="4" />
        ) : traits.expression === 'cold' ? (
          <line x1="286" y1="422" x2="314" y2="422" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />
        ) : traits.expression === 'smirk' ? (
          <path d="M 284 422 Q 304 426 320 412" fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />
        ) : (
          <path d="M 284 418 Q 292 428 300 420 Q 308 428 316 418" fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />
        )}

        {/* Scar / Eyepatch / Glasses */}
        {(traits.facialMarks.includes('scar_eye') || traits.facialMarks.includes('scar_cheek')) && (
          <path d="M 224 316 L 246 392" stroke="#dc2626" strokeWidth="4.5" strokeLinecap="round" />
        )}
        {traits.facialMarks.includes('eyepatch') && (
          <g stroke={ink} strokeWidth="5">
            <line x1="158" y1="306" x2="310" y2="378" />
            <ellipse cx="236" cy="350" rx="38" ry="34" fill="#18181b" />
          </g>
        )}

        {/* Pointed Kawaii Japanese Chibi Bangs & Side Locks */}
        {traits.hairStyle !== 'bald' && (
          <g>
            {/* Cheek-framing chibi locks */}
            <path d="M 152 288 C 138 358, 146 436, 178 486 C 174 426, 178 362, 184 304 Z" fill={hair} stroke={ink} strokeWidth="5" strokeLinejoin="round" />
            <path d="M 448 288 C 462 358, 454 436, 422 486 C 426 426, 422 362, 416 304 Z" fill={hair} stroke={ink} strokeWidth="5" strokeLinejoin="round" />
            {/* Pointed layered chibi bangs */}
            <path
              d="M 146 318 C 142 194, 210 150, 300 150 C 390 150, 458 194, 454 318 L 434 344 L 414 274 L 392 318 L 368 258 L 342 316 L 312 252 L 292 314 L 266 254 L 238 318 L 210 264 L 188 318 L 166 276 Z"
              fill={hair}
              stroke={ink}
              strokeWidth="5.5"
              strokeLinejoin="round"
            />
            {/* Cute ahoge top tuft */}
            <path d="M 294 152 Q 312 114 346 132 Q 320 132 308 154 Z" fill={hair} stroke={ink} strokeWidth="4.5" strokeLinejoin="round" />
            {/* Glossy chibi hair sheen */}
            <path d="M 206 230 Q 252 204 286 218" fill="none" stroke={hairLt} strokeWidth="10" strokeLinecap="round" opacity="0.72" />
            <path d="M 320 218 Q 354 204 394 230" fill="none" stroke={hairLt} strokeWidth="10" strokeLinecap="round" opacity="0.72" />
          </g>
        )}

        {/* Horns / Cat-Fox Ears / Crown / Glasses */}
        {(traits.fantasyFeatures.includes('demon_horns') ||
          traits.fantasyFeatures.includes('dragon_horns')) && (
          <g fill={traits.fantasyFeatures.includes('dragon_horns') ? accent : '#3b1c2e'} stroke={ink} strokeWidth="5">
            <path d="M 206 184 Q 168 128 196 102 Q 214 140 240 166 Z" />
            <path d="M 394 184 Q 432 128 404 102 Q 386 140 360 166 Z" />
          </g>
        )}
        {(traits.fantasyFeatures.includes('cat_ears') ||
          traits.fantasyFeatures.includes('fox_ears')) && (
          <g stroke={ink} strokeWidth="5" strokeLinejoin="round">
            <polygon points="184,198 164,102 256,162" fill={hair} />
            <polygon points="194,186 182,126 240,164" fill="#fbcfe8" stroke="none" />
            <polygon points="416,198 436,102 344,162" fill={hair} />
            <polygon points="406,186 418,126 360,164" fill="#fbcfe8" stroke="none" />
          </g>
        )}
        {traits.accessories.includes('crown') && (
          <polygon
            points="232,162 222,108 266,136 300,94 334,136 378,108 368,162"
            fill="#facc15"
            stroke={ink}
            strokeWidth="5"
            strokeLinejoin="round"
          />
        )}
        {(traits.accessories.includes('glasses_round') ||
          traits.accessories.includes('glasses_rect')) && (
          <g fill="rgba(255,255,255,0.18)" stroke={ink} strokeWidth="5">
            <circle cx="236" cy="352" r="46" />
            <circle cx="364" cy="352" r="46" />
            <path d="M 282 352 Q 300 344 318 352" fill="none" />
          </g>
        )}
      </g>
    </svg>
  );
};

