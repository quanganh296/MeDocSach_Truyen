import React, { useId } from 'react';
import type { CharacterVisualTraits } from '../../../shared/types';
import { ATMOSPHERE_PALETTES, seededRand, shadeHex } from './colorUtils';

interface Props {
  traits: CharacterVisualTraits;
  className?: string;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

export const StickmanPortrait: React.FC<Props> = ({ traits, className = '', svgRef }) => {
  const reactUid = useId().replace(/:/g, '');
  const uid = `${reactUid}_stick_${traits.seed}`;
  const ink = '#1c1917';
  const bg = ATMOSPHERE_PALETTES[traits.atmosphere];
  const eyeL = traits.eyeColor;
  const eyeR = traits.eyeColorSecondary || traits.eyeColor;
  const hair = traits.hairColor;
  const outfit = traits.outfitPrimaryColor;
  const accent = traits.outfitAccentColor;
  const isChild = traits.ageGroup === 'child';
  const headR = isChild ? 62 : 70;
  const headY = isChild ? 235 : 210;

  const doodles = Array.from({ length: 12 }, (_, i) => ({
    x: Math.round(seededRand(traits.seed, i * 3 + 1) * 520 + 40),
    y: Math.round(seededRand(traits.seed, i * 3 + 2) * 580 + 40),
    s: Number((seededRand(traits.seed, i * 3 + 3) * 0.7 + 0.6).toFixed(2)),
  }));

  const renderStickHair = () => {
    if (traits.hairStyle === 'bald') return null;
    switch (traits.hairStyle) {
      case 'long_straight':
      case 'long_wavy':
        return (
          <g fill={hair} stroke={ink} strokeWidth="5" strokeLinejoin="round">
            <path
              d={
                traits.hairStyle === 'long_wavy'
                  ? `M 230 ${headY - 12} Q 204 ${headY + 50} 222 ${headY + 108} Q 202 ${headY + 165} 224 ${headY + 210} L 254 ${headY + 190} L 248 ${headY - 8} Z`
                  : `M 230 ${headY - 12} L 210 ${headY + 208} L 254 ${headY + 196} L 250 ${headY - 8} Z`
              }
            />
            <path
              d={
                traits.hairStyle === 'long_wavy'
                  ? `M 370 ${headY - 12} Q 396 ${headY + 50} 378 ${headY + 108} Q 398 ${headY + 165} 376 ${headY + 210} L 346 ${headY + 190} L 352 ${headY - 8} Z`
                  : `M 370 ${headY - 12} L 390 ${headY + 208} L 346 ${headY + 196} L 350 ${headY - 8} Z`
              }
            />
            <path d={`M ${300 - headR - 4} ${headY - 10} C ${300 - headR} ${headY - 92}, ${300 + headR} ${headY - 92}, ${300 + headR + 4} ${headY - 10} Q 300 ${headY - 36} ${300 - headR - 4} ${headY - 10} Z`} />
          </g>
        );
      case 'spiky':
        return (
          <path
            d={`M 232 ${headY - 16} L 210 ${headY - 58} L 254 ${headY - 52} L 266 ${headY - 106} L 298 ${headY - 68} L 328 ${headY - 110} L 344 ${headY - 58} L 392 ${headY - 62} L 368 ${headY - 14} Q 300 ${headY - 40} 232 ${headY - 16} Z`}
            fill={hair}
            stroke={ink}
            strokeWidth="5"
            strokeLinejoin="round"
          />
        );
      case 'twin_tails':
        return (
          <g fill={hair} stroke={ink} strokeWidth="5" strokeLinejoin="round">
            <path d={`M 232 ${headY - 34} Q 168 ${headY - 26} 162 ${headY + 95} Q 198 ${headY + 60} 236 ${headY - 10} Z`} />
            <path d={`M 368 ${headY - 34} Q 432 ${headY - 26} 438 ${headY + 95} Q 402 ${headY + 60} 364 ${headY - 10} Z`} />
            <path d={`M 232 ${headY - 14} C 234 ${headY - 90}, 366 ${headY - 90}, 368 ${headY - 14} Q 300 ${headY - 38} 232 ${headY - 14} Z`} />
            <circle cx="228" cy={headY - 32} r="9" fill={accent} />
            <circle cx="372" cy={headY - 32} r="9" fill={accent} />
          </g>
        );
      case 'high_ponytail':
        return (
          <g fill={hair} stroke={ink} strokeWidth="5" strokeLinejoin="round">
            <path d={`M 326 ${headY - 68} Q 416 ${headY - 82} 418 ${headY + 65} Q 382 ${headY + 20} 352 ${headY - 38} Z`} />
            <path d={`M 232 ${headY - 14} C 236 ${headY - 90}, 364 ${headY - 90}, 368 ${headY - 14} Q 300 ${headY - 38} 232 ${headY - 14} Z`} />
            <circle cx="336" cy={headY - 64} r="10" fill={accent} />
          </g>
        );
      case 'ancient_bun':
        return (
          <g fill={hair} stroke={ink} strokeWidth="5" strokeLinejoin="round">
            <circle cx="300" cy={headY - 86} r="28" />
            <path d={`M 272 ${headY - 72} Q 300 ${headY - 62} 328 ${headY - 72}`} stroke={accent} strokeWidth="8" fill="none" />
            <path d={`M 230 ${headY - 12} C 232 ${headY - 86}, 368 ${headY - 86}, 370 ${headY - 12} Q 300 ${headY - 34} 230 ${headY - 12} Z`} />
            <path d={`M 234 ${headY + 4} L 220 ${headY + 160} L 246 ${headY + 148}`} fill={hair} />
            <path d={`M 366 ${headY + 4} L 380 ${headY + 160} L 354 ${headY + 148}`} fill={hair} />
          </g>
        );
      case 'braid':
        return (
          <g fill={hair} stroke={ink} strokeWidth="5">
            <path d={`M 232 ${headY - 14} C 234 ${headY - 88}, 366 ${headY - 88}, 368 ${headY - 14} Q 300 ${headY - 38} 232 ${headY - 14} Z`} />
            {[0, 1, 2, 3].map((idx) => (
              <circle key={idx} cx={374 - idx * 4} cy={headY + 26 + idx * 34} r={18 - idx} />
            ))}
          </g>
        );
      case 'bob':
      case 'medium_layered':
        return (
          <path
            d={`M 224 ${headY + 52} Q 214 ${headY - 86} 300 ${headY - 84} Q 386 ${headY - 86} 376 ${headY + 52} L 358 ${headY + 42} Q 360 ${headY - 26} 300 ${headY - 32} Q 240 ${headY - 26} 242 ${headY + 42} Z`}
            fill={hair}
            stroke={ink}
            strokeWidth="5"
            strokeLinejoin="round"
          />
        );
      default:
        return (
          <path
            d={`M 230 ${headY - 12} C 232 ${headY - 94}, 368 ${headY - 94}, 370 ${headY - 12} C 344 ${headY - 36}, 318 ${headY - 18}, 296 ${headY - 36} C 272 ${headY - 18}, 248 ${headY - 32}, 230 ${headY - 12} Z`}
            fill={hair}
            stroke={ink}
            strokeWidth="5"
            strokeLinejoin="round"
          />
        );
    }
  };

  const renderStickMouth = () => {
    const my = headY + 26;
    switch (traits.expression) {
      case 'cheerful':
        return <path d={`M 278 ${my - 4} Q 300 ${my + 22} 322 ${my - 4} Z`} fill="#ef4444" stroke={ink} strokeWidth="4" />;
      case 'gentle_smile':
        return <path d={`M 282 ${my} Q 300 ${my + 14} 318 ${my}`} fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />;
      case 'smirk':
        return <path d={`M 284 ${my + 4} Q 304 ${my + 5} 322 ${my - 8}`} fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />;
      case 'melancholy':
      case 'fierce':
        return <path d={`M 282 ${my + 10} Q 300 ${my - 6} 318 ${my + 10}`} fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />;
      case 'shy':
        return <path d={`M 290 ${my + 2} Q 300 ${my + 8} 310 ${my + 2}`} fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />;
      default:
        return <line x1="284" y1={my + 2} x2="316" y2={my + 2} stroke={ink} strokeWidth="4.5" strokeLinecap="round" />;
    }
  };

  const renderStickOutfit = () => {
    const topY = headY + headR + 18;
    const isRobeOrDress =
      traits.outfitStyle === 'ancient_robe' ||
      traits.outfitStyle === 'ao_dai' ||
      traits.outfitStyle === 'evening_dress' ||
      traits.outfitStyle === 'mage_cloak';

    return (
      <g stroke={ink} strokeWidth="5.5" strokeLinejoin="round">
        {/* Cape behind stickman for mage/noble/ancient */}
        {(traits.outfitStyle === 'mage_cloak' || traits.outfitStyle === 'noble_coat') && (
          <path d={`M 275 ${topY} L 204 ${topY + 215} Q 300 ${topY + 235} 396 ${topY + 215} L 325 ${topY} Z`} fill={shadeHex(outfit, -0.25)} />
        )}

        {isRobeOrDress ? (
          <g>
            <path d={`M 272 ${topY} L 328 ${topY} L 368 ${topY + 215} Q 300 ${topY + 232} 232 ${topY + 215} Z`} fill={outfit} />
            <path d={`M 276 ${topY + 6} L 300 ${topY + 68} L 324 ${topY + 6}`} fill="none" stroke={accent} strokeWidth="7" />
            <path d={`M 252 ${topY + 115} Q 300 ${topY + 128} 348 ${topY + 115}`} fill="none" stroke={accent} strokeWidth="10" />
          </g>
        ) : traits.outfitStyle === 'fantasy_armor' ? (
          <g>
            <path d={`M 262 ${topY} L 338 ${topY} L 326 ${topY + 142} L 300 ${topY + 162} L 274 ${topY + 142} Z`} fill={outfit} />
            <circle cx="256" cy={topY + 14} r="22" fill={outfit} stroke={accent} strokeWidth="5" />
            <circle cx="344" cy={topY + 14} r="22" fill={outfit} stroke={accent} strokeWidth="5" />
            <polygon points={`300,${topY + 34} 314,${topY + 56} 300,${topY + 78} 286,${topY + 56}`} fill={accent} />
          </g>
        ) : (
          <g>
            {/* Classic slim stickman with open fluttering jacket/collar & tie instead of bulky black box */}
            <path d={`M 278 ${topY} L 258 ${topY + 148} L 284 ${topY + 142} L 296 ${topY + 12} Z`} fill={outfit} />
            <path d={`M 322 ${topY} L 342 ${topY + 148} L 316 ${topY + 142} L 304 ${topY + 12} Z`} fill={outfit} />
            {(traits.outfitStyle === 'modern_suit' || traits.outfitStyle === 'school_uniform') && (
              <polygon points={`294,${topY + 4} 306,${topY + 4} 310,${topY + 86} 300,${topY + 100} 290,${topY + 86}`} fill={accent} strokeWidth="3" />
            )}
            {traits.outfitStyle === 'cyberpunk_jacket' && (
              <>
                <line x1="274" y1={topY + 14} x2="268" y2={topY + 136} stroke={accent} strokeWidth="5" />
                <line x1="326" y1={topY + 14} x2="332" y2={topY + 136} stroke={accent} strokeWidth="5" />
              </>
            )}
          </g>
        )}
      </g>
    );
  };

  const renderStickProp = () => {
    const hx = 432;
    const hy = headY + 172;
    switch (traits.propItem) {
      case 'sword':
        return (
          <g transform={`translate(${hx}, ${hy}) rotate(22)`} stroke={ink} strokeWidth="4.5">
            <polygon points="0,-165 11,0 -11,0" fill="#e2e8f0" />
            <line x1="-26" y1="0" x2="26" y2="0" stroke={accent} strokeWidth="8" strokeLinecap="round" />
            <line x1="0" y1="0" x2="0" y2="38" stroke="#57534e" strokeWidth="8" strokeLinecap="round" />
          </g>
        );
      case 'staff':
        return (
          <g transform={`translate(${hx + 8}, ${hy}) rotate(12)`} stroke={ink} strokeWidth="4.5">
            <line x1="0" y1="-150" x2="0" y2="170" stroke="#78350f" strokeWidth="9" strokeLinecap="round" />
            <circle cx="0" cy="-164" r="24" fill={bg.accent} />
            <circle cx="-6" cy="-170" r="7" fill="#ffffff" stroke="none" />
          </g>
        );
      case 'flower':
        return (
          <g transform={`translate(${hx}, ${hy}) rotate(18)`} stroke={ink} strokeWidth="3.5">
            <line x1="0" y1="0" x2="0" y2="-75" stroke="#15803d" strokeWidth="6" />
            <circle cx="0" cy="-86" r="18" fill="#f43f5e" />
            <circle cx="0" cy="-86" r="7" fill="#fde047" />
          </g>
        );
      case 'fan':
        return (
          <g transform={`translate(${hx}, ${hy}) rotate(-18)`} stroke={ink} strokeWidth="4">
            <path d="M 0 0 L -56 -54 A 75 75 0 0 1 56 -54 Z" fill="#fef3c7" />
          </g>
        );
      case 'book':
        return (
          <rect x={hx - 24} y={hy - 46} width="54" height="68" rx="6" transform={`rotate(12 ${hx} ${hy})`} fill={accent} stroke={ink} strokeWidth="4.5" />
        );
      case 'lantern':
        return (
          <g transform={`translate(${hx + 16}, ${hy - 40})`} stroke={ink} strokeWidth="4">
            <line x1="0" y1="-48" x2="0" y2="0" />
            <ellipse cx="0" cy="24" rx="24" ry="30" fill="#fb923c" />
            <ellipse cx="0" cy="24" rx="11" ry="18" fill="#fef3c7" stroke="none" />
          </g>
        );
      case 'dagger':
        return (
          <g transform={`translate(${hx}, ${hy}) rotate(35)`} stroke={ink} strokeWidth="4">
            <polygon points="0,-84 9,0 -9,0" fill="#cbd5e1" />
            <line x1="-18" y1="0" x2="18" y2="0" stroke={accent} strokeWidth="6" />
          </g>
        );
      case 'gun_scifi':
        return (
          <g transform={`translate(${hx}, ${hy - 12})`} stroke={ink} strokeWidth="4">
            <rect x="-12" y="-16" width="66" height="22" rx="5" fill="#1e293b" />
            <rect x="6" y="-9" width="38" height="7" rx="3" fill="#22d3ee" stroke="none" />
          </g>
        );
      case 'violin':
        return (
          <g transform={`translate(${hx + 10}, ${hy - 20}) rotate(20)`} stroke={ink} strokeWidth="4">
            <line x1="0" y1="-82" x2="0" y2="20" stroke="#451a03" strokeWidth="7" />
            <ellipse cx="0" cy="24" rx="22" ry="30" fill="#b45309" />
          </g>
        );
      default:
        return null;
    }
  };

  const torsoTop = headY + headR + 10;
  const hipY = torsoTop + 195;

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 600 760"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
      role="img"
      aria-label="Chân dung nhân vật phong cách người que"
    >
      <defs>
        <pattern id={`${uid}_grid`} width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#93c5fd" strokeWidth="1" opacity="0.35" />
        </pattern>
      </defs>

      {/* Sketchbook Notebook Paper Backdrop */}
      <rect width="600" height="760" fill="#fdfbf5" />
      <rect width="600" height="760" fill={`url(#${uid}_grid)`} />
      <line x1="68" y1="0" x2="68" y2="760" stroke="#fca5a5" strokeWidth="2.2" opacity="0.65" />

      {/* Atmosphere Sketch Accent Tint */}
      <circle cx="475" cy="120" r="64" fill={bg.accent} opacity="0.22" />
      {doodles.map((d, idx) => (
        <g key={idx} transform={`translate(${d.x}, ${d.y}) scale(${d.s})`} opacity="0.5">
          {traits.atmosphere === 'sakura' ? (
            <ellipse rx="9" ry="5" fill="#f472b6" transform="rotate(30)" />
          ) : traits.atmosphere === 'fire_embers' ? (
            <path d="M 0 8 Q -8 -2 0 -12 Q 8 -2 0 8 Z" fill="#f97316" />
          ) : traits.atmosphere === 'lightning' ? (
            <polyline points="0,-14 -6,0 4,0 -2,14" fill="none" stroke="#2563eb" strokeWidth="3" />
          ) : (
            <path d="M 0 -9 L 2 -2 L 9 0 L 2 2 L 0 9 L -2 2 L -9 0 L -2 -2 Z" fill={bg.accent} />
          )}
        </g>
      ))}

      {/* Ground Sketch Shadow */}
      <ellipse cx="300" cy="676" rx="135" ry="20" fill="#d6d3d1" opacity="0.7" />

      {/* Wings & Halo */}
      {traits.fantasyFeatures.includes('halo') && (
        <ellipse cx="300" cy={headY - 108} rx="58" ry="14" fill="none" stroke="#eab308" strokeWidth="6" />
      )}
      {(traits.fantasyFeatures.includes('wings_dark') || traits.fantasyFeatures.includes('wings_light')) && (
        <g
          fill={traits.fantasyFeatures.includes('wings_dark') ? '#27272a' : '#ffffff'}
          stroke={ink}
          strokeWidth="5"
          strokeLinejoin="round"
        >
          <path d={`M 274 ${torsoTop + 42} Q 130 ${torsoTop - 25} 102 ${torsoTop + 82} Q 152 ${torsoTop + 128} 266 ${torsoTop + 115} Z`} />
          <path d={`M 326 ${torsoTop + 42} Q 470 ${torsoTop - 25} 498 ${torsoTop + 82} Q 448 ${torsoTop + 128} 334 ${torsoTop + 115} Z`} />
        </g>
      )}

      {/* Stick Body, Arms & Legs */}
      <g stroke={ink} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* Spine */}
        <line x1="300" y1={headY + headR} x2="300" y2={hipY} />
        {/* Left arm (relaxed/hip) */}
        <polyline points={`300,${torsoTop + 34} 214,${torsoTop + 115} 238,${torsoTop + 178}`} />
        {/* Right arm (raised to hold prop or wave) */}
        <polyline
          points={
            traits.propItem !== 'none'
              ? `300,${torsoTop + 34} 374,${torsoTop + 110} 432,${headY + 172}`
              : `300,${torsoTop + 34} 388,${torsoTop + 98} 418,${torsoTop + 56}`
          }
        />
        {/* Legs */}
        <polyline points={`300,${hipY} 244,${hipY + 95} 226,668`} />
        <polyline points={`300,${hipY} 356,${hipY + 95} 374,668`} />
        {/* Simple shoes */}
        <line x1="226" y1="668" x2="196" y2="668" />
        <line x1="374" y1="668" x2="404" y2="668" />
      </g>

