import React, { useId } from 'react';
import type { CharacterVisualTraits } from '../../shared/types';
import {
  ATMOSPHERE_PALETTES,
  hexLuminance,
  mixHex,
  saturateHex,
  seededRand,
  shadeHex,
} from './styles/colorUtils';
import { StickmanPortrait } from './styles/StickmanPortrait';
import { PixelArtPortrait } from './styles/PixelArtPortrait';
import { ChibiPortrait } from './styles/ChibiPortrait';
import { Style3DPortrait } from './styles/Style3DPortrait';

interface CharacterPortraitProps {
  traits: CharacterVisualTraits;
  className?: string;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

export async function exportSvgToPngDataUrl(svgEl: SVGSVGElement): Promise<string> {
  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(svgEl);
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1140;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas không khả dụng');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({
  traits,
  className = '',
  svgRef,
}) => {
  // Dispatch to dedicated unmistakable visual engines for Stickman, Pixel Art, Chibi, and 3D CGI
  if (traits.artStyle === 'stickman') {
    return <StickmanPortrait traits={traits} className={className} svgRef={svgRef} />;
  }
  if (traits.artStyle === 'pixel_art') {
    return <PixelArtPortrait traits={traits} className={className} svgRef={svgRef} />;
  }
  if (traits.artStyle === 'chibi') {
    return <ChibiPortrait traits={traits} className={className} svgRef={svgRef} />;
  }
  if (traits.artStyle === 'style_3d') {
    return <Style3DPortrait traits={traits} className={className} svgRef={svgRef} />;
  }

  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `${uid}_${name}`;

  const isManga = traits.artStyle === 'manga';
  const is2DAnim = traits.artStyle === 'animation_2d';
  const isInkWash = traits.artStyle === 'ink_wash';
  const isOil = traits.artStyle === 'fantasy_oil';

  const isMale = traits.gender === 'male';
  const isFemale = traits.gender === 'female';
  const isChild = traits.ageGroup === 'child';
  const isElder = traits.ageGroup === 'elder';

  // Style-aware color pipeline:
  // - Manga: Authentic black-and-white Japanese ink + screentone grays
  // - 2D Animation: Vivid saturated cel-shaded cartoon palette
  // - Anime / Ink Wash / Fantasy Oil: Harmonious painterly gradients
  const toStyleColor = (hex: string, role: 'skin' | 'hair' | 'outfit' | 'accent' | 'eye'): string => {
    if (isManga) {
      const lum = hexLuminance(hex);
      if (role === 'skin') return lum < 0.45 ? '#d4d4d8' : '#fafafa';
      if (role === 'hair') return lum > 0.72 ? '#f4f4f5' : lum > 0.42 ? '#71717a' : '#141417';
      if (role === 'eye') return lum > 0.65 ? '#a1a1aa' : '#18181b';
      if (role === 'accent') return lum > 0.55 ? '#e4e4e7' : '#3f3f46';
      return lum > 0.68 ? '#e4e4e7' : lum > 0.35 ? '#71717a' : '#18181b';
    }
    if (is2DAnim) {
      return role === 'skin' ? hex : saturateHex(hex, 0.32);
    }
    if (isInkWash) {
      return mixHex(hex, '#d8d0c0', role === 'skin' ? 0.08 : 0.22);
    }
    return hex;
  };

  const skinBase = toStyleColor(traits.skinTone, 'skin');
  const skinShadow = isManga ? '#d4d4d8' : mixHex(skinBase, '#8d4d42', 0.28);
  const skinDeepShadow = isManga ? '#a1a1aa' : mixHex(skinBase, '#6e3432', 0.42);
  const skinHighlight = isManga ? '#ffffff' : shadeHex(skinBase, 0.25);

  const hairBase = toStyleColor(traits.hairColor, 'hair');
  const hairDark = isManga ? (hexLuminance(traits.hairColor) > 0.72 ? '#d4d4d8' : '#09090b') : shadeHex(hairBase, -0.45);
  const hairDeep = isManga ? '#09090b' : shadeHex(hairBase, -0.68);
  const hairLight = isManga ? '#e4e4e7' : shadeHex(hairBase, 0.28);
  const hairSheen = isManga ? '#ffffff' : shadeHex(traits.hairHighlightColor || hairBase, 0.52);
  const hairTip = isManga ? hairDark : traits.hairHighlightColor || hairDark;

  const outfitPrimary = toStyleColor(traits.outfitPrimaryColor, 'outfit');
  const outfitDark = isManga ? '#18181b' : shadeHex(outfitPrimary, -0.42);
  const outfitLight = isManga ? '#d4d4d8' : shadeHex(outfitPrimary, 0.2);
  const outfitAccent = toStyleColor(traits.outfitAccentColor, 'accent');
  const outfitAccentDark = isManga ? '#27272a' : shadeHex(outfitAccent, -0.32);
  const outfitAccentLight = isManga ? '#ffffff' : shadeHex(outfitAccent, 0.35);

  const eyeLeft = toStyleColor(traits.eyeColor, 'eye');
  const eyeRight = toStyleColor(traits.eyeColorSecondary || traits.eyeColor, 'eye');

  // Outline styling by artStyle
  const lineColor = isManga
    ? '#09090b'
    : is2DAnim
      ? '#14111a'
      : isInkWash
        ? '#1d1b18'
        : isOil
          ? '#261a19'
          : '#231c28';

  const strokeW = isManga ? 3.2 : is2DAnim ? 4.4 : isInkWash ? 2.4 : isOil ? 1.5 : 2.1;

  // Atmosphere color themes (overridden for pure B&W Manga and warm Rice-Paper Ink Wash)
  const rawBg = ATMOSPHERE_PALETTES[traits.atmosphere];
  const bg = isManga
    ? { top: '#ffffff', mid: '#f4f4f5', bot: '#e4e4e7', glow: '#ffffff', accent: '#18181b' }
    : isInkWash
      ? { top: '#ebe5d8', mid: '#f3eee2', bot: '#ddd5c4', glow: '#ffffff', accent: '#57534e' }
      : is2DAnim
        ? {
            top: saturateHex(rawBg.mid, 0.35),
            mid: saturateHex(rawBg.bot, 0.3),
            bot: shadeHex(saturateHex(rawBg.accent, 0.25), 0.22),
            glow: rawBg.glow,
            accent: rawBg.accent,
          }
        : rawBg;

  // Anatomical proportions
  const neckHalfW = isMale ? 40 : isChild ? 27 : 31;
  const shoulderHalfW = isMale ? 172 : isChild ? 118 : isFemale ? 136 : 150;
  const shoulderY = isChild ? 512 : 492;

  // Face path based on faceShape & gender
  const faceW =
    traits.faceShape === 'round'
      ? 92
      : traits.faceShape === 'angular'
        ? 88
        : traits.faceShape === 'sharp'
          ? 82
          : 85;
  const chinY = isChild ? 418 : isMale ? 434 : 426;
  const jawY = isMale ? 378 : 372;
  const jawX = traits.faceShape === 'angular' ? faceW - 5 : traits.faceShape === 'sharp' ? faceW - 18 : faceW - 11;

  const facePath = `
    M ${300 - faceW} 275
    C ${300 - faceW} 210, ${300 - 65} 186, 300 186
    C ${300 + 65} 186, ${300 + faceW} 210, ${300 + faceW} 275
    C ${300 + faceW} 325, ${300 + jawX} ${jawY}, ${300 + (isMale ? 24 : 16)} ${chinY - 10}
    Q 300 ${chinY + 6} ${300 - (isMale ? 24 : 16)} ${chinY - 10}
    C ${300 - jawX} ${jawY}, ${300 - faceW} 325, ${300 - faceW} 275
    Z
  `;

  // Deterministic atmospheric particles
  const particles = Array.from({ length: 18 }, (_, i) => ({
    x: Math.round(seededRand(traits.seed, i * 3 + 1) * 560 + 20),
    y: Math.round(seededRand(traits.seed, i * 3 + 2) * 720 + 20),
    r: Number((seededRand(traits.seed, i * 3 + 3) * 4.5 + 1.5).toFixed(1)),
    rot: Math.round(seededRand(traits.seed, i * 3 + 4) * 360),
    op: Number((seededRand(traits.seed, i * 3 + 5) * 0.55 + 0.25).toFixed(2)),
  }));

  // Render an individual detailed eye
  const renderEye = (side: 'left' | 'right', irisHex: string) => {
    const cx = side === 'left' ? 256 : 344;
    const cy = isChild ? 314 : 308;
    const dir = side === 'left' ? -1 : 1; // outer direction
    const irisDark = shadeHex(irisHex, -0.45);
    const irisBright = shadeHex(irisHex, 0.42);
    const eyeClipId = id(`eyeClip_${side}`);
    const irisGradId = id(`irisGrad_${side}`);

    // Shape tuning
    const eyeH =
      traits.eyeShape === 'round'
        ? 17
        : traits.eyeShape === 'narrow'
          ? 10.5
          : traits.eyeShape === 'sharp_phoenix'
            ? 12.5
            : 14.5;
    const outerLift =
      traits.eyeShape === 'sharp_phoenix'
        ? -5.5
        : traits.eyeShape === 'gentle_droop'
          ? 4.5
          : traits.expression === 'cold' || traits.expression === 'fierce'
            ? -2.5
            : -1;
    const halfW = traits.eyeShape === 'round' ? 21 : 23.5;

    const topLid = `M ${cx - dir * halfW} ${cy + 2} Q ${cx} ${cy - eyeH * 1.15} ${cx + dir * halfW} ${cy + outerLift}`;
    const botLid = `M ${cx - dir * (halfW - 3)} ${cy + 5} Q ${cx} ${cy + eyeH * 0.92} ${cx + dir * (halfW - 2)} ${cy + outerLift + 4}`;
    const scleraPath = `${topLid} Q ${cx + dir * (halfW - 2)} ${cy + eyeH * 0.6} ${cx} ${cy + eyeH * 0.85} Q ${cx - dir * (halfW - 3)} ${cy + eyeH * 0.65} ${cx - dir * halfW} ${cy + 2} Z`;

    const irisR = traits.eyeShape === 'round' ? 12.8 : traits.eyeShape === 'narrow' ? 10 : 11.4;
    const gazeShiftY = traits.expression === 'cold' || traits.expression === 'smirk' ? -1 : 0;

    return (
      <g key={side}>
        <defs>
          <clipPath id={eyeClipId}>
            <path d={scleraPath} />
          </clipPath>
          <radialGradient id={irisGradId} cx="50%" cy="42%" r="58%">
            <stop offset="0%" stopColor={irisDark} />
            <stop offset="48%" stopColor={irisHex} />
            <stop offset="85%" stopColor={irisBright} />
            <stop offset="100%" stopColor={irisDark} />
          </radialGradient>
        </defs>

        {/* Soft eye socket shadow */}
        <ellipse cx={cx} cy={cy - 4} rx={halfW + 3} ry={eyeH * 0.8} fill={skinShadow} opacity="0.22" />

        {/* Sclera */}
        <path d={scleraPath} fill="#fcfbfa" />

        {/* Clipped iris, pupil, upper shadow & catchlights */}
        <g clipPath={`url(#${eyeClipId})`}>
          {/* Top sclera shadow */}
          <rect x={cx - 30} y={cy - 22} width={60} height={15} fill="#cbd5e1" opacity="0.35" />

          {/* Iris */}
          <circle cx={cx} cy={cy + 1 + gazeShiftY} r={irisR} fill={`url(#${irisGradId})`} />
          <circle
            cx={cx}
            cy={cy + 1 + gazeShiftY}
            r={irisR}
            fill="none"
            stroke={irisDark}
            strokeWidth="1.6"
          />

          {/* Luminous lower iris crescent */}
          <path
            d={`M ${cx - irisR * 0.65} ${cy + 4 + gazeShiftY} Q ${cx} ${cy + irisR * 1.05 + gazeShiftY} ${cx + irisR * 0.65} ${cy + 4 + gazeShiftY}`}
            fill="none"
            stroke={irisBright}
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.72"
          />

          {/* Pupil */}
          <circle cx={cx} cy={cy + 1 + gazeShiftY} r={irisR * 0.44} fill="#14111c" />

          {/* Upper iris shadow for soulful depth */}
          <ellipse cx={cx} cy={cy - irisR * 0.65 + gazeShiftY} rx={irisR * 1.1} ry={irisR * 0.55} fill={irisDark} opacity="0.45" />

          {/* Catchlights */}
          <circle cx={cx - 4.2} cy={cy - 3.5 + gazeShiftY} r={traits.expression === 'cold' ? 2.2 : 3.2} fill="#ffffff" opacity="0.95" />
          <circle cx={cx + 4.5} cy={cy + 3.8 + gazeShiftY} r={1.6} fill="#ffffff" opacity="0.75" />
        </g>

        {/* Upper Eyelash Line */}
        <path
          d={topLid}
          fill="none"
          stroke={lineColor}
          strokeWidth={isFemale ? 3.8 : 2.8}
          strokeLinecap="round"
        />

        {/* Graceful outer wing lashes for female / androgynous */}
        {!isMale && (
          <path
            d={`M ${cx + dir * (halfW - 2)} ${cy + outerLift} Q ${cx + dir * (halfW + 6)} ${cy + outerLift - 3} ${cx + dir * (halfW + 7)} ${cy + outerLift - 6}`}
            fill="none"
            stroke={lineColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        )}

        {/* Double Eyelid Crease */}
        <path
          d={`M ${cx - dir * (halfW - 5)} ${cy - eyeH * 0.85} Q ${cx} ${cy - eyeH * 1.48} ${cx + dir * (halfW - 3)} ${cy + outerLift - 5}`}
          fill="none"
          stroke={skinDeepShadow}
          strokeWidth="1.25"
          opacity="0.65"
          strokeLinecap="round"
        />

        {/* Subtle lower lash line */}
        <path
          d={botLid}
          fill="none"
          stroke={lineColor}
          strokeWidth="1.15"
          opacity="0.55"
          strokeLinecap="round"
        />
      </g>
    );
  };

  // Eyebrows based on expression
  const renderEyebrows = () => {
    const browColor = traits.hairStyle === 'bald' ? '#3d3430' : shadeHex(hairBase, -0.2);
    const w = isMale ? 4.2 : 2.9;

    const getBrowPath = (side: 'left' | 'right') => {
      const xIn = side === 'left' ? 276 : 324;
      const xMid = side === 'left' ? 255 : 345;
      const xOut = side === 'left' ? 229 : 371;
      const yBase = isChild ? 286 : 278;

      switch (traits.expression) {
        case 'fierce':
          return `M ${xIn} ${yBase + 8} Q ${xMid} ${yBase - 3} ${xOut} ${yBase - 7}`;
        case 'cold':
          return `M ${xIn} ${yBase + 3} Q ${xMid} ${yBase - 1} ${xOut} ${yBase - 3}`;
        case 'melancholy':
        case 'shy':
          return `M ${xIn} ${yBase - 5} Q ${xMid} ${yBase - 2} ${xOut} ${yBase + 6}`;
        case 'smirk':
          return side === 'right'
            ? `M ${xIn} ${yBase + 2} Q ${xMid} ${yBase - 11} ${xOut} ${yBase - 5}`
            : `M ${xIn} ${yBase + 4} Q ${xMid} ${yBase - 1} ${xOut} ${yBase - 2}`;
        case 'cheerful':
        case 'gentle_smile':
          return `M ${xIn} ${yBase - 2} Q ${xMid} ${yBase - 9} ${xOut} ${yBase - 1}`;
        default:
          return `M ${xIn} ${yBase + 1} Q ${xMid} ${yBase - 6} ${xOut} ${yBase}`;
      }
    };

    return (
      <g stroke={browColor} strokeWidth={w} strokeLinecap="round" fill="none">
        <path d={getBrowPath('left')} />
        <path d={getBrowPath('right')} />
      </g>
    );
  };

  // Mouth based on expression
  const renderMouth = () => {
    const my = isChild ? 382 : 386;
    const lipTint = isFemale ? mixHex(skinBase, '#c85a64', 0.42) : mixHex(skinBase, '#9e5c55', 0.3);

    switch (traits.expression) {
      case 'cheerful':
        return (
          <g>
            <path
              d={`M 278 ${my - 2} Q 300 ${my + 22} 322 ${my - 2} Q 300 ${my + 4} 278 ${my - 2} Z`}
              fill="#b84a56"
              stroke={lineColor}
              strokeWidth="1.8"
            />
            <path d={`M 283 ${my - 1} Q 300 ${my + 5} 317 ${my - 1}`} stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
          </g>
        );
      case 'gentle_smile':
        return (
          <g>
            <path d={`M 282 ${my - 1} Q 300 ${my + 11} 318 ${my - 1}`} fill="none" stroke={lineColor} strokeWidth="2.1" strokeLinecap="round" />
            <path d={`M 290 ${my + 6} Q 300 ${my + 10} 310 ${my + 6}`} fill="none" stroke={lipTint} strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
          </g>
        );
      case 'smirk':
        return (
          <path
            d={`M 284 ${my + 3} Q 302 ${my + 4} 321 ${my - 6}`}
            fill="none"
            stroke={lineColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        );
      case 'cold':
        return (
          <path
            d={`M 286 ${my + 2} Q 300 ${my + 1} 314 ${my + 2}`}
            fill="none"
            stroke={lineColor}
            strokeWidth="2.0"
            strokeLinecap="round"
          />
        );
      case 'melancholy':
        return (
          <path
            d={`M 286 ${my + 5} Q 300 ${my - 2} 314 ${my + 5}`}
            fill="none"
            stroke={lineColor}
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        );
      case 'fierce':
        return (
          <path
            d={`M 282 ${my + 4} Q 300 ${my - 5} 318 ${my + 4}`}
            fill="none"
            stroke={lineColor}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        );
      case 'shy':
        return (
          <path
            d={`M 290 ${my + 1} Q 300 ${my + 6} 310 ${my + 1}`}
            fill="none"
            stroke={lineColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        );
      case 'mysterious':
        return (
          <path
            d={`M 284 ${my + 2} Q 300 ${my + 8} 317 ${my - 1}`}
            fill="none"
            stroke={lineColor}
            strokeWidth="2.0"
            strokeLinecap="round"
          />
        );
      default:
        return (
          <g>
            <path d={`M 285 ${my + 1} Q 300 ${my + 5} 315 ${my + 1}`} fill="none" stroke={lineColor} strokeWidth="2.0" strokeLinecap="round" />
            {isFemale && (
              <path d={`M 291 ${my + 6} Q 300 ${my + 9} 309 ${my + 6}`} fill="none" stroke={lipTint} strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />
            )}
          </g>
        );
    }
  };

  // Back hair layer
  const renderBackHair = () => {
    if (traits.hairStyle === 'bald') return null;
    const hairGrad = `url(#${id('hairBackGrad')})`;

    switch (traits.hairStyle) {
      case 'long_straight':
        return (
          <g>
            <path
              d="M 192 250 C 172 340, 158 510, 146 760 L 454 760 C 442 510, 428 340, 408 250 C 392 165, 355 135, 300 135 C 245 135, 208 165, 192 250 Z"
              fill={hairGrad}
              stroke={lineColor}
              strokeWidth={strokeW}
            />
            <path d="M 185 380 Q 178 550 172 745" stroke={hairDeep} strokeWidth="4" fill="none" opacity="0.45" />
            <path d="M 415 380 Q 422 550 428 745" stroke={hairDeep} strokeWidth="4" fill="none" opacity="0.45" />
          </g>
        );
      case 'long_wavy':
        return (
          <g>
            <path
              d="M 190 250 C 158 310, 186 380, 150 455 C 122 518, 174 588, 134 668 C 118 705, 136 740, 144 760 L 456 760 C 464 740, 482 705, 466 668 C 426 588, 478 518, 450 455 C 414 380, 442 310, 410 250 C 394 162, 352 132, 300 132 C 248 132, 206 162, 190 250 Z"
              fill={hairGrad}
              stroke={lineColor}
              strokeWidth={strokeW}
            />
            <path d="M 178 410 Q 152 475 182 540 T 165 695" stroke={hairLight} strokeWidth="5" fill="none" opacity="0.28" />
            <path d="M 422 410 Q 448 475 418 540 T 435 695" stroke={hairLight} strokeWidth="5" fill="none" opacity="0.28" />
          </g>
        );
      case 'medium_layered':
        return (
          <path
            d="M 194 252 C 176 320, 168 415, 176 498 C 194 480, 205 512, 224 516 L 376 516 C 395 512, 406 480, 424 498 C 432 415, 424 320, 406 252 C 390 165, 352 136, 300 136 C 248 136, 210 165, 194 252 Z"
            fill={hairGrad}
            stroke={lineColor}
            strokeWidth={strokeW}
          />
        );
      case 'bob':
        return (
          <path
            d="M 194 255 C 180 315, 180 398, 212 436 C 228 450, 244 442, 252 436 L 348 436 C 356 442, 372 450, 388 436 C 420 398, 420 315, 406 255 C 392 168, 354 140, 300 140 C 246 140, 208 168, 194 255 Z"
            fill={hairGrad}
            stroke={lineColor}
            strokeWidth={strokeW}
          />
        );
      case 'high_ponytail':
        return (
          <g>
            {/* Sweeping ponytail tail */}
            <path
              d="M 300 140 C 375 110, 456 175, 462 325 C 468 440, 442 545, 412 628 C 396 555, 406 445, 392 340 C 384 250, 352 200, 300 185 Z"
              fill={hairGrad}
              stroke={lineColor}
              strokeWidth={strokeW}
            />
            <path
              d="M 200 250 C 194 175, 240 136, 300 136 C 360 136, 406 175, 400 250 L 395 365 L 205 365 Z"
              fill={hairGrad}
              stroke={lineColor}
              strokeWidth={strokeW}
            />
            {/* Hair ribbon */}
            <ellipse cx="332" cy="148" rx="22" ry="12" transform="rotate(24 332 148)" fill={outfitAccent} stroke={lineColor} strokeWidth="1.6" />
          </g>
        );
      case 'twin_tails':
        return (
          <g>
            {/* Left tail */}
            <path
              d="M 208 210 C 148 228, 114 330, 118 475 C 122 575, 146 655, 174 695 C 176 600, 174 495, 190 385 C 198 310, 212 260, 224 235 Z"
              fill={hairGrad}
              stroke={lineColor}
              strokeWidth={strokeW}
            />
            {/* Right tail */}
            <path
              d="M 392 210 C 452 228, 486 330, 482 475 C 478 575, 454 655, 426 695 C 424 600, 426 495, 410 385 C 402 310, 388 260, 376 235 Z"
              fill={hairGrad}
              stroke={lineColor}
              strokeWidth={strokeW}
            />
            {/* Base crown */}
            <path
              d="M 198 250 C 196 172, 240 138, 300 138 C 360 138, 404 172, 402 250 L 395 360 L 205 360 Z"
              fill={hairGrad}
              stroke={lineColor}
              strokeWidth={strokeW}
            />
            <circle cx="204" cy="218" r="11" fill={outfitAccent} stroke={lineColor} strokeWidth="1.5" />
            <circle cx="396" cy="218" r="11" fill={outfitAccent} stroke={lineColor} strokeWidth="1.5" />
          </g>
        );
      case 'ancient_bun':
        return (
          <g>
            {/* High ancient topknot bun */}
            <ellipse cx="300" cy="126" rx="46" ry="38" fill={hairGrad} stroke={lineColor} strokeWidth={strokeW} />
            {/* Ornate silk crown band around bun */}
            <path
              d="M 256 146 Q 300 164 344 146 L 340 132 Q 300 146 260 132 Z"
              fill={outfitAccent}
              stroke={lineColor}
              strokeWidth="1.6"
            />
            {/* Flowing half-down cổ trang long hair */}
            <path
              d="M 194 252 C 176 340, 166 520, 158 760 L 442 760 C 434 520, 424 340, 406 252 C 392 170, 354 142, 300 142 C 246 142, 208 170, 194 252 Z"
              fill={hairGrad}
              stroke={lineColor}
              strokeWidth={strokeW}
            />
          </g>
        );
      case 'braid':
        return (
          <g>
            <path
              d="M 198 252 C 194 172, 240 138, 300 138 C 360 138, 406 172, 402 252 L 394 385 L 206 385 Z"
              fill={hairGrad}
              stroke={lineColor}
              strokeWidth={strokeW}
            />
            {/* Thick side braid draping over right shoulder */}
            {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
              <ellipse
                key={idx}
                cx={404 - idx * 4}
                cy={395 + idx * 44}
                rx={24 - idx * 1.4}
                ry={26}
                transform={`rotate(${idx % 2 === 0 ? 18 : -18} ${404 - idx * 4} ${395 + idx * 44})`}
                fill={idx % 2 === 0 ? hairBase : hairDark}
                stroke={lineColor}
                strokeWidth="1.9"
              />
            ))}
            <path d="M 372 688 L 386 732 L 366 720 Z" fill={hairBase} stroke={lineColor} strokeWidth="1.8" />
            <rect x="368" y="676" width="24" height="10" rx="5" fill={outfitAccent} stroke={lineColor} strokeWidth="1.4" />
          </g>
        );
      case 'spiky':
        return (
          <path
            d="M 196 270 L 166 238 L 194 214 L 176 168 L 222 162 L 238 118 L 280 142 L 310 108 L 336 140 L 384 126 L 382 172 L 424 180 L 404 224 L 432 254 L 402 288 L 396 368 L 204 368 Z"
            fill={hairGrad}
            stroke={lineColor}
            strokeWidth={strokeW}
          />
        );
      case 'messy':
        return (
          <path
            d="M 192 268 C 170 250, 174 205, 198 188 C 186 156, 224 134, 255 144 C 276 118, 326 118, 348 144 C 384 132, 418 160, 404 192 C 428 214, 428 256, 404 274 C 420 315, 414 374, 396 408 L 204 408 C 186 374, 180 315, 192 268 Z"
            fill={hairGrad}
            stroke={lineColor}
            strokeWidth={strokeW}
          />
        );
      case 'short_neat':
      default:
        return (
          <path
            d="M 198 265 C 194 182, 238 140, 300 140 C 362 140, 406 182, 402 265 C 402 315, 396 355, 386 378 L 214 378 C 204 355, 198 315, 198 265 Z"
            fill={hairGrad}
            stroke={lineColor}
            strokeWidth={strokeW}
          />
        );
    }
  };

  // Front bangs & face-framing hair
  const renderFrontHair = () => {
    if (traits.hairStyle === 'bald') return null;
    const hairGrad = `url(#${id('hairFrontGrad')})`;

    const showLongSideLocks =
      traits.hairStyle === 'long_straight' ||
      traits.hairStyle === 'long_wavy' ||
      traits.hairStyle === 'ancient_bun' ||
      traits.hairStyle === 'twin_tails' ||
      traits.hairStyle === 'braid' ||
      traits.hairStyle === 'medium_layered';

    return (
      <g>
        {/* Side face-framing locks */}
        {showLongSideLocks && (
          <g fill={hairGrad} stroke={lineColor} strokeWidth={strokeW}>
            <path d="M 212 220 C 198 290, 196 390, 214 485 C 228 450, 224 355, 224 272 Z" />
            <path d="M 388 220 C 402 290, 404 390, 386 485 C 372 450, 376 355, 376 272 Z" />
          </g>
        )}

        {/* Top crown & Bangs */}
        {traits.bangsStyle === 'full' && (
          <path
            d="M 198 265 C 198 180, 242 146, 300 146 C 358 146, 402 180, 402 265 L 386 276 L 372 258 L 352 276 L 330 256 L 308 278 L 284 258 L 260 278 L 236 256 L 216 276 Z"
            fill={hairGrad}
            stroke={lineColor}
            strokeWidth={strokeW}
          />
        )}

        {traits.bangsStyle === 'wispy' && (
          <path
            d="M 198 268 C 198 182, 242 145, 300 145 C 358 145, 402 182, 402 268 C 392 240, 376 226, 360 264 C 352 232, 336 224, 326 266 C 314 228, 294 228, 286 272 C 274 226, 256 226, 244 264 C 232 228, 212 238, 198 268 Z"
            fill={hairGrad}
            stroke={lineColor}
            strokeWidth={strokeW}
          />
        )}

        {traits.bangsStyle === 'curtain' && (
          <path
            d="M 198 272 C 198 180, 242 145, 300 145 C 358 145, 402 180, 402 272 C 394 298, 384 304, 376 286 C 370 245, 344 214, 302 204 C 258 214, 232 245, 224 286 C 216 304, 206 298, 198 272 Z"
            fill={hairGrad}
            stroke={lineColor}
            strokeWidth={strokeW}
          />
        )}

        {traits.bangsStyle === 'slick_back' && (
          <path
            d="M 202 264 C 196 184, 240 140, 300 140 C 360 140, 404 184, 398 264 C 390 220, 355 188, 300 186 C 245 188, 210 220, 202 264 Z"
            fill={hairGrad}
            stroke={lineColor}
            strokeWidth={strokeW}
          />
        )}

        {(traits.bangsStyle === 'side_swept' || traits.bangsStyle === 'none') && (
          <path
            d="M 198 270 C 198 180, 242 144, 300 144 C 358 144, 402 180, 402 270 C 392 250, 378 232, 362 222 C 338 258, 294 282, 246 280 C 266 254, 274 238, 276 226 C 248 242, 222 258, 198 270 Z"
            fill={hairGrad}
            stroke={lineColor}
            strokeWidth={strokeW}
          />
        )}

        {/* Luminous Hair Specular Highlight Band ("Angel Ring") */}
        <path
          d="M 232 208 Q 266 190 300 198 Q 334 190 368 208"
          fill="none"
          stroke={hairSheen}
          strokeWidth="6.5"
          strokeLinecap="round"
          opacity={traits.artStyle === 'ink_wash' ? 0.22 : 0.42}
        />
        <path
          d="M 248 214 Q 272 204 294 209"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.32"
        />
      </g>
    );
  };

  // Detailed Outfits (all 12 styles)
  const renderOutfit = () => {
    const sL = 300 - shoulderHalfW;
    const sR = 300 + shoulderHalfW;
    const baseTorso = `M ${sL - 28} 760 L ${sL + 6} ${shoulderY + 52} Q ${sL + 24} ${shoulderY - 8} ${300 - neckHalfW - 14} ${shoulderY - 12} L ${300 + neckHalfW + 14} ${shoulderY - 12} Q ${sR - 24} ${shoulderY - 8} ${sR - 6} ${shoulderY + 52} L ${sR + 28} 760 Z`;

    switch (traits.outfitStyle) {
      case 'ancient_robe':
        return (
          <g>
            {/* Outer flowing silk robe */}
            <path d={baseTorso} fill={`url(#${id('outfitGrad')})`} stroke={lineColor} strokeWidth={strokeW} />
            {/* Inner white silk under-collar */}
            <path d="M 254 476 L 300 578 L 346 476 L 332 472 L 300 546 L 268 472 Z" fill="#f8f6f0" stroke={lineColor} strokeWidth="1.6" />
            {/* Crossed lapels (Giao lĩnh) with embroidered trim */}
            <path d="M 244 480 L 326 638 L 348 638 L 266 476 Z" fill={outfitAccent} stroke={lineColor} strokeWidth="1.8" />
            <path d="M 356 480 L 298 594 L 314 612 L 372 486 Z" fill={outfitAccentDark} stroke={lineColor} strokeWidth="1.6" />
            {/* Flowing waist sash & jade ornament */}
            <path d="M 218 688 Q 300 708 382 688 L 386 728 Q 300 746 214 728 Z" fill={outfitAccent} stroke={lineColor} strokeWidth="1.8" />
            <circle cx="300" cy="712" r="14" fill={outfitAccentLight} stroke={lineColor} strokeWidth="1.6" />
          </g>
        );

      case 'ao_dai':
        return (
          <g>
            <path d={baseTorso} fill={`url(#${id('outfitGrad')})`} stroke={lineColor} strokeWidth={strokeW} />
            {/* Traditional standing collar */}
            <path d={`M ${300 - neckHalfW - 4} 454 Q 300 470 ${300 + neckHalfW + 4} 454 L ${300 + neckHalfW + 8} 488 Q 300 504 ${300 - neckHalfW - 8} 488 Z`} fill={outfitPrimary} stroke={lineColor} strokeWidth="1.8" />
            <path d={`M ${300 - neckHalfW - 4} 462 Q 300 476 ${300 + neckHalfW + 4} 462`} fill="none" stroke={outfitAccent} strokeWidth="3.5" />
            {/* Raglan seam lines & lotus floral embroidery */}
            <path d={`M ${300 - neckHalfW - 6} 486 L ${sL + 46} 615`} stroke={outfitAccent} strokeWidth="2.2" opacity="0.75" />
            <path d={`M ${300 + neckHalfW + 6} 486 L ${sR - 46} 615`} stroke={outfitAccent} strokeWidth="2.2" opacity="0.75" />
            <g transform="translate(335, 590)" opacity="0.85">
              <circle cx="0" cy="0" r="9" fill={outfitAccentLight} />
              <ellipse cx="-12" cy="8" rx="9" ry="5" transform="rotate(-30 -12 8)" fill={outfitAccent} />
              <ellipse cx="12" cy="8" rx="9" ry="5" transform="rotate(30 12 8)" fill={outfitAccent} />
              <ellipse cx="0" cy="-12" rx="5" ry="9" fill={outfitAccent} />
            </g>
          </g>
        );

      case 'fantasy_armor':
        return (
          <g>
            <path d={baseTorso} fill={`url(#${id('outfitGrad')})`} stroke={lineColor} strokeWidth={strokeW} />
            {/* Metallic chest plate bevels */}
            <path d="M 225 510 L 300 548 L 375 510 L 362 678 L 300 712 L 238 678 Z" fill={outfitLight} stroke={lineColor} strokeWidth="2" />
            <path d="M 300 548 L 300 712" stroke={outfitDark} strokeWidth="3" />
            {/* Gilded trim */}
            <path d="M 225 510 L 300 548 L 375 510" fill="none" stroke={outfitAccent} strokeWidth="6" />
            {/* Armored Pauldrons (Shoulder Guards) */}
            <path d={`M ${sL - 16} 538 Q ${sL + 38} 458 ${300 - neckHalfW - 22} 486 L ${300 - neckHalfW - 36} 570 Q ${sL + 18} 592 ${sL - 16} 538 Z`} fill={outfitPrimary} stroke={outfitAccent} strokeWidth="3.5" />
            <path d={`M ${sR + 16} 538 Q ${sR - 38} 458 ${300 + neckHalfW + 22} 486 L ${300 + neckHalfW + 36} 570 Q ${sR - 18} 592 ${sR + 16} 538 Z`} fill={outfitPrimary} stroke={outfitAccent} strokeWidth="3.5" />
            {/* Center crest gem */}
            <polygon points="300,564 316,588 300,612 284,588" fill={outfitAccent} stroke={lineColor} strokeWidth="1.8" />
          </g>
        );

      case 'mage_cloak':
        return (
          <g>
            {/* Wide billowing arcane cloak */}
            <path d={`M ${sL - 55} 760 L ${sL - 22} 510 Q ${sL + 22} 465 300 468 Q ${sR - 22} 465 ${sR + 22} 510 L ${sR + 55} 760 Z`} fill={`url(#${id('outfitGrad')})`} stroke={lineColor} strokeWidth={strokeW} />
            {/* Hood folds resting around shoulders */}
            <path d="M 192 505 Q 300 558 408 505 Q 380 464 300 470 Q 220 464 192 505 Z" fill={outfitDark} stroke={outfitAccent} strokeWidth="3" />
            {/* Center vertical mystic stole */}
            <path d="M 272 528 L 328 528 L 334 760 L 266 760 Z" fill={outfitDark} stroke={outfitAccent} strokeWidth="2.5" />
            {/* Ornate cloak clasp */}
            <circle cx="300" cy="524" r="17" fill={outfitAccent} stroke={lineColor} strokeWidth="2" />
            <circle cx="300" cy="524" r="8" fill={outfitAccentLight} />
          </g>
        );

      case 'noble_coat':
        return (
          <g>
            <path d={baseTorso} fill={`url(#${id('outfitGrad')})`} stroke={lineColor} strokeWidth={strokeW} />
            {/* Cravat / ruffled ascot */}
            <path d="M 268 476 L 332 476 L 314 606 L 300 624 L 286 606 Z" fill="#f8f5ef" stroke={lineColor} strokeWidth="1.6" />
            <circle cx="300" cy="516" r="10" fill={outfitAccent} stroke={lineColor} strokeWidth="1.4" />
            {/* High aristocratic lapels with gold braiding */}
            <path d="M 244 478 L 282 595 L 240 618 L 218 505 Z" fill={outfitDark} stroke={outfitAccent} strokeWidth="2.5" />
            <path d="M 356 478 L 318 595 L 360 618 L 382 505 Z" fill={outfitDark} stroke={outfitAccent} strokeWidth="2.5" />
            {/* Epaulettes */}
            <rect x={sL + 10} y={shoulderY - 10} width="64" height="16" rx="7" transform={`rotate(-14 ${sL + 40} ${shoulderY})`} fill={outfitAccent} stroke={lineColor} strokeWidth="1.6" />
            <rect x={sR - 74} y={shoulderY - 10} width="64" height="16" rx="7" transform={`rotate(14 ${sR - 40} ${shoulderY})`} fill={outfitAccent} stroke={lineColor} strokeWidth="1.6" />
            {/* Gold buttons */}
            {[595, 645, 695].map((by) => (
              <g key={by} fill={outfitAccent} stroke={lineColor} strokeWidth="1.2">
                <circle cx="268" cy={by} r="6.5" />
                <circle cx="332" cy={by} r="6.5" />
                <line x1="274" y1={by} x2="326" y2={by} stroke={outfitAccent} strokeWidth="2.4" />
              </g>
            ))}
          </g>
        );

      case 'modern_suit':
        return (
          <g>
            <path d={baseTorso} fill={`url(#${id('outfitGrad')})`} stroke={lineColor} strokeWidth={strokeW} />
            {/* Crisp white dress shirt */}
            <path d="M 264 474 L 300 632 L 336 474 Z" fill="#f8fafc" stroke={lineColor} strokeWidth="1.5" />
            {/* Tie */}
            <polygon points="292,492 308,492 315,612 300,636 285,612" fill={outfitAccent} stroke={lineColor} strokeWidth="1.4" />
            <polygon points="290,484 310,484 306,498 294,498" fill={outfitAccentDark} stroke={lineColor} strokeWidth="1.3" />
            {/* Suit lapels */}
            <path d="M 250 476 L 298 632 L 244 590 L 258 552 L 236 535 Z" fill={outfitDark} stroke={lineColor} strokeWidth="1.8" />
            <path d="M 350 476 L 302 632 L 356 590 L 342 552 L 364 535 Z" fill={outfitDark} stroke={lineColor} strokeWidth="1.8" />
          </g>
        );

      case 'school_uniform':
        return (
          <g>
            <path d={baseTorso} fill={`url(#${id('outfitGrad')})`} stroke={lineColor} strokeWidth={strokeW} />
            <path d="M 262 476 L 300 582 L 338 476 Z" fill="#ffffff" stroke={lineColor} strokeWidth="1.6" />
            {/* Collar */}
            <path d="M 250 478 L 288 548 L 242 544 Z" fill="#ffffff" stroke={lineColor} strokeWidth="1.6" />
            <path d="M 350 478 L 312 548 L 358 544 Z" fill="#ffffff" stroke={lineColor} strokeWidth="1.6" />
            {/* Ribbon or tie */}
            {isFemale ? (
              <g fill={outfitAccent} stroke={lineColor} strokeWidth="1.5">
                <polygon points="300,536 268,518 264,552" />
                <polygon points="300,536 332,518 336,552" />
                <polygon points="294,540 278,595 296,586" />
                <polygon points="306,540 322,595 304,586" />
                <circle cx="300" cy="536" r="8" />
              </g>
            ) : (
              <polygon points="292,512 308,512 314,616 300,636 286,616" fill={outfitAccent} stroke={lineColor} strokeWidth="1.5" />
            )}
            {/* Academy crest */}
            <circle cx="352" cy="605" r="14" fill={outfitAccent} stroke={lineColor} strokeWidth="1.5" />
          </g>
        );

      case 'evening_dress':
        return (
          <g>
            {/* Bare shoulders & sculpted neckline */}
            <path
              d={`M ${sL + 6} 532 Q ${sL + 30} 488 ${300 - neckHalfW} 484 L ${300 + neckHalfW} 484 Q ${sR - 30} 488 ${sR - 6} 532 L ${sR + 18} 760 L ${sL - 18} 760 Z`}
              fill={skinBase}
              stroke={lineColor}
              strokeWidth={strokeW}
            />
            {/* Sweetheart bodice */}
            <path
              d={`M ${sL - 12} 760 L ${sL + 22} 574 Q 258 540 300 578 Q 342 540 ${sR - 22} 574 L ${sR + 12} 760 Z`}
              fill={`url(#${id('outfitGrad')})`}
              stroke={lineColor}
              strokeWidth={strokeW}
            />
            <path d={`M ${sL + 24} 578 Q 258 548 300 584 Q 342 548 ${sR - 24} 578`} fill="none" stroke={outfitAccent} strokeWidth="4" />
            <circle cx="300" cy="596" r="9" fill={outfitAccentLight} stroke={lineColor} strokeWidth="1.4" />
          </g>
        );

      case 'hoodie':
        return (
          <g>
            <path d={baseTorso} fill={`url(#${id('outfitGrad')})`} stroke={lineColor} strokeWidth={strokeW} />
            {/* Hood collar around neck */}
            <path d="M 220 492 Q 300 546 380 492 Q 362 456 300 468 Q 238 456 220 492 Z" fill={outfitDark} stroke={lineColor} strokeWidth="2" />
            {/* Drawstrings */}
            <path d="M 278 522 L 274 618" stroke={outfitAccent} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 322 522 L 326 618" stroke={outfitAccent} strokeWidth="4.5" strokeLinecap="round" />
          </g>
        );

      case 'cyberpunk_jacket':
        return (
          <g>
            <path d={baseTorso} fill={`url(#${id('outfitGrad')})`} stroke={lineColor} strokeWidth={strokeW} />
            {/* High glowing tech collar */}
            <path d="M 222 496 L 238 432 L 362 432 L 378 496 Q 300 528 222 496 Z" fill={outfitDark} stroke={outfitAccent} strokeWidth="3.5" />
            {/* Tech seams & neon light strips */}
            <path d="M 254 508 L 274 760" stroke={outfitAccent} strokeWidth="3" opacity="0.9" />
            <path d="M 346 508 L 326 760" stroke={outfitAccent} strokeWidth="3" opacity="0.9" />
            <rect x="284" y="556" width="32" height="10" rx="5" fill={outfitAccentLight} />
          </g>
        );

      case 'leather_jacket':
        return (
          <g>
            <path d={baseTorso} fill={`url(#${id('outfitGrad')})`} stroke={lineColor} strokeWidth={strokeW} />
            {/* Inner crew shirt */}
            <path d="M 262 478 L 300 618 L 338 478 Z" fill={outfitAccent} stroke={lineColor} strokeWidth="1.6" />
            {/* Wide biker lapels & zipper */}
            <path d="M 244 478 L 284 574 L 222 556 Z" fill={outfitDark} stroke={lineColor} strokeWidth="2" />
            <path d="M 356 478 L 316 574 L 378 556 Z" fill={outfitDark} stroke={lineColor} strokeWidth="2" />
            <line x1="300" y1="612" x2="300" y2="760" stroke="#d4d4d8" strokeWidth="3.5" strokeDasharray="6 4" />
          </g>
        );

      case 'modern_casual':
      default:
        return (
          <g>
            <path d={baseTorso} fill={`url(#${id('outfitGrad')})`} stroke={lineColor} strokeWidth={strokeW} />
            {/* Soft inner knit / shirt */}
            <path d="M 256 478 Q 300 538 344 478 L 334 760 L 266 760 Z" fill="#f5f3ef" stroke={lineColor} strokeWidth="1.5" />
            {/* Casual jacket lapels */}
            <path d="M 254 478 L 268 760" stroke={outfitAccent} strokeWidth="3" />
            <path d="M 346 478 L 332 760" stroke={outfitAccent} strokeWidth="3" />
          </g>
        );
    }
  };

  // Props (sword, staff, book, fan, flower, lantern, dagger, violin, gun)
  const renderProp = () => {
    switch (traits.propItem) {
      case 'sword':
        return (
          <g transform="translate(465, 210) rotate(14)">
            {/* Glowing blade */}
            <polygon points="0,-160 12,180 0,200 -12,180" fill="#e2e8f0" stroke={lineColor} strokeWidth="2" />
            <line x1="0" y1="-145" x2="0" y2="180" stroke="#ffffff" strokeWidth="3" opacity="0.85" />
            {/* Crossguard */}
            <path d="M -38 184 Q 0 166 38 184 Q 0 202 -38 184 Z" fill={outfitAccent} stroke={lineColor} strokeWidth="2" />
            {/* Hilt */}
            <rect x="-7" y="192" width="14" height="68" rx="4" fill={outfitDark} stroke={lineColor} strokeWidth="1.8" />
            <circle cx="0" cy="266" r="10" fill={outfitAccent} stroke={lineColor} strokeWidth="1.8" />
          </g>
        );
      case 'staff':
        return (
          <g transform="translate(486, 175) rotate(8)">
            <rect x="-7" y="60" width="14" height="520" rx="6" fill="#5c3d2e" stroke={lineColor} strokeWidth="2" />
            <circle cx="0" cy="36" r="46" fill="none" stroke={outfitAccent} strokeWidth="6" />
            <circle cx="0" cy="36" r="24" fill={bg.glow} opacity="0.92" />
            <circle cx="0" cy="36" r="36" fill={bg.accent} opacity="0.28" />
          </g>
        );
      case 'fan':
        return (
          <g transform="translate(458, 560) rotate(-18)">
            <path d="M 0 80 L -95 -28 A 125 125 0 0 1 95 -28 Z" fill="#f8f4e8" stroke={outfitAccent} strokeWidth="3" />
            <path d="M 0 80 L -60 -18 M 0 80 L -25 -32 M 0 80 L 25 -32 M 0 80 L 60 -18" stroke={outfitAccentDark} strokeWidth="1.4" opacity="0.6" />
            <circle cx="0" cy="0" r="18" fill={outfitPrimary} opacity="0.45" />
          </g>
        );
      case 'lantern':
        return (
          <g transform="translate(108, 430)">
            <line x1="0" y1="-220" x2="0" y2="-45" stroke={outfitAccent} strokeWidth="2.5" />
            <ellipse cx="0" cy="0" rx="44" ry="52" fill="#fde68a" opacity="0.26" />
            <ellipse cx="0" cy="0" rx="28" ry="38" fill="#fb923c" stroke={lineColor} strokeWidth="2" />
            <ellipse cx="0" cy="0" rx="16" ry="26" fill="#fef3c7" opacity="0.85" />
            <rect x="-16" y="-42" width="32" height="8" rx="3" fill="#292524" />
            <rect x="-14" y="34" width="28" height="8" rx="3" fill="#292524" />
            <line x1="0" y1="42" x2="0" y2="76" stroke="#dc2626" strokeWidth="3" />
          </g>
        );
      case 'book':
        return (
          <g transform="translate(445, 590) rotate(-12)">
            <rect x="-54" y="-68" width="108" height="136" rx="8" fill={outfitDark} stroke={outfitAccent} strokeWidth="3.5" />
            <rect x="-36" y="-46" width="72" height="92" rx="4" fill="none" stroke={outfitAccentLight} strokeWidth="1.6" />
            <circle cx="0" cy="0" r="18" fill="none" stroke={outfitAccent} strokeWidth="2" />
            <polygon points="0,-16 14,10 -14,10" fill="none" stroke={outfitAccentLight} strokeWidth="1.5" />
          </g>
        );
      case 'flower':
        return (
          <g transform="translate(132, 575) rotate(-20)">
            <path d="M 0 0 Q 12 72 28 145" stroke="#15803d" strokeWidth="5" fill="none" />
            <ellipse cx="22" cy="64" rx="18" ry="8" transform="rotate(-30 22 64)" fill="#22c55e" />
            {[0, 60, 120, 180, 240, 300].map((ang) => (
              <ellipse
                key={ang}
                cx="0"
                cy="-22"
                rx="14"
                ry="22"
                transform={`rotate(${ang})`}
                fill="#f43f5e"
                stroke="#9f1239"
                strokeWidth="1.2"
              />
            ))}
            <circle cx="0" cy="0" r="10" fill="#fde047" />
          </g>
        );
      case 'dagger':
        return (
          <g transform="translate(476, 510) rotate(22)">
            <polygon points="0,-115 10,40 0,52 -10,40" fill="#cbd5e1" stroke={lineColor} strokeWidth="2" />
            <rect x="-26" y="42" width="52" height="10" rx="4" fill={outfitAccent} stroke={lineColor} strokeWidth="1.8" />
            <rect x="-6" y="52" width="12" height="46" rx="3" fill="#1f2937" stroke={lineColor} strokeWidth="1.8" />
          </g>
        );
      case 'violin':
        return (
          <g transform="translate(485, 515) rotate(18)">
            <rect x="-5" y="-130" width="10" height="130" fill="#291711" />
            <ellipse cx="0" cy="40" rx="34" ry="42" fill="#9a4a24" stroke={lineColor} strokeWidth="2" />
            <ellipse cx="0" cy="100" rx="44" ry="50" fill="#853c1b" stroke={lineColor} strokeWidth="2" />
            <line x1="-2" y1="-120" x2="-2" y2="120" stroke="#e5e7eb" strokeWidth="1" />
            <line x1="2" y1="-120" x2="2" y2="120" stroke="#e5e7eb" strokeWidth="1" />
          </g>
        );
      case 'gun_scifi':
        return (
          <g transform="translate(465, 560) rotate(-18)">
            <rect x="-48" y="-18" width="104" height="30" rx="6" fill="#1e293b" stroke="#22d3ee" strokeWidth="2.4" />
            <rect x="-32" y="-7" width="68" height="8" rx="3" fill="#38bdf8" />
            <rect x="-36" y="12" width="24" height="54" rx="5" transform="rotate(14 -24 38)" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
          </g>
        );
      default:
        return null;
    }
  };

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 600 760"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
      role="img"
      aria-label="Chân dung nhân vật được tạo từ mô tả"
    >
      <defs>
        <linearGradient id={id('bgGrad')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={bg.top} />
          <stop offset="55%" stopColor={bg.mid} />
          <stop offset="100%" stopColor={bg.bot} />
        </linearGradient>

        <radialGradient id={id('bgHalo')} cx="50%" cy="38%" r="52%">
          <stop offset="0%" stopColor={bg.glow} stopOpacity="0.48" />
          <stop offset="58%" stopColor={bg.accent} stopOpacity="0.14" />
          <stop offset="100%" stopColor={bg.top} stopOpacity="0" />
        </radialGradient>

        <linearGradient id={id('skinGrad')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={skinHighlight} />
          <stop offset="55%" stopColor={skinBase} />
          <stop offset="100%" stopColor={skinShadow} />
        </linearGradient>

        <linearGradient id={id('hairBackGrad')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={hairDark} />
          <stop offset="55%" stopColor={hairDeep} />
          <stop offset="100%" stopColor={hairTip} />
        </linearGradient>

        <linearGradient id={id('hairFrontGrad')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={hairLight} />
          <stop offset="35%" stopColor={hairBase} />
          <stop offset="85%" stopColor={hairDark} />
          <stop offset="100%" stopColor={hairTip} />
        </linearGradient>

        <linearGradient id={id('outfitGrad')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={outfitLight} />
          <stop offset="50%" stopColor={outfitPrimary} />
          <stop offset="100%" stopColor={outfitDark} />
        </linearGradient>

        <radialGradient id={id('blushGrad')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={isManga ? '#52525b' : '#f472b6'} stopOpacity={isManga ? '0.28' : '0.45'} />
          <stop offset="100%" stopColor={isManga ? '#52525b' : '#f472b6'} stopOpacity="0" />
        </radialGradient>

        <radialGradient id={id('vignette')} cx="50%" cy="48%" r="68%">
          <stop offset="55%" stopColor="#000000" stopOpacity="0" />
          <stop
            offset="100%"
            stopColor="#000000"
            stopOpacity={isManga ? 0.06 : is2DAnim ? 0.1 : isInkWash ? 0.16 : isOil ? 0.56 : 0.36}
          />
        </radialGradient>

        {/* Authentic Japanese Manga Halftone Screentone Patterns */}
        {isManga && (
          <>
            <pattern id={id('mangaToneLight')} width="7" height="7" patternUnits="userSpaceOnUse">
              <circle cx="3.5" cy="3.5" r="1.15" fill="#18181b" opacity="0.22" />
            </pattern>
            <pattern id={id('mangaToneDark')} width="6" height="6" patternUnits="userSpaceOnUse">
              <circle cx="3" cy="3" r="1.8" fill="#09090b" opacity="0.45" />
            </pattern>
          </>
        )}
      </defs>

      {/* LAYER 1: ATMOSPHERIC BACKGROUND */}
      <rect width="600" height="760" fill={`url(#${id('bgGrad')})`} />
      {!isManga && !is2DAnim && <rect width="600" height="760" fill={`url(#${id('bgHalo')})`} />}

      {/* Authentic B&W Manga Screentone & Radiating Action Speedlines (Shuchu-sen) */}
      {isManga && (
        <g>
          <rect width="600" height="760" fill={`url(#${id('mangaToneLight')})`} />
          <circle cx="300" cy="320" r="210" fill="#ffffff" />
          {Array.from({ length: 42 }, (_, idx) => {
            const angle = (idx / 42) * Math.PI * 2;
            const rInner = 195 + (idx % 3) * 26;
            const rOuter = 540;
            const x1 = 300 + Math.cos(angle) * rInner;
            const y1 = 320 + Math.sin(angle) * rInner;
            const x2 = 300 + Math.cos(angle) * rOuter;
            const y2 = 320 + Math.sin(angle) * rOuter;
            return (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#09090b"
                strokeWidth={idx % 3 === 0 ? 2.4 : 1.1}
                opacity="0.72"
              />
            );
          })}
        </g>
      )}

      {/* 2D Animation Vibrant Graphic Pop Backdrop */}
      {is2DAnim && (
        <g>
          <circle cx="300" cy="315" r="245" fill="#ffffff" opacity="0.22" />
          <circle cx="300" cy="315" r="195" fill="none" stroke="#ffffff" strokeWidth="6" strokeDasharray="18 14" opacity="0.45" />
          <path d="M 0 620 L 600 540 L 600 760 L 0 760 Z" fill="#000000" opacity="0.1" />
        </g>
      )}

      {/* Specific Atmosphere Motifs (rendered when not overridden by pure B&W Manga) */}
      {!isManga && (
        <g>
          {traits.atmosphere === 'moonlight' && (
            <g>
              <circle cx="455" cy="155" r="76" fill="#fefce8" opacity="0.92" />
              <circle cx="455" cy="155" r="108" fill="#dbeafe" opacity="0.16" />
              <path d="M 0 650 Q 150 610 310 645 T 600 630 L 600 760 L 0 760 Z" fill="#0f172a" opacity="0.35" />
            </g>
          )}

          {(traits.atmosphere === 'ink_clouds' || isInkWash) && (
            <g opacity="0.35">
              <circle cx="450" cy="150" r="68" fill="#b91c1c" opacity="0.24" />
              <path d="M -20 530 Q 120 430 260 510 T 620 465 L 620 760 L -20 760 Z" fill="#57534e" />
              <path d="M -20 620 Q 180 540 360 610 T 620 570 L 620 760 L -20 760 Z" fill="#44403c" />
            </g>
          )}

          {traits.atmosphere === 'mystic_aura' && (
            <g opacity="0.45" stroke={bg.glow} fill="none">
              <circle cx="300" cy="310" r="215" strokeWidth="2" strokeDasharray="8 6" />
              <circle cx="300" cy="310" r="190" strokeWidth="1.2" />
              <polygon points="300,118 466,406 134,406" strokeWidth="1.4" opacity="0.65" />
              <polygon points="300,502 466,214 134,214" strokeWidth="1.4" opacity="0.65" />
            </g>
          )}

          {traits.atmosphere === 'cyber_neon' && (
            <g opacity="0.38">
              <line x1="0" y1="540" x2="600" y2="540" stroke="#22d3ee" strokeWidth="1.5" />
              <line x1="0" y1="600" x2="600" y2="600" stroke="#22d3ee" strokeWidth="1.2" />
              <line x1="0" y1="670" x2="600" y2="670" stroke="#f43f5e" strokeWidth="1.2" />
              <rect x="38" y="80" width="84" height="240" fill="#22d3ee" opacity="0.12" stroke="#22d3ee" strokeWidth="1.2" />
              <rect x="476" y="120" width="90" height="260" fill="#f43f5e" opacity="0.12" stroke="#f43f5e" strokeWidth="1.2" />
            </g>
          )}

          {traits.atmosphere === 'lightning' && (
            <g stroke="#93c5fd" fill="none" strokeLinecap="round" opacity="0.72">
              <polyline points="110,0 142,120 105,155 152,290" strokeWidth="4" />
              <polyline points="495,0 462,140 502,175 450,310" strokeWidth="3.5" />
            </g>
          )}

          {traits.atmosphere === 'crimson_mist' && (
            <circle cx="300" cy="240" r="175" fill="#9f1239" opacity="0.4" />
          )}

          {/* Ambient Background Particles */}
          <g>
            {particles.slice(0, 11).map((p, idx) =>
              traits.atmosphere === 'sakura' ? (
                <ellipse
                  key={idx}
                  cx={p.x}
                  cy={p.y}
                  rx={p.r * 2.1}
                  ry={p.r * 1.1}
                  transform={`rotate(${p.rot} ${p.x} ${p.y})`}
                  fill="#fbcfe8"
                  opacity={p.op}
                />
              ) : (
                <circle key={idx} cx={p.x} cy={p.y} r={p.r} fill={bg.glow} opacity={p.op} />
              )
            )}
          </g>
        </g>
      )}

      {/* LAYER 2: BEHIND-BODY FANTASY FEATURES (WINGS & HALO) */}
      {traits.fantasyFeatures.includes('halo') && (
        <g>
          <ellipse cx="300" cy="112" rx="92" ry="22" fill="none" stroke="#fde047" strokeWidth="7" opacity="0.92" />
          <ellipse cx="300" cy="112" rx="92" ry="22" fill="none" stroke="#fef9c3" strokeWidth="14" opacity="0.28" />
        </g>
      )}

      {(traits.fantasyFeatures.includes('wings_dark') ||
        traits.fantasyFeatures.includes('wings_light')) && (
        <g
          fill={traits.fantasyFeatures.includes('wings_dark') ? '#1c1926' : '#f8fafc'}
          stroke={traits.fantasyFeatures.includes('wings_dark') ? '#09090b' : '#cbd5e1'}
          strokeWidth="2.4"
        >
          {/* Left wing */}
          <path d="M 240 520 C 130 430, 50 320, 12 240 C 32 335, 65 405, 112 458 C 58 430, 30 392, 16 346 C 42 440, 82 496, 138 532 C 88 525, 58 505, 36 474 C 66 545, 128 595, 224 610 Z" />
          {/* Right wing */}
          <path d="M 360 520 C 470 430, 550 320, 588 240 C 568 335, 535 405, 488 458 C 542 430, 570 392, 584 346 C 558 440, 518 496, 462 532 C 512 525, 542 505, 564 474 C 534 545, 472 595, 376 610 Z" />
        </g>
      )}

      {/* Hat back brim if bamboo or witch hat */}
      {traits.accessories.includes('hat_bamboo') && (
        <ellipse cx="300" cy="186" rx="228" ry="44" fill="#c79e59" stroke={lineColor} strokeWidth="2.4" />
      )}
      {traits.accessories.includes('hat_witch') && (
        <ellipse cx="300" cy="184" rx="188" ry="36" fill={outfitDark} stroke={outfitAccent} strokeWidth="2.6" />
      )}

      {/* LAYER 3: BACK HAIR */}
      {renderBackHair()}

      {/* LAYER 4: SHOULDER/BACK PROP */}
      {renderProp()}

      {/* LAYER 5: NECK & OUTFIT */}
      <g>
        {/* Neck */}
        <path
          d={`M ${300 - neckHalfW} 398 L ${300 - neckHalfW - 4} ${shoulderY + 26} Q 300 ${shoulderY + 56} ${300 + neckHalfW + 4} ${shoulderY + 26} L ${300 + neckHalfW} 398 Z`}
          fill={skinBase}
          stroke={lineColor}
          strokeWidth={strokeW}
        />
        {/* Cast shadow under chin */}
        <path
          d={`M ${300 - neckHalfW} 404 Q 300 458 ${300 + neckHalfW} 404 L ${300 + neckHalfW} 436 Q 300 472 ${300 - neckHalfW} 436 Z`}
          fill={skinDeepShadow}
          opacity="0.48"
        />
        {/* Outfit */}
        {renderOutfit()}
      </g>

      {/* Scarf Accessory */}
      {traits.accessories.includes('scarf') && (
        <g>
          <path
            d="M 224 468 Q 300 508 376 468 Q 388 518 366 534 Q 300 564 234 534 Q 212 518 224 468 Z"
            fill={outfitAccent}
            stroke={lineColor}
            strokeWidth="2.2"
          />
          <path d="M 326 520 L 352 678 L 310 666 L 296 526 Z" fill={outfitAccentDark} stroke={lineColor} strokeWidth="2" />
        </g>
      )}

      {/* Necklace Accessory */}
      {traits.accessories.includes('necklace') && (
        <g>
          <path d="M 262 470 Q 300 518 338 470" fill="none" stroke={outfitAccent} strokeWidth="3.2" />
          <polygon points="300,504 310,520 300,536 290,520" fill={outfitAccentLight} stroke={lineColor} strokeWidth="1.4" />
        </g>
      )}

      {/* LAYER 6: EARS & EARRINGS */}
      <g>
        {traits.fantasyFeatures.includes('elf_ears') ? (
          <g fill={skinBase} stroke={lineColor} strokeWidth={strokeW}>
            <path d={`M ${300 - faceW + 4} 308 L ${300 - faceW - 54} 280 Q ${300 - faceW - 22} 332 ${300 - faceW + 6} 344 Z`} />
            <path d={`M ${300 + faceW - 4} 308 L ${300 + faceW + 54} 280 Q ${300 + faceW + 22} 332 ${300 + faceW - 6} 344 Z`} />
          </g>
        ) : (
          <g fill={skinBase} stroke={lineColor} strokeWidth={strokeW}>
            <ellipse cx={300 - faceW - 2} cy="326" rx="12" ry="22" />
            <ellipse cx={300 + faceW + 2} cy="326" rx="12" ry="22" />
          </g>
        )}

        {traits.accessories.includes('earrings_drop') && (
          <g stroke={lineColor} strokeWidth="1.2">
            <line x1={300 - faceW - 4} y1="348" x2={300 - faceW - 4} y2="372" stroke={outfitAccent} strokeWidth="2.2" />
            <polygon points={`${300 - faceW - 4},368 ${300 - faceW + 3},382 ${300 - faceW - 4},394 ${300 - faceW - 11},382`} fill={outfitAccentLight} />
            <line x1={300 + faceW + 4} y1="348" x2={300 + faceW + 4} y2="372" stroke={outfitAccent} strokeWidth="2.2" />
            <polygon points={`${300 + faceW + 4},368 ${300 + faceW + 11},382 ${300 + faceW + 4},394 ${300 + faceW - 3},382`} fill={outfitAccentLight} />
          </g>
        )}

        {traits.accessories.includes('earrings_stud') && (
          <g fill={outfitAccentLight} stroke={lineColor} strokeWidth="1.2">
            <circle cx={300 - faceW - 4} cy="347" r="4.5" />
            <circle cx={300 + faceW + 4} cy="347" r="4.5" />
          </g>
        )}
      </g>

      {/* LAYER 7: HEAD & FACE BASE */}
      <g>
        <path d={facePath} fill={`url(#${id('skinGrad')})`} stroke={lineColor} strokeWidth={strokeW} />

        {/* Subtle cheek glow / blush (or classic manga diagonal hatch lines!) */}
        {(traits.facialMarks.includes('blush') || isFemale || isChild) &&
          (isManga ? (
            <g stroke="#18181b" strokeWidth="1.6" opacity="0.55" strokeLinecap="round">
              <line x1="234" y1="354" x2="242" y2="344" />
              <line x1="244" y1="354" x2="252" y2="344" />
              <line x1="254" y1="354" x2="262" y2="344" />
              <line x1="338" y1="354" x2="346" y2="344" />
              <line x1="348" y1="354" x2="356" y2="344" />
              <line x1="358" y1="354" x2="366" y2="344" />
            </g>
          ) : (
            <g opacity={traits.facialMarks.includes('blush') ? 0.95 : 0.45}>
              <ellipse cx="246" cy="350" rx="26" ry="14" fill={`url(#${id('blushGrad')})`} />
              <ellipse cx="354" cy="350" rx="26" ry="14" fill={`url(#${id('blushGrad')})`} />
            </g>
          ))}

        {/* Elder subtle lines */}
        {isElder && (
          <g stroke={skinDeepShadow} strokeWidth="1.4" fill="none" opacity="0.5">
            <path d="M 244 342 Q 252 365 268 380" />
            <path d="M 356 342 Q 348 365 332 380" />
            <path d="M 272 252 Q 300 248 328 252" />
          </g>
        )}

        {/* Delicate Anime / Editorial Nose */}
        <path
          d="M 299 322 L 296 352 Q 300 356 305 352"
          fill="none"
          stroke={skinDeepShadow}
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.72"
        />

        {/* Facial Marks */}
        {traits.facialMarks.includes('freckles') && (
          <g fill={skinDeepShadow} opacity="0.65">
            {[
              [240, 344], [249, 348], [257, 343], [245, 355], [255, 354],
              [343, 343], [351, 348], [360, 344], [345, 354], [355, 355],
            ].map(([fx, fy], i) => (
              <circle key={i} cx={fx} cy={fy} r="1.7" />
            ))}
          </g>
        )}

        {traits.facialMarks.includes('beauty_mark') && (
          <circle cx="348" cy="336" r="2.6" fill="#2b1e1c" />
        )}

        {traits.facialMarks.includes('scar_eye') && (
          <g stroke="#9f2b38" strokeLinecap="round">
            <path d="M 246 278 L 263 342" strokeWidth="3.2" opacity="0.82" />
            <path d="M 248 278 L 265 342" stroke="#f9d5d3" strokeWidth="1" opacity="0.6" />
          </g>
        )}

        {traits.facialMarks.includes('scar_cheek') && (
          <path d="M 334 348 L 368 368" stroke="#9f2b38" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
        )}

        {traits.facialMarks.includes('face_tattoo') && (
          <g stroke={outfitAccent} fill="none" strokeWidth="2.2" opacity="0.85">
            <polygon points="300,242 308,256 300,270 292,256" />
            <path d="M 232 346 L 246 356 L 236 368" />
            <path d="M 368 346 L 354 356 L 364 368" />
          </g>
        )}

        {traits.facialMarks.includes('beard_stubble') && (
          <path
            d={`M ${300 - jawX + 8} 372 Q 300 ${chinY + 10} ${300 + jawX - 8} 372 Q 300 412 ${300 - jawX + 8} 372 Z`}
            fill={hairDark}
            opacity="0.22"
          />
        )}

        {traits.facialMarks.includes('beard_full') && (
          <path
            d={`M ${300 - jawX + 2} 355 Q 300 398 ${300 + jawX - 2} 355 C ${300 + jawX} 418, 344 452, 300 458 C 256 452, ${300 - jawX} 418, ${300 - jawX + 2} 355 Z`}
            fill={hairBase}
            stroke={lineColor}
            strokeWidth="1.8"
          />
        )}

        {traits.facialMarks.includes('beard_long') && (
          <path
            d={`M ${300 - jawX + 4} 360 Q 300 396 ${300 + jawX - 4} 360 C ${300 + jawX - 4} 440, 340 520, 300 558 C 260 520, ${300 - jawX + 4} 440, ${300 - jawX + 4} 360 Z`}
            fill={hairBase}
            stroke={lineColor}
            strokeWidth="1.8"
          />
        )}
      </g>

      {/* LAYER 8: EYES, EYEBROWS, MOUTH, MASK & EYEPATCH */}
      <g>
        {renderEye('left', eyeLeft)}
        {renderEye('right', eyeRight)}
        {renderEyebrows()}
        {renderMouth()}

        {traits.facialMarks.includes('eyepatch') && (
          <g>
            <line x1="205" y1="274" x2="310" y2="322" stroke="#18181b" strokeWidth="5" />
            <line x1="208" y1="312" x2="255" y2="310" stroke="#18181b" strokeWidth="4" />
            <path d="M 232 294 Q 256 286 280 296 Q 278 334 256 334 Q 232 332 232 294 Z" fill="#18181b" stroke={outfitAccent} strokeWidth="2" />
          </g>
        )}

        {traits.facialMarks.includes('half_mask') && (
          <path
            d={`M ${300 - faceW + 4} 348 Q 300 330 ${300 + faceW - 4} 348 L ${300 + jawX - 4} ${jawY + 12} Q 300 ${chinY + 10} ${300 - jawX + 4} ${jawY + 12} Z`}
            fill={outfitDark}
            stroke={outfitAccent}
            strokeWidth="2.4"
          />
        )}
      </g>

      {/* LAYER 9: FRONT HAIR & BANGS */}
      {renderFrontHair()}

      {/* LAYER 10: HEAD FANTASY FEATURES & ACCESSORIES */}
      <g>
        {traits.fantasyFeatures.includes('demon_horns') && (
          <g fill="#2d1924" stroke={lineColor} strokeWidth="2.2">
            <path d="M 232 198 C 194 172, 180 120, 206 86 C 204 128, 224 156, 254 176 Z" />
            <path d="M 368 198 C 406 172, 420 120, 394 86 C 396 128, 376 156, 346 176 Z" />
          </g>
        )}

        {traits.fantasyFeatures.includes('dragon_horns') && (
          <g fill={outfitAccent} stroke={lineColor} strokeWidth="2.2">
            <path d="M 238 188 C 198 156, 174 102, 162 60 C 184 96, 202 106, 214 82 C 216 118, 232 146, 260 172 Z" />
            <path d="M 362 188 C 402 156, 426 102, 438 60 C 416 96, 398 106, 386 82 C 384 118, 368 146, 340 172 Z" />
          </g>
        )}

        {(traits.fantasyFeatures.includes('fox_ears') ||
          traits.fantasyFeatures.includes('cat_ears')) && (
          <g>
            <polygon
              points={traits.fantasyFeatures.includes('fox_ears') ? '210,192 178,94 268,158' : '212,192 196,120 264,162'}
              fill={hairBase}
              stroke={lineColor}
              strokeWidth="2.2"
            />
            <polygon
              points={traits.fantasyFeatures.includes('fox_ears') ? '218,180 198,118 252,160' : '220,180 208,134 250,162'}
              fill="#f9c6cf"
            />
            <polygon
              points={traits.fantasyFeatures.includes('fox_ears') ? '390,192 422,94 332,158' : '388,192 404,120 336,162'}
              fill={hairBase}
              stroke={lineColor}
              strokeWidth="2.2"
            />
            <polygon
              points={traits.fantasyFeatures.includes('fox_ears') ? '382,180 402,118 348,160' : '380,180 392,134 350,162'}
              fill="#f9c6cf"
            />
          </g>
        )}

        {traits.accessories.includes('headband') && (
          <path d="M 204 236 Q 300 218 396 236 L 394 252 Q 300 234 206 252 Z" fill={outfitAccent} stroke={lineColor} strokeWidth="1.6" />
        )}

        {traits.accessories.includes('hairpin') && (
          <g transform="translate(362, 168) rotate(-26)">
            <line x1="-24" y1="0" x2="72" y2="0" stroke={outfitAccent} strokeWidth="4" strokeLinecap="round" />
            <circle cx="52" cy="0" r="11" fill={outfitAccentLight} stroke={lineColor} strokeWidth="1.5" />
            <circle cx="64" cy="-9" r="6" fill="#fda4af" />
            <circle cx="64" cy="9" r="6" fill="#fda4af" />
            <line x1="52" y1="11" x2="52" y2="44" stroke={outfitAccent} strokeWidth="2" />
            <circle cx="52" cy="46" r="4.5" fill={outfitAccentLight} />
          </g>
        )}

        {traits.accessories.includes('crown') && (
          <g transform="translate(300, 146)">
            <polygon
              points="-64,12 -74,-34 -34,-8 0,-46 34,-8 74,-34 64,12"
              fill="#f5c542"
              stroke={lineColor}
              strokeWidth="2.2"
            />
            <circle cx="0" cy="-16" r="7" fill="#e11d48" />
            <circle cx="-38" cy="-4" r="5" fill="#38bdf8" />
            <circle cx="38" cy="-4" r="5" fill="#38bdf8" />
          </g>
        )}

        {traits.accessories.includes('hat_witch') && (
          <g>
            <path d="M 192 178 Q 285 60 365 26 Q 350 96 408 178 Z" fill={outfitDark} stroke={lineColor} strokeWidth="2.4" />
            <path d="M 202 172 Q 300 192 398 172 L 392 154 Q 300 172 208 154 Z" fill={outfitAccent} stroke={lineColor} strokeWidth="1.8" />
          </g>
        )}

        {traits.accessories.includes('hat_bamboo') && (
          <path d="M 78 184 L 300 68 L 522 184 Q 300 222 78 184 Z" fill="#d9b26f" stroke={lineColor} strokeWidth="2.4" />
        )}

        {traits.accessories.includes('glasses_round') && (
          <g fill="rgba(255,255,255,0.14)" stroke="#3f3f46" strokeWidth="2.6">
            <circle cx="256" cy="310" r="28" />
            <circle cx="344" cy="310" r="28" />
            <path d="M 284 310 Q 300 304 316 310" fill="none" />
            <line x1="214" y1="306" x2="228" y2="309" />
            <line x1="372" y1="309" x2="386" y2="306" />
          </g>
        )}

        {traits.accessories.includes('glasses_rect') && (
          <g fill="rgba(255,255,255,0.14)" stroke="#27272a" strokeWidth="2.8">
            <rect x="224" y="292" width="62" height="34" rx="7" />
            <rect x="314" y="292" width="62" height="34" rx="7" />
            <line x1="286" y1="307" x2="314" y2="307" />
          </g>
        )}

        {traits.accessories.includes('monocle') && (
          <g>
            <circle cx="344" cy="310" r="27" fill="rgba(255,255,255,0.15)" stroke="#eab308" strokeWidth="3" />
            <path d="M 371 318 Q 386 380 374 468" fill="none" stroke="#eab308" strokeWidth="1.8" strokeDasharray="3 2" />
          </g>
        )}
      </g>

      {/* LAYER 11: FOREGROUND PARTICLES & ART STYLE VIGNETTE */}
      <g pointerEvents="none">
        {particles.slice(11).map((p, idx) =>
          traits.atmosphere === 'sakura' ? (
            <ellipse
              key={idx}
              cx={p.x}
              cy={p.y}
              rx={p.r * 2.4}
              ry={p.r * 1.2}
              transform={`rotate(${p.rot} ${p.x} ${p.y})`}
              fill="#fce7f3"
              opacity={p.op}
            />
          ) : (
            <circle key={idx} cx={p.x} cy={p.y} r={p.r * 0.9} fill={bg.glow} opacity={p.op * 0.85} />
          )
        )}

        <rect width="600" height="760" fill={`url(#${id('vignette')})`} />

        {/* Style-specific Signature Frames & Overlays */}
        {isManga && (
          <g>
            <rect x="14" y="14" width="572" height="732" fill="none" stroke="#09090b" strokeWidth="9" />
            <rect x="24" y="24" width="552" height="712" fill="none" stroke="#09090b" strokeWidth="2" />
            <rect x="460" y="704" width="108" height="28" fill="#09090b" />
            <text x="514" y="723" textAnchor="middle" fontFamily="sans-serif" fontSize="13" fontWeight="bold" fill="#ffffff" letterSpacing="2">
              MANGA
            </text>
          </g>
        )}

        {is2DAnim && (
          <g>
            <rect x="12" y="12" width="576" height="736" rx="14" fill="none" stroke="#14111a" strokeWidth="6" />
          </g>
        )}

        {isInkWash && (
          <g>
            <rect x="14" y="14" width="572" height="732" rx="6" fill="none" stroke="#57534e" strokeWidth="2" opacity="0.45" />
            {/* Traditional Vermilion Artist Seal Stamp */}
            <rect x="524" y="676" width="42" height="42" rx="4" fill="#b91c1c" opacity="0.88" />
            <rect x="528" y="680" width="34" height="34" rx="2" fill="none" stroke="#fef2f2" strokeWidth="1.5" />
            <text x="545" y="705" textAnchor="middle" fontSize="22" fontFamily="serif" fill="#fef2f2">
              印
            </text>
          </g>
        )}

        {isOil && (
          <g>
            <rect x="14" y="14" width="572" height="732" rx="8" fill="none" stroke="#f59e0b" strokeWidth="2.5" opacity="0.52" />
            <rect x="22" y="22" width="556" height="716" rx="4" fill="none" stroke="#fbbf24" strokeWidth="1" opacity="0.35" />
          </g>
        )}
      </g>
    </svg>
  );
};

