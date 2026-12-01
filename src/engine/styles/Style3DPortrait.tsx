import React, { useId } from 'react';
import type { CharacterVisualTraits } from '../../../shared/types';
import { ATMOSPHERE_PALETTES, mixHex, seededRand, shadeHex } from './colorUtils';

interface Props {
  traits: CharacterVisualTraits;
  className?: string;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

/**
 * Stylized 3D CGI Render (Pixar / Blender 3D aesthetic):
 * Zero hard black outlines — volume is sculpted with spherical radial lighting,
 * subsurface scattering glow, ambient occlusion drop shadows, glossy 3D eyes, and crisp rim lighting.
 */
export const Style3DPortrait: React.FC<Props> = ({ traits, className = '', svgRef }) => {
  const reactUid = useId().replace(/:/g, '');
  const uid = `${reactUid}_3d_${traits.seed}`;
  const id = (n: string) => `${uid}_${n}`;
  const bg = ATMOSPHERE_PALETTES[traits.atmosphere];

  const isMale = traits.gender === 'male';
  const isChild = traits.ageGroup === 'child';

  const skin = traits.skinTone;
  const skinLight = shadeHex(skin, 0.34);
  const skinMid = skin;
  const skinShade = mixHex(skin, '#7a3f3a', 0.34);
  const skinSss = mixHex(skin, '#e86f68', 0.42); // subsurface scattering warmth

  const hair = traits.hairColor;
  const hairSpec = shadeHex(hair, 0.56);
  const hairShade = shadeHex(hair, -0.48);
  const hairDeep = shadeHex(hair, -0.72);

  const outfit = traits.outfitPrimaryColor;
  const outfitLt = shadeHex(outfit, 0.32);
  const outfitDk = shadeHex(outfit, -0.45);
  const accent = traits.outfitAccentColor;
  const accentLt = shadeHex(accent, 0.48);
  const accentDk = shadeHex(accent, -0.38);

  const eyeL = traits.eyeColor;
  const eyeR = traits.eyeColorSecondary || traits.eyeColor;

  const bokeh = Array.from({ length: 12 }, (_, i) => ({
    x: Math.round(seededRand(traits.seed, i * 3 + 1) * 560 + 20),
    y: Math.round(seededRand(traits.seed, i * 3 + 2) * 700 + 20),
    r: Math.round(seededRand(traits.seed, i * 3 + 3) * 32 + 12),
    op: Number((seededRand(traits.seed, i * 3 + 4) * 0.25 + 0.08).toFixed(2)),
  }));

  const render3DEye = (side: 'left' | 'right', irisHex: string) => {
    const cx = side === 'left' ? 248 : 352;
    const cy = 312;
    const irisDk = shadeHex(irisHex, -0.5);
    const irisLt = shadeHex(irisHex, 0.48);

    return (
      <g key={side}>
        {/* Deep sculpted eye socket AO */}
        <ellipse cx={cx} cy={cy + 3} rx="36" ry="22" fill={skinShade} opacity="0.34" filter={`url(#${id('softBlur')})`} />
        {/* 3D Spherical Eyeball (softer relaxed almond aperture) */}
        <ellipse cx={cx} cy={cy} rx="29" ry="19" fill={`url(#${id('sclera3d')})`} />
        {/* Glossy Cornea & Iris */}
        <circle cx={cx} cy={cy + 1} r="15.5" fill={`url(#${id(`iris3d_${side}`)})`} />
        <defs>
          <radialGradient id={id(`iris3d_${side}`)} cx="42%" cy="38%" r="60%">
            <stop offset="0%" stopColor={irisDk} />
            <stop offset="52%" stopColor={irisHex} />
            <stop offset="86%" stopColor={irisLt} />
            <stop offset="100%" stopColor={irisDk} />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={cy + 1} r="8.2" fill="#0d0b14" />
        {/* Soft studio softbox reflection on wet 3D cornea */}
        <ellipse cx={cx - 6.5} cy={cy - 6} rx="5.5" ry="4" transform={`rotate(-18 ${cx - 6.5} ${cy - 6})`} fill="#ffffff" opacity="0.95" />
        <circle cx={cx + 7.5} cy={cy + 6.5} r="2.6" fill={bg.glow} opacity="0.82" />
        {/* Soft sculpted 3D upper eyelid rim */}
        <path
          d={`M ${cx - 32} ${cy + 2} Q ${cx} ${cy - 28} ${cx + 32} ${cy + 2}`}
          fill="none"
          stroke={shadeHex(hairDeep, 0.08)}
          strokeWidth={isMale ? 4.5 : 6}
          strokeLinecap="round"
        />
        <path
          d={`M ${cx - 26} ${cy - 18} Q ${cx} ${cy - 32} ${cx + 26} ${cy - 18}`}
          fill="none"
          stroke={skinShade}
          strokeWidth="2.4"
          opacity="0.55"
          strokeLinecap="round"
        />
      </g>
    );
  };

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 600 760"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
      role="img"
      aria-label="Chân dung nhân vật phong cách 3D Render"
    >
      <defs>
        <radialGradient id={id('bg3d')} cx="35%" cy="28%" r="78%">
          <stop offset="0%" stopColor={bg.bot} />
          <stop offset="52%" stopColor={bg.mid} />
          <stop offset="100%" stopColor={bg.top} />
        </radialGradient>

        {/* Sculpted 3D skin sphere gradient */}
        <radialGradient id={id('skin3d')} cx="36%" cy="32%" r="68%">
          <stop offset="0%" stopColor={skinLight} />
          <stop offset="52%" stopColor={skinMid} />
          <stop offset="86%" stopColor={skinShade} />
          <stop offset="100%" stopColor={mixHex(skinShade, bg.accent, 0.35)} />
        </radialGradient>

        <radialGradient id={id('sclera3d')} cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="72%" stopColor="#e8ecf2" />
          <stop offset="100%" stopColor="#b6c0d1" />
        </radialGradient>

        <linearGradient id={id('hair3d')} x1="20%" y1="5%" x2="85%" y2="95%">
          <stop offset="0%" stopColor={hairSpec} />
          <stop offset="28%" stopColor={hair} />
          <stop offset="76%" stopColor={hairShade} />
          <stop offset="100%" stopColor={hairDeep} />
        </linearGradient>

        <linearGradient id={id('outfit3d')} x1="18%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={outfitLt} />
          <stop offset="48%" stopColor={outfit} />
          <stop offset="100%" stopColor={outfitDk} />
        </linearGradient>

        <linearGradient id={id('accent3d')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={accentLt} />
          <stop offset="50%" stopColor={accent} />
          <stop offset="100%" stopColor={accentDk} />
        </linearGradient>

        <filter id={id('aoShadow')} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="2" dy="10" stdDeviation="9" floodColor="#09070f" floodOpacity="0.42" />
        </filter>
        <filter id={id('softBlur')} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      {/* 3D Studio Bokeh Backdrop */}
      <rect width="600" height="760" fill={`url(#${id('bg3d')})`} />
      <g filter={`url(#${id('softBlur')})`}>
        {bokeh.map((b, i) => (
          <circle key={i} cx={b.x} cy={b.y} r={b.r} fill={i % 2 === 0 ? bg.glow : bg.accent} opacity={b.op} />
        ))}
      </g>

      {/* Halo / 3D Wings */}
      {traits.fantasyFeatures.includes('halo') && (
        <ellipse cx="300" cy="108" rx="92" ry="20" fill="none" stroke="#fef08a" strokeWidth="10" filter={`url(#${id('aoShadow')})`} />
      )}
      {(traits.fantasyFeatures.includes('wings_dark') ||
        traits.fantasyFeatures.includes('wings_light')) && (
        <g
          fill={traits.fantasyFeatures.includes('wings_dark') ? '#231f2e' : '#eef2ff'}
          filter={`url(#${id('aoShadow')})`}
        >
          <path d="M 235 510 C 120 420, 46 310, 22 232 C 52 340, 88 430, 146 510 C 90 486, 56 446, 38 408 C 72 512, 134 578, 226 600 Z" />
          <path d="M 365 510 C 480 420, 554 310, 578 232 C 548 340, 512 430, 454 510 C 510 486, 544 446, 562 408 C 528 512, 466 578, 374 600 Z" />
        </g>
      )}

      {/* Volumetric Back Hair */}
      {traits.hairStyle !== 'bald' && (
        <g fill={`url(#${id('hair3d')})`} filter={`url(#${id('aoShadow')})`}>
          {traits.hairStyle === 'ancient_bun' && (
            <>
              <ellipse cx="300" cy="126" rx="48" ry="40" />
              <ellipse cx="300" cy="150" rx="50" ry="12" fill={`url(#${id('accent3d')})`} />
            </>
          )}
          {traits.hairStyle === 'twin_tails' && (
            <>
              <path d="M 205 215 C 122 240, 96 420, 146 660 C 180 560, 178 395, 222 252 Z" />
              <path d="M 395 215 C 478 240, 504 420, 454 660 C 420 560, 422 395, 378 252 Z" />
            </>
          )}
          {traits.hairStyle === 'high_ponytail' && (
            <path d="M 318 148 C 422 122, 488 230, 452 570 C 402 470, 405 290, 326 196 Z" />
          )}
          {traits.hairStyle === 'long_straight' ||
          traits.hairStyle === 'long_wavy' ||
          traits.hairStyle === 'ancient_bun' ||
          traits.hairStyle === 'braid' ? (
            <path d="M 186 250 C 160 365, 146 530, 138 760 L 462 760 C 454 530, 440 365, 414 250 C 398 158, 355 128, 300 128 C 245 128, 202 158, 186 250 Z" />
          ) : (
            <path d="M 192 260 C 186 168, 236 130, 300 130 C 364 130, 414 168, 408 260 C 408 326, 396 382, 382 408 L 218 408 C 204 382, 192 326, 192 260 Z" />
          )}
        </g>
      )}

      {/* 3D Prop Behind Shoulder */}
      {traits.propItem === 'sword' && (
        <g transform="translate(468, 215) rotate(14)" filter={`url(#${id('aoShadow')})`}>
          <polygon points="0,-165 13,185 0,206 -13,185" fill="#e2e8f0" />
          <polygon points="0,-165 13,185 0,206" fill="#94a3b8" opacity="0.65" />
          <ellipse cx="0" cy="186" rx="38" ry="12" fill={`url(#${id('accent3d')})`} />
        </g>
      )}
      {traits.propItem === 'staff' && (
        <g transform="translate(486, 180) rotate(8)" filter={`url(#${id('aoShadow')})`}>
          <rect x="-8" y="55" width="16" height="515" rx="8" fill="#5c3d2e" />
          <circle cx="0" cy="36" r="44" fill="none" stroke={`url(#${id('accent3d')})`} strokeWidth="9" />
          <circle cx="0" cy="36" r="24" fill={bg.glow} />
        </g>
      )}

      {/* 3D Sculpted Torso, Neck & Outfit */}
      <g filter={`url(#${id('aoShadow')})`}>
        {/* Cylindrical 3D Neck */}
        <path
          d={`M ${isMale ? 260 : 268} 400 L ${isMale ? 256 : 264} 525 Q 300 554 ${isMale ? 344 : 336} 525 L ${isMale ? 340 : 332} 400 Z`}
          fill={`url(#${id('skin3d')})`}
        />
        {/* Deep soft chin cast shadow */}
        <ellipse cx="300" cy="436" rx="46" ry="26" fill="#3a191c" opacity="0.32" filter={`url(#${id('softBlur')})`} />

        {/* Padded 3D Shoulders & Outfit */}
        <path
          d={`M ${isMale ? 105 : 132} 760 L ${isMale ? 136 : 162} 538 Q ${isMale ? 164 : 186} 482 252 478 L 348 478 Q ${isMale ? 436 : 414} 482 ${isMale ? 464 : 438} 538 L ${isMale ? 495 : 468} 760 Z`}
          fill={`url(#${id('outfit3d')})`}
        />

        {/* Outfit-specific 3D sculptural trim */}
        {traits.outfitStyle === 'fantasy_armor' ? (
          <g>
            <ellipse cx="182" cy="524" rx="56" ry="44" fill={`url(#${id('outfit3d')})`} stroke={`url(#${id('accent3d')})`} strokeWidth="5" />
            <ellipse cx="418" cy="524" rx="56" ry="44" fill={`url(#${id('outfit3d')})`} stroke={`url(#${id('accent3d')})`} strokeWidth="5" />
            <polygon points="300,554 322,588 300,622 278,588" fill={`url(#${id('accent3d')})`} />
          </g>
        ) : traits.outfitStyle === 'modern_suit' || traits.outfitStyle === 'school_uniform' ? (
          <g>
            <polygon points="262,478 300,636 338,478" fill="#f8fafc" />
            <polygon points="292,494 308,494 316,612 300,636 284,612" fill={`url(#${id('accent3d')})`} />
          </g>
        ) : (
          <g>
            <path d="M 248 478 L 300 578 L 352 478 L 336 476 L 300 546 L 264 476 Z" fill="#f8f5f0" opacity="0.92" />
            <path d="M 240 480 L 320 638 L 342 638 L 262 478 Z" fill={`url(#${id('accent3d')})`} />
          </g>
        )}

        {/* 3D Rim Light along right shoulder */}
        <path
          d={`M 358 482 Q ${isMale ? 434 : 412} 486 ${isMale ? 460 : 434} 540`}
          fill="none"
          stroke={bg.glow}
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>

      {/* 3D Ears */}
      {traits.fantasyFeatures.includes('elf_ears') ? (
        <g fill={`url(#${id('skin3d')})`} filter={`url(#${id('aoShadow')})`}>
          <path d="M 212 306 L 148 278 Q 180 336 212 346 Z" />
          <path d="M 388 306 L 452 278 Q 420 336 388 346 Z" />
        </g>
      ) : (
        <g fill={`url(#${id('skin3d')})`}>
          <ellipse cx="206" cy="326" rx="15" ry="24" />
          <ellipse cx="394" cy="326" rx="15" ry="24" />
        </g>
      )}

      {/* 3D Sculpted Head Sphere (Zero hard outline!) */}
      <g filter={`url(#${id('aoShadow')})`}>
        <path
          d={`M 208 282 C 208 205, 246 180, 300 180 C 354 180, 392 205, 392 282 C 392 358, 362 ${isChild ? 426 : 436}, 300 ${isChild ? 434 : 444} C 238 ${isChild ? 426 : 436}, 208 358, 208 282 Z`}
          fill={`url(#${id('skin3d')})`}
        />
        {/* Subsurface Scattering Warmth on Cheeks & Nose Tip */}
        <ellipse cx="240" cy="356" rx="34" ry="20" fill={skinSss} opacity="0.34" filter={`url(#${id('softBlur')})`} />
        <ellipse cx="360" cy="356" rx="34" ry="20" fill={skinSss} opacity="0.34" filter={`url(#${id('softBlur')})`} />
        {/* 3D Sculpted Nose Volume (Highlight + Undershadow) */}
        <ellipse cx="300" cy="354" rx="13" ry="8" fill={skinShade} opacity="0.35" filter={`url(#${id('softBlur')})`} />
        <ellipse cx="298" cy="348" rx="9" ry="6.5" fill={skinLight} opacity="0.8" />
        {/* 3D Cheek Rim Light */}
        <path d="M 386 294 C 388 352, 364 404, 326 430" fill="none" stroke={bg.glow} strokeWidth="4.5" strokeLinecap="round" opacity="0.48" />
      </g>

      {/* 3D Eyes, Soft Brows & Sculpted Lips */}
      {render3DEye('left', eyeL)}
      {render3DEye('right', eyeR)}

      {/* Sculpted 3D Eyebrows */}
      <g stroke={hairShade} strokeWidth={isMale ? 7 : 5} strokeLinecap="round" fill="none" filter={`url(#${id('aoShadow')})`}>
        <path d={traits.expression === 'fierce' ? 'M 274 282 Q 248 272 222 268' : 'M 274 276 Q 248 266 222 276'} />
        <path d={traits.expression === 'fierce' ? 'M 326 282 Q 352 272 378 268' : 'M 326 276 Q 352 266 378 276'} />
      </g>

      {/* Sculpted 3D Lips */}
      <g>
        <ellipse cx="300" cy="396" rx="18" ry="6" fill={skinSss} opacity="0.52" />
        <path
          d={
            traits.expression === 'cheerful' || traits.expression === 'gentle_smile'
              ? 'M 278 388 Q 300 404 322 388'
              : traits.expression === 'smirk'
                ? 'M 282 392 Q 304 394 322 382'
                : traits.expression === 'melancholy'
                  ? 'M 284 396 Q 300 386 316 396'
                  : 'M 283 391 Q 300 395 317 391'
          }
          fill="none"
          stroke={mixHex(skinShade, '#8f303d', 0.55)}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <ellipse cx="300" cy="399" rx="9" ry="2.6" fill="#ffffff" opacity="0.4" />
      </g>

      {/* Facial Marks */}
      {(traits.facialMarks.includes('scar_eye') || traits.facialMarks.includes('scar_cheek')) && (
        <path d="M 244 276 L 260 344" stroke="#b91c1c" strokeWidth="4" strokeLinecap="round" opacity="0.72" />
      )}
      {traits.facialMarks.includes('eyepatch') && (
        <g filter={`url(#${id('aoShadow')})`}>
          <line x1="204" y1="274" x2="310" y2="322" stroke="#18181b" strokeWidth="7" />
          <ellipse cx="248" cy="312" rx="34" ry="28" fill="#18181b" />
        </g>
      )}
      {(traits.facialMarks.includes('beard_full') || traits.facialMarks.includes('beard_long')) && (
        <path
          d={`M 218 358 Q 300 404 382 358 C 378 ${traits.facialMarks.includes('beard_long') ? 515 : 445}, 340 ${traits.facialMarks.includes('beard_long') ? 548 : 464}, 300 ${traits.facialMarks.includes('beard_long') ? 556 : 468} C 260 ${traits.facialMarks.includes('beard_long') ? 548 : 464}, 222 ${traits.facialMarks.includes('beard_long') ? 515 : 445}, 218 358 Z`}
          fill={`url(#${id('hair3d')})`}
          filter={`url(#${id('aoShadow')})`}
        />
      )}

      {/* Sculpted Volumetric Multi-Lock 3D Front Hair (Pixar / Stylized 3D strands — no plastic veil!) */}
      {traits.hairStyle !== 'bald' && (
        <g filter={`url(#${id('aoShadow')})`}>
          {/* Sculpted cheek-framing volumetric 3D locks */}
          <path d="M 206 236 C 182 316, 184 428, 218 518 C 214 438, 218 358, 224 276 Z" fill={`url(#${id('hair3d')})`} />
          <path d="M 394 236 C 418 316, 416 428, 382 518 C 386 438, 382 358, 376 276 Z" fill={`url(#${id('hair3d')})`} />
          {/* Layered sculpted 3D bangs clumps */}
          <path
            d="M 188 286 C 184 176, 234 132, 300 132 C 366 132, 416 176, 412 286 L 398 316 L 382 262 L 366 298 L 348 242 C 326 278, 302 296, 266 298 L 284 264 L 246 294 L 260 248 L 224 286 L 204 316 Z"
            fill={`url(#${id('hair3d')})`}
          />
          {/* Individual raised central sculpted hair strands */}
          <path d="M 304 146 Q 272 198 266 278 Q 290 244 304 186 Z" fill={hairSpec} opacity="0.28" />
          <path d="M 304 146 Q 344 196 364 268 Q 342 232 314 182 Z" fill={hairShade} opacity="0.24" />
          {/* Glossy 3D crown highlight */}
          <path d="M 226 196 Q 272 168 344 186" fill="none" stroke="#ffffff" strokeWidth="8" strokeLinecap="round" opacity="0.32" filter={`url(#${id('softBlur')})`} />
        </g>
      )}

      {/* 3D Horns / Cat-Fox Ears / Crown / Glasses */}
      {(traits.fantasyFeatures.includes('demon_horns') ||
        traits.fantasyFeatures.includes('dragon_horns')) && (
        <g fill={traits.fantasyFeatures.includes('dragon_horns') ? `url(#${id('accent3d')})` : '#2a1624'} filter={`url(#${id('aoShadow')})`}>
          <path d="M 228 192 C 186 162, 178 108, 206 78 C 208 122, 228 152, 256 174 Z" />
          <path d="M 372 192 C 414 162, 422 108, 394 78 C 392 122, 372 152, 344 174 Z" />
        </g>
      )}
      {(traits.fantasyFeatures.includes('cat_ears') ||
        traits.fantasyFeatures.includes('fox_ears')) && (
        <g filter={`url(#${id('aoShadow')})`}>
          <polygon points="208,192 182,100 266,158" fill={`url(#${id('hair3d')})`} />
          <polygon points="216,182 198,124 252,160" fill="#f9c6cf" />
          <polygon points="392,192 418,100 334,158" fill={`url(#${id('hair3d')})`} />
          <polygon points="384,182 402,124 348,160" fill="#f9c6cf" />
        </g>
      )}
      {traits.accessories.includes('crown') && (
        <polygon
          points="236,158 226,110 266,138 300,96 334,138 374,110 364,158"
          fill={`url(#${id('accent3d')})`}
          filter={`url(#${id('aoShadow')})`}
        />
      )}
      {(traits.accessories.includes('glasses_round') ||
        traits.accessories.includes('glasses_rect')) && (
        <g fill="rgba(255,255,255,0.16)" stroke="#cbd5e1" strokeWidth="4" filter={`url(#${id('aoShadow')})`}>
          <circle cx="248" cy="312" r="34" />
          <circle cx="352" cy="312" r="34" />
          <path d="M 282 312 Q 300 304 318 312" fill="none" />
        </g>
      )}
    </svg>
  );
};