      {/* Outfit draped on stick figure */}
      {renderStickOutfit()}

      {/* Scarf */}
      {traits.accessories.includes('scarf') && (
        <g stroke={ink} strokeWidth="4.5" fill={accent}>
          <rect x="256" y={headY + headR - 4} width="88" height="22" rx="10" />
          <path d={`M 322 ${headY + headR + 14} L 368 ${headY + headR + 82} L 336 ${headY + headR + 88} L 304 ${headY + headR + 16} Z`} />
        </g>
      )}

      {/* Held Prop */}
      {renderStickProp()}

      {/* Elf Ears */}
      {traits.fantasyFeatures.includes('elf_ears') && (
        <g fill={traits.skinTone} stroke={ink} strokeWidth="5" strokeLinejoin="round">
          <polygon points={`${300 - headR + 2},${headY - 8} ${300 - headR - 44},${headY - 26} ${300 - headR + 4},${headY + 18}`} />
          <polygon points={`${300 + headR - 2},${headY - 8} ${300 + headR + 44},${headY - 26} ${300 + headR - 4},${headY + 18}`} />
        </g>
      )}

      {/* Stickman Head */}
      <circle cx="300" cy={headY} r={headR} fill={shadeHex(traits.skinTone, 0.35)} stroke={ink} strokeWidth="7" />

      {/* Hair */}
      {renderStickHair()}

      {/* Horns / Animal Ears */}
      {(traits.fantasyFeatures.includes('demon_horns') || traits.fantasyFeatures.includes('dragon_horns')) && (
        <g fill={traits.fantasyFeatures.includes('dragon_horns') ? accent : '#27272a'} stroke={ink} strokeWidth="4.5">
          <path d={`M 254 ${headY - 56} Q 222 ${headY - 108} 248 ${headY - 128} Q 256 ${headY - 94} 274 ${headY - 64} Z`} />
          <path d={`M 346 ${headY - 56} Q 378 ${headY - 108} 352 ${headY - 128} Q 344 ${headY - 94} 326 ${headY - 64} Z`} />
        </g>
      )}
      {(traits.fantasyFeatures.includes('cat_ears') || traits.fantasyFeatures.includes('fox_ears')) && (
        <g fill={hair} stroke={ink} strokeWidth="4.5">
          <polygon points={`242,${headY - 52} 226,${headY - 114} 282,${headY - 68}`} />
          <polygon points={`358,${headY - 52} 374,${headY - 114} 318,${headY - 68}`} />
        </g>
      )}

      {/* Face Details */}
      {traits.facialMarks.includes('blush') && (
        <g fill="#f472b6" opacity="0.55">
          <ellipse cx="256" cy={headY + 14} rx="14" ry="7" />
          <ellipse cx="344" cy={headY + 14} rx="14" ry="7" />
        </g>
      )}

      {/* Expressive Stickman Eyes */}
      <g>
        <circle cx="274" cy={headY - 4} r="10.5" fill={eyeL} stroke={ink} strokeWidth="3.5" />
        <circle cx="271" cy={headY - 7} r="3.5" fill="#ffffff" />
        <circle cx="326" cy={headY - 4} r="10.5" fill={eyeR} stroke={ink} strokeWidth="3.5" />
        <circle cx="323" cy={headY - 7} r="3.5" fill="#ffffff" />
      </g>

      {/* Eyebrows */}
      <g stroke={ink} strokeWidth="4.5" strokeLinecap="round">
        {traits.expression === 'fierce' || traits.expression === 'cold' ? (
          <>
            <line x1="258" y1={headY - 24} x2="288" y2={headY - 18} />
            <line x1="342" y1={headY - 24} x2="312" y2={headY - 18} />
          </>
        ) : traits.expression === 'melancholy' ? (
          <>
            <line x1="258" y1={headY - 18} x2="288" y2={headY - 24} />
            <line x1="342" y1={headY - 18} x2="312" y2={headY - 24} />
          </>
        ) : (
          <>
            <path d={`M 260 ${headY - 22} Q 274 ${headY - 28} 288 ${headY - 22}`} fill="none" />
            <path d={`M 312 ${headY - 22} Q 326 ${headY - 28} 340 ${headY - 22}`} fill="none" />
          </>
        )}
      </g>

      {renderStickMouth()}

      {/* Scar / Eyepatch / Beard / Mask */}
      {(traits.facialMarks.includes('scar_eye') || traits.facialMarks.includes('scar_cheek')) && (
        <path d={`M 264 ${headY - 22} L 280 ${headY + 18}`} stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
      )}
      {traits.facialMarks.includes('eyepatch') && (
        <g stroke={ink} strokeWidth="4">
          <line x1="234" y1={headY - 22} x2="352" y2={headY + 12} />
          <circle cx="274" cy={headY - 4} r="15" fill="#18181b" />
        </g>
      )}
      {(traits.facialMarks.includes('beard_full') || traits.facialMarks.includes('beard_long')) && (
        <path
          d={`M 254 ${headY + 34} Q 300 ${headY + (traits.facialMarks.includes('beard_long') ? 128 : 88)} 346 ${headY + 34} Q 300 ${headY + 58} 254 ${headY + 34} Z`}
          fill={hair}
          stroke={ink}
          strokeWidth="4.5"
        />
      )}
      {traits.facialMarks.includes('half_mask') && (
        <path d={`M 238 ${headY + 12} Q 300 ${headY + 4} 362 ${headY + 12} Q 354 ${headY + 66} 300 ${headY + 70} Q 246 ${headY + 66} 238 ${headY + 12} Z`} fill={shadeHex(outfit, -0.35)} stroke={ink} strokeWidth="4.5" />
      )}

      {/* Accessories: Glasses / Crown / Hats */}
      {(traits.accessories.includes('glasses_round') || traits.accessories.includes('glasses_rect')) && (
        <g fill="rgba(255,255,255,0.35)" stroke={ink} strokeWidth="4">
          <circle cx="274" cy={headY - 4} r="19" />
          <circle cx="326" cy={headY - 4} r="19" />
          <line x1="293" y1={headY - 4} x2="307" y2={headY - 4} />
        </g>
      )}
      {traits.accessories.includes('crown') && (
        <polygon
          points={`254,${headY - 62} 248,${headY - 102} 276,${headY - 82} 300,${headY - 110} 324,${headY - 82} 352,${headY - 102} 346,${headY - 62}`}
          fill="#facc15"
          stroke={ink}
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      )}
      {traits.accessories.includes('hat_witch') && (
        <g fill={shadeHex(outfit, -0.35)} stroke={ink} strokeWidth="5" strokeLinejoin="round">
          <ellipse cx="300" cy={headY - 62} rx="98" ry="18" />
          <path d={`M 244 ${headY - 64} Q 294 ${headY - 165} 348 ${headY - 178} L 354 ${headY - 64} Z`} />
        </g>
      )}
      {traits.accessories.includes('hat_bamboo') && (
        <path d={`M 180 ${headY - 54} L 300 ${headY - 134} L 420 ${headY - 54} Q 300 ${headY - 36} 180 ${headY - 54} Z`} fill="#d9b26f" stroke={ink} strokeWidth="5" strokeLinejoin="round" />
      )}

      {/* Style Stamp in Bottom Corner */}
      <text x="560" y="732" textAnchor="end" fontFamily="monospace" fontSize="14" fill="#78716c" opacity="0.7">
        SKETCH · STICKMAN
      </text>
    </svg>
  );
};

