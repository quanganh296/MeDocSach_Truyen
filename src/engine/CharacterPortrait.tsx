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

  const reactUid = useId().replace(/:/g, '');
  // Combine React useId + style + seed so SVG <defs> IDs never collide across multi-portrait views
  const uid = `${reactUid}_${traits.artStyle}_${traits.seed}`;
  const id = (name: string) => `${uid}_${name}`;

  const isManga = traits.artStyle === 'manga';
  const is2DAnim = traits.artStyle === 'animation_2d';
  const isInkWash = traits.artStyle === 'ink_wash';
  const isOil = traits.artStyle === 'fantasy_oil';

  const isMale = traits.gender === 'male';
  const isFemale = traits.gender === 'female';
  const isChild = traits.ageGroup === 'child';
  const isElder = traits.ageGroup === 'elder';

  // Luminance-aware Manga B&W ink + screentone mapping (zero plastic gradients)
  const hairLum = hexLuminance(traits.hairColor);
  const outfitLum = hexLuminance(traits.outfitPrimaryColor);
  const isDarkMangaHair = isManga && hairLum < 0.36;
  const isLightMangaHair = isManga && hairLum >= 0.72;

  const toColor = (hex: string, role: 'skin' | 'hair' | 'outfit' | 'accent' | 'eye'): string => {
    if (isManga) {
      const lum = hexLuminance(hex);
      if (role === 'skin') return lum < 0.45 ? '#e4e4e7' : '#ffffff';
      if (role === 'hair') {
        if (lum < 0.36) return '#121216';
        if (lum >= 0.72) return '#ffffff';
        return '#d4d4d8';
      }
      if (role === 'eye') return lum > 0.65 ? '#71717a' : '#141418';
      if (role === 'accent') return lum > 0.55 ? '#f4f4f5' : '#27272a';
      return lum > 0.72 ? '#ffffff' : lum > 0.35 ? '#d4d4d8' : '#1b1b20';
    }
    if (is2DAnim) return role === 'skin' ? hex : saturateHex(hex, 0.28);
    if (isInkWash) return mixHex(hex, '#dcd4c4', role === 'skin' ? 0.08 : 0.22);
    return hex;
  };

  const skinBase = toColor(traits.skinTone, 'skin');
  const skinShadow = isManga ? '#e4e4e7' : mixHex(skinBase, '#9e5952', 0.22);
  const skinDeepShadow = isManga ? '#18181b' : mixHex(skinBase, '#7a3f3d', 0.38);

  const hairBase = toColor(traits.hairColor, 'hair');
  const hairDark = isManga
    ? isDarkMangaHair
      ? '#09090b'
      : '#a1a1aa'
    : shadeHex(hairBase, -0.34);
  const hairDeep = isManga ? '#09090b' : shadeHex(hairBase, -0.56);
  const hairLight = isManga ? '#ffffff' : shadeHex(hairBase, 0.28);
  const hairHighlight = isManga ? '#ffffff' : shadeHex(traits.hairHighlightColor || hairBase, 0.52);

  const outfitPrimary = toColor(traits.outfitPrimaryColor, 'outfit');
  const outfitDark = isManga ? '#141418' : shadeHex(outfitPrimary, -0.34);
  const outfitLight = isManga ? '#f4f4f5' : shadeHex(outfitPrimary, 0.22);
  const outfitAccent = toColor(traits.outfitAccentColor, 'accent');
  const outfitAccentDark = isManga ? '#18181b' : shadeHex(outfitAccent, -0.28);
  const outfitAccentLight = isManga ? '#ffffff' : shadeHex(outfitAccent, 0.36);

  const eyeLeft = toColor(traits.eyeColor, 'eye');
  const eyeRight = toColor(traits.eyeColorSecondary || traits.eyeColor, 'eye');

  // Authentic G-pen ink lineweight hierarchy
  const ink = isManga
    ? '#111115'
    : is2DAnim
      ? '#14111a'
      : isInkWash
        ? '#201d19'
        : isOil
          ? '#241917'
          : '#231b26';
  const outerW = is2DAnim ? 3.0 : isManga ? 2.2 : isInkWash ? 2.0 : isOil ? 1.5 : 2.0;
  const fineW = is2DAnim ? 1.6 : 1.15;

  const rawBg = ATMOSPHERE_PALETTES[traits.atmosphere];
  const bg = isManga
    ? { top: '#fdfdfd', mid: '#ffffff', bot: '#f8f8f9', glow: '#ffffff', accent: '#18181b' }
    : isInkWash
      ? { top: '#ede7db', mid: '#f5f0e5', bot: '#dfd7c6', glow: '#ffffff', accent: '#57534e' }
      : is2DAnim
        ? {
            top: saturateHex(rawBg.mid, 0.28),
            mid: saturateHex(rawBg.bot, 0.24),
            bot: shadeHex(saturateHex(rawBg.accent, 0.2), 0.28),
            glow: rawBg.glow,
            accent: rawBg.accent,
          }
        : rawBg;

  // Classic Manga Bust Anatomy
  const neckW = isMale ? 29 : isChild ? 21 : 23;
  const trapW = isMale ? 96 : isChild ? 66 : 74;
  const shoulderW = isMale ? 168 : isChild ? 114 : 134;
  const shoulderTopY = isChild ? 518 : 506;

  // Soft-angular Japanese Manga Jawline (more natural, less spiky cone)
  const cheekW =
    traits.faceShape === 'round'
      ? 92
      : traits.faceShape === 'angular'
        ? 88
        : traits.faceShape === 'sharp'
          ? 83
          : 86;
  const jawCornerW =
    traits.faceShape === 'angular'
      ? cheekW - 9
      : traits.faceShape === 'round'
        ? cheekW - 10
        : isMale
          ? cheekW - 14
          : cheekW - 17;
  const chinY = isChild ? 412 : isMale ? 426 : 418;
  const jawCornerY = isMale ? 372 : 366;
  const chinHalf = isMale ? 17 : 12;

  const facePath = `
    M ${300 - cheekW} 288
    C ${300 - cheekW} 218, ${300 - 66} 192, 300 192
    C ${300 + 66} 192, ${300 + cheekW} 218, ${300 + cheekW} 288
    C ${300 + cheekW} 324, ${300 + cheekW - 4} 349, ${300 + jawCornerW} ${jawCornerY}
    C ${300 + jawCornerW - 16} ${jawCornerY + 24}, ${300 + chinHalf + 14} ${chinY - 4}, ${300 + chinHalf} ${chinY - 1}
    Q 300 ${chinY + 4} ${300 - chinHalf} ${chinY - 1}
    C ${300 - chinHalf - 14} ${chinY - 4}, ${300 - jawCornerW + 16} ${jawCornerY + 24}, ${300 - jawCornerW} ${jawCornerY}
    C ${300 - cheekW + 4} 349, ${300 - cheekW} 324, ${300 - cheekW} 288
    Z
  `;

  const skinFill = isManga || is2DAnim ? skinBase : `url(#${id('skinGrad')})`;
  const hairFrontFill = isManga
    ? isDarkMangaHair
      ? '#121216'
      : isLightMangaHair
        ? '#ffffff'
        : `url(#${id('mangaHairTone')})`
    : is2DAnim
      ? hairBase
      : `url(#${id('hairFrontGrad')})`;
  const hairBackFill = isManga
    ? isDarkMangaHair
      ? '#0d0d11'
      : isLightMangaHair
        ? `url(#${id('mangaLightHairShadow')})`
        : `url(#${id('mangaHairToneDark')})`
    : is2DAnim
      ? hairDark
      : `url(#${id('hairBackGrad')})`;
  const outfitFill = isManga
    ? outfitLum < 0.35
      ? '#1b1b20'
      : outfitLum > 0.72
        ? '#ffffff'
        : `url(#${id('mangaClothTone')})`
    : is2DAnim
      ? outfitPrimary
      : `url(#${id('outfitGrad')})`;

  const particles = Array.from({ length: 14 }, (_, i) => ({
    x: Math.round(seededRand(traits.seed, i * 3 + 1) * 540 + 30),
    y: Math.round(seededRand(traits.seed, i * 3 + 2) * 680 + 30),
    r: Number((seededRand(traits.seed, i * 3 + 3) * 4 + 1.5).toFixed(1)),
    rot: Math.round(seededRand(traits.seed, i * 3 + 4) * 360),
    op: Number((seededRand(traits.seed, i * 3 + 5) * 0.45 + 0.25).toFixed(2)),
  }));

  // Authentic Hand-Inked Manga / Anime Eyes
  const renderMangaEye = (side: 'left' | 'right', irisHex: string) => {
    const dir = side === 'left' ? -1 : 1;
    const cx = side === 'left' ? 254 : 346;
    const cy = isChild ? 326 : 322;

    const irisDark = isManga ? '#09090b' : shadeHex(irisHex, -0.5);
    const irisBright = isManga ? '#ffffff' : shadeHex(irisHex, 0.46);
    const clipId = id(`mEyeClip_${side}`);
    const gradId = id(`mIrisGrad_${side}`);

    const eyeW = traits.eyeShape === 'round' ? 24 : traits.eyeShape === 'sharp_phoenix' ? 27 : 25;
    const archH =
      traits.eyeShape === 'round'
        ? 20
        : traits.eyeShape === 'narrow'
          ? 11
          : traits.eyeShape === 'sharp_phoenix'
            ? 14
            : isMale
              ? 14
              : 17.5;
    const outerTilt =
      traits.eyeShape === 'sharp_phoenix'
        ? -5.5
        : traits.eyeShape === 'gentle_droop'
          ? 4.5
          : traits.expression === 'cold' || traits.expression === 'fierce'
            ? -3
            : isFemale
              ? -1.5
              : -2;
    const irisRx = traits.eyeShape === 'round' ? 15 : isMale ? 12.6 : 14.2;
    const irisRy = traits.eyeShape === 'round' ? 18 : traits.eyeShape === 'narrow' ? 12.5 : isMale ? 15 : 17.5;

    const xIn = cx - dir * (eyeW - 2);
    const xOut = cx + dir * eyeW;
    const yIn = cy + 2;
    const yOut = cy + outerTilt;
    const yBot = cy + (traits.eyeShape === 'round' ? 16.5 : isMale ? 12 : 14.5);

    const scleraPath = `
      M ${xIn} ${yIn}
      Q ${cx - dir * 4} ${cy - archH * 1.15} ${xOut} ${yOut}
      Q ${xOut - dir * 3} ${yBot - 1} ${cx} ${yBot}
      Q ${xIn + dir * 4} ${yBot - 1} ${xIn} ${yIn}
      Z
    `;

    const lashThickness = isFemale ? 6.4 : isMale ? 4.5 : 5.4;
    const upperLashRibbon = `
      M ${xIn - dir * 1} ${yIn + 1.5}
      Q ${cx - dir * 4} ${cy - archH * 1.15 - lashThickness} ${xOut + dir * (isFemale ? 5.5 : 2)} ${yOut - (isFemale ? 3.2 : 1)}
      L ${xOut + dir * 1} ${yOut + 3.2}
      Q ${cx - dir * 2} ${cy - archH * 0.92} ${xIn + dir * 2} ${yIn + 2.2}
      Z
    `;

    return (
      <g key={side}>
        <defs>
          <clipPath id={clipId}>
            <path d={scleraPath} />
          </clipPath>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={irisDark} />
            <stop offset="38%" stopColor={irisHex} />
            <stop offset="78%" stopColor={irisBright} />
            <stop offset="100%" stopColor={irisDark} />
          </linearGradient>
        </defs>

        <path d={scleraPath} fill="#ffffff" />

        <g clipPath={`url(#${clipId})`}>
          <path
            d={`M ${xIn - dir * 4} ${cy - archH - 4} L ${xOut + dir * 4} ${cy - archH - 4} L ${xOut + dir * 4} ${cy - archH * 0.25} Q ${cx} ${cy - archH * 0.55} ${xIn - dir * 4} ${cy - archH * 0.15} Z`}
            fill={isManga ? '#d4d4d8' : '#cbd5e1'}
            opacity="0.52"
          />
          <ellipse
            cx={cx - dir * 0.8}
            cy={cy + 2}
            rx={irisRx}
            ry={irisRy}
            fill={isManga ? (hexLuminance(traits.eyeColor) > 0.62 ? '#a1a1aa' : '#18181b') : `url(#${gradId})`}
          />
          <path
            d={`M ${cx - irisRx - 2} ${cy - irisRy} L ${cx + irisRx + 2} ${cy - irisRy} L ${cx + irisRx + 2} ${cy + 2} Q ${cx} ${cy - 3} ${cx - irisRx - 2} ${cy + 2} Z`}
            fill={irisDark}
            opacity={isManga ? 0.92 : 0.55}
          />
          <ellipse
            cx={cx - dir * 0.8}
            cy={cy + irisRy * 0.55}
            rx={irisRx * 0.65}
            ry={irisRy * 0.34}
            fill={irisBright}
            opacity={isManga ? 0.94 : 0.8}
          />
          {isManga && (
            <g stroke="#09090b" strokeWidth="0.9" opacity="0.55">
              <line x1={cx - 6} y1={cy + 3} x2={cx - 8} y2={cy + 14} />
              <line x1={cx} y1={cy + 4} x2={cx} y2={cy + 15} />
              <line x1={cx + 6} y1={cy + 3} x2={cx + 8} y2={cy + 14} />
            </g>
          )}
          <ellipse cx={cx - dir * 0.8} cy={cy + 1.5} rx={irisRx * 0.43} ry={irisRy * 0.45} fill="#09090b" />
          <ellipse cx={cx - dir * 0.8} cy={cy + 2} rx={irisRx} ry={irisRy} fill="none" stroke={ink} strokeWidth="1.5" />
          <ellipse
            cx={cx - 5.5}
            cy={cy - 4.2}
            rx={traits.expression === 'cold' ? 2.5 : 4.4}
            ry={traits.expression === 'cold' ? 2.5 : 5}
            fill="#ffffff"
          />
          <circle cx={cx + 5.6} cy={cy + 6.8} r={traits.expression === 'cold' ? 1.3 : 2.2} fill="#ffffff" />
        </g>

        <path d={upperLashRibbon} fill={ink} />

        {isFemale && (
          <g stroke={ink} strokeLinecap="round" fill="none">
            <path d={`M ${xOut + dir * 1} ${yOut - 1} Q ${xOut + dir * 6.5} ${yOut - 3.5} ${xOut + dir * 9} ${yOut - 7}`} strokeWidth="2.1" />
            <path d={`M ${xOut - dir * 2} ${yOut + 3} L ${xOut + dir * 4.5} ${yOut + 4}`} strokeWidth="1.3" />
          </g>
        )}

        <path
          d={`M ${xIn + dir * 4} ${cy - archH * 0.82} Q ${cx - dir * 2} ${cy - archH * 1.48} ${xOut - dir * 2} ${yOut - 6}`}
          fill="none"
          stroke={ink}
          strokeWidth={fineW}
          opacity="0.7"
          strokeLinecap="round"
        />

        <path
          d={`M ${cx - dir * 4} ${yBot} Q ${cx + dir * 11} ${yBot} ${xOut - dir * 2} ${yOut + 10}`}
          fill="none"
          stroke={ink}
          strokeWidth="1.45"
          strokeLinecap="round"
          opacity="0.82"
        />
      </g>
    );
  };

  const renderEyebrows = () => {
    const browFill = isManga ? '#121216' : traits.hairStyle === 'bald' ? '#332c29' : shadeHex(hairBase, -0.24);
    const thick = isMale ? 4.4 : 2.7;

    const drawBrow = (side: 'left' | 'right') => {
      const dir = side === 'left' ? -1 : 1;
      const xIn = 300 + dir * 23;
      const xMid = 300 + dir * 48;
      const xOut = 300 + dir * 75;
      const yBase = isChild ? 296 : 292;

      let y1 = yBase + 2;
      let y2 = yBase - 6;
      let y3 = yBase + 1;

      if (traits.expression === 'fierce') {
        y1 = yBase + 9;
        y2 = yBase - 2;
        y3 = yBase - 8;
      } else if (traits.expression === 'cold') {
        y1 = yBase + 4;
        y2 = yBase - 1;
        y3 = yBase - 3;
      } else if (traits.expression === 'melancholy' || traits.expression === 'shy') {
        y1 = yBase - 6;
        y2 = yBase - 2;
        y3 = yBase + 6;
      } else if (traits.expression === 'smirk' && side === 'right') {
        y1 = yBase + 2;
        y2 = yBase - 11;
        y3 = yBase - 4;
      } else if (traits.expression === 'cheerful' || traits.expression === 'gentle_smile') {
        y1 = yBase - 2;
        y2 = yBase - 9;
        y3 = yBase - 1;
      }

      return (
        <path
          key={side}
          d={`M ${xIn} ${y1} Q ${xMid} ${y2 - thick} ${xOut} ${y3} Q ${xMid} ${y2 + 1} ${xIn} ${y1 + thick * 0.75} Z`}
          fill={browFill}
        />
      );
    };

    return (
      <g>
        {drawBrow('left')}
        {drawBrow('right')}
      </g>
    );
  };

  const renderMouth = () => {
    const my = isChild ? 382 : 386;
    const lipFill = isManga ? '#d4d4d8' : '#c95b65';

    switch (traits.expression) {
      case 'cheerful':
        return (
          <g>
            <path d={`M 281 ${my - 2} Q 300 ${my + 19} 319 ${my - 2} Q 300 ${my + 3} 281 ${my - 2} Z`} fill={isManga ? '#27272a' : '#b84a56'} stroke={ink} strokeWidth="1.8" />
            <path d={`M 286 ${my} Q 300 ${my + 4} 314 ${my}`} stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        );
      case 'gentle_smile':
        return (
          <g>
            <path d={`M 284 ${my - 1} Q 300 ${my + 9} 316 ${my - 1}`} fill="none" stroke={ink} strokeWidth="1.85" strokeLinecap="round" />
            <path d={`M 295 ${my + 7} Q 300 ${my + 9} 305 ${my + 7}`} fill="none" stroke={ink} strokeWidth="1.05" opacity="0.45" strokeLinecap="round" />
          </g>
        );
      case 'smirk':
        return (
          <g>
            <path d={`M 285 ${my + 2} Q 303 ${my + 3} 320 ${my - 6}`} fill="none" stroke={ink} strokeWidth="1.95" strokeLinecap="round" />
            <path d={`M 296 ${my + 7} Q 302 ${my + 8} 307 ${my + 6}`} fill="none" stroke={ink} strokeWidth="1.05" opacity="0.45" strokeLinecap="round" />
          </g>
        );
      case 'cold':
        return (
          <g>
            <path d={`M 287 ${my + 1} L 297 ${my + 1.5} M 303 ${my + 1.5} L 313 ${my + 1}`} fill="none" stroke={ink} strokeWidth="1.75" strokeLinecap="round" />
            <path d={`M 296 ${my + 6} Q 300 ${my + 7.5} 304 ${my + 6}`} fill="none" stroke={ink} strokeWidth="1" opacity="0.4" strokeLinecap="round" />
          </g>
        );
      case 'melancholy':
        return <path d={`M 287 ${my + 4} Q 300 ${my - 2} 313 ${my + 4}`} fill="none" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />;
      case 'fierce':
        return (
          <g>
            <path d={`M 282 ${my + 4} Q 300 ${my - 5} 318 ${my + 4}`} fill="none" stroke={ink} strokeWidth="2.1" strokeLinecap="round" />
            <path d={`M 294 ${my + 7} Q 300 ${my + 5} 306 ${my + 7}`} fill="none" stroke={ink} strokeWidth="1.1" opacity="0.5" strokeLinecap="round" />
          </g>
        );
      case 'shy':
        return <path d={`M 292 ${my + 1} Q 300 ${my + 5} 308 ${my + 1}`} fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />;
      case 'mysterious':
        return <path d={`M 286 ${my + 1} Q 300 ${my + 6} 316 ${my - 1}`} fill="none" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />;
      default:
        return (
          <g>
            <path d={`M 287 ${my} Q 294 ${my + 2.5} 299 ${my + 1.5} M 302 ${my + 1.5} Q 308 ${my + 2.5} 313 ${my}`} fill="none" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
            {isFemale && !isManga && <ellipse cx="300" cy={my + 4.5} rx="8" ry="2.2" fill={lipFill} opacity="0.32" />}
            <path d={`M 296 ${my + 7} Q 300 ${my + 8.5} 304 ${my + 7}`} fill="none" stroke={ink} strokeWidth="1" opacity="0.45" strokeLinecap="round" />
          </g>
        );
    }
  };

  // Back Hair — natural tapered nape tufts for short/messy/spiky male hair, flowing inked strands for long hair!
  const renderBackHair = () => {
    if (traits.hairStyle === 'bald') return null;

    switch (traits.hairStyle) {
      case 'long_straight':
        return (
          <g stroke={ink} strokeWidth={outerW} strokeLinejoin="round">
            <path
              d="M 184 252 C 170 340, 152 496, 134 736 L 166 694 L 180 760 L 420 760 L 434 694 L 466 736 C 448 496, 430 340, 416 252 C 402 156, 360 122, 300 122 C 240 122, 198 156, 184 252 Z"
              fill={hairBackFill}
            />
            <g stroke={isDarkMangaHair ? '#ffffff' : ink} strokeWidth={fineW} fill="none" opacity={isDarkMangaHair ? 0.24 : 0.42}>
              <path d="M 184 358 C 174 475, 162 595, 154 710" />
              <path d="M 416 358 C 426 475, 438 595, 446 710" />
              <path d="M 208 430 C 200 530, 196 635, 194 735" />
              <path d="M 392 430 C 400 530, 404 635, 406 735" />
            </g>
          </g>
        );
      case 'long_wavy':
        return (
          <g stroke={ink} strokeWidth={outerW} strokeLinejoin="round">
            <path
              d="M 182 250 C 146 316, 178 394, 138 476 C 108 538, 162 612, 122 694 L 166 672 L 154 760 L 446 760 L 434 672 L 478 694 C 438 612, 492 538, 462 476 C 422 394, 454 316, 418 250 C 404 154, 360 120, 300 120 C 240 120, 196 154, 182 250 Z"
              fill={hairBackFill}
            />
            <g stroke={isDarkMangaHair ? '#ffffff' : ink} strokeWidth={fineW} fill="none" opacity={isDarkMangaHair ? 0.28 : 0.4}>
              <path d="M 176 385 Q 144 455 178 525 T 156 695" />
              <path d="M 424 385 Q 456 455 422 525 T 444 695" />
              <path d="M 200 440 Q 186 520 208 595" />
              <path d="M 400 440 Q 414 520 392 595" />
            </g>
          </g>
        );
      case 'medium_layered':
        return (
          <path
            d="M 184 256 C 168 330, 160 416, 154 486 L 182 464 L 194 520 L 226 490 L 244 524 L 356 524 L 374 490 L 406 520 L 418 464 L 446 486 C 440 416, 432 330, 416 256 C 400 156, 358 122, 300 122 C 242 122, 200 156, 184 256 Z"
            fill={hairBackFill}
            stroke={ink}
            strokeWidth={outerW}
            strokeLinejoin="round"
          />
        );
      case 'bob':
        return (
          <path
            d="M 186 258 C 168 322, 166 392, 196 438 L 218 424 L 236 446 L 364 446 L 382 424 L 404 438 C 434 392, 432 322, 414 258 C 400 158, 358 126, 300 126 C 242 126, 200 158, 186 258 Z"
            fill={hairBackFill}
            stroke={ink}
            strokeWidth={outerW}
            strokeLinejoin="round"
          />
        );
      case 'high_ponytail':
        return (
          <g stroke={ink} strokeWidth={outerW} strokeLinejoin="round">
            <path d="M 310 130 C 392 102, 474 178, 472 340 C 470 462, 436 565, 398 644 L 402 562 L 376 604 C 392 496, 404 390, 392 288 C 384 220, 354 176, 304 166 Z" fill={hairBackFill} />
            <path d="M 194 258 C 188 168, 236 126, 300 126 C 364 126, 412 168, 406 258 L 392 368 L 368 416 L 232 416 L 208 368 Z" fill={hairBackFill} />
            <path d="M 316 136 Q 338 122 358 146 L 346 162 Q 324 146 316 136 Z" fill={outfitAccent} strokeWidth="1.8" />
          </g>
        );
      case 'twin_tails':
        return (
          <g stroke={ink} strokeWidth={outerW} strokeLinejoin="round">
            <path d="M 206 206 C 136 228, 102 338, 108 492 C 112 588, 134 656, 158 704 L 166 632 L 184 674 C 180 568, 178 468, 194 358 C 202 292, 214 246, 226 226 Z" fill={hairBackFill} />
            <path d="M 394 206 C 464 228, 498 338, 492 492 C 488 588, 466 656, 442 704 L 434 632 L 416 674 C 420 568, 422 468, 406 358 C 398 292, 386 246, 374 226 Z" fill={hairBackFill} />
            <path d="M 194 258 C 190 166, 236 126, 300 126 C 364 126, 410 166, 406 258 L 392 368 L 368 412 L 232 412 L 208 368 Z" fill={hairBackFill} />
            <circle cx="198" cy="214" r="12" fill={outfitAccent} strokeWidth="1.8" />
            <circle cx="402" cy="214" r="12" fill={outfitAccent} strokeWidth="1.8" />
          </g>
        );
      case 'ancient_bun':
        return (
          <g stroke={ink} strokeWidth={outerW} strokeLinejoin="round">
            <path d="M 252 142 C 244 90, 356 90, 348 142 C 344 160, 256 160, 252 142 Z" fill={hairFrontFill} />
            <path d="M 252 142 Q 300 160 348 142 L 344 128 Q 300 142 256 128 Z" fill={outfitAccent} strokeWidth="1.8" />
            <path d="M 184 252 C 166 350, 152 515, 138 760 L 462 760 C 448 515, 434 350, 416 252 C 402 160, 358 128, 300 128 C 242 128, 198 160, 184 252 Z" fill={hairBackFill} />
          </g>
        );
      case 'braid':
        return (
          <g stroke={ink} strokeWidth={outerW} strokeLinejoin="round">
            <path d="M 194 256 C 190 166, 236 126, 300 126 C 364 126, 410 166, 406 256 L 394 388 L 206 388 Z" fill={hairBackFill} />
            {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
              <ellipse
                key={idx}
                cx={404 - idx * 4}
                cy={404 + idx * 42}
                rx={23 - idx * 1.3}
                ry={25}
                transform={`rotate(${idx % 2 === 0 ? 18 : -18} ${404 - idx * 4} ${404 + idx * 42})`}
                fill={idx % 2 === 0 ? hairFrontFill : hairBackFill}
              />
            ))}
            <path d="M 372 688 L 384 736 L 364 720 Z" fill={hairFrontFill} />
            <rect x="368" y="676" width="24" height="10" rx="4" fill={outfitAccent} strokeWidth="1.6" />
          </g>
        );
      case 'spiky':
        // Tapered dynamic shonen spiky silhouette with clean inward nape tufts (no boxy mushroom sides!)
        return (
          <path
            d="M 196 276 L 154 242 L 188 216 L 160 164 L 210 156 L 222 104 L 268 134 L 304 92 L 336 130 L 386 106 L 386 158 L 438 168 L 412 216 L 444 248 L 404 282 L 406 334 L 384 366 L 364 416 L 340 434 L 328 416 L 272 416 L 260 434 L 236 416 L 216 366 L 194 334 Z"
            fill={hairBackFill}
            stroke={ink}
            strokeWidth={outerW}
            strokeLinejoin="round"
          />
        );
      case 'messy':
        // Authentic messy anime/manga boy hair with pointed nape tufts tucked cleanly behind neck
        return (
          <path
            d="M 190 278 L 164 256 L 182 218 L 172 174 L 210 154 L 232 118 L 276 134 L 314 108 L 348 134 L 390 124 L 402 166 L 432 198 L 414 244 L 430 278 L 404 316 L 408 358 L 384 388 L 372 426 L 348 412 L 334 440 L 318 418 L 282 418 L 266 440 L 252 412 L 228 426 L 216 388 L 192 358 L 196 316 Z"
            fill={hairBackFill}
            stroke={ink}
            strokeWidth={outerW}
            strokeLinejoin="round"
          />
        );
      case 'short_neat':
      default:
        // Clean tapered short manga hair hugging the nape neatly
        return (
          <path
            d="M 194 274 L 182 242 L 194 202 C 204 150, 248 122, 300 122 C 354 122, 398 152, 406 202 L 418 242 L 406 274 L 404 330 L 382 374 L 360 416 L 338 430 L 326 414 L 274 414 L 262 430 L 240 416 L 218 374 L 196 330 Z"
            fill={hairBackFill}
            stroke={ink}
            strokeWidth={outerW}
            strokeLinejoin="round"
          />
        );
    }
  };

  // Multi-Strand Front Hair with Authentic Tapered Manga Highlights (NO stiff jagged zigzag!)
  const renderFrontHair = () => {
    if (traits.hairStyle === 'bald') return null;

    const hasLongFaceFraming =
      traits.hairStyle === 'long_straight' ||
      traits.hairStyle === 'long_wavy' ||
      traits.hairStyle === 'ancient_bun' ||
      traits.hairStyle === 'twin_tails' ||
      traits.hairStyle === 'braid' ||
      traits.hairStyle === 'medium_layered';

    const bangsPath = (() => {
      switch (traits.bangsStyle) {
        case 'full':
          return `
            M 190 282 C 186 178, 234 130, 300 130 C 366 130, 414 178, 410 282
            L 398 322 L 384 270 L 372 298 L 358 262 L 344 300 L 326 260 L 310 298
            L 292 258 L 274 300 L 258 262 L 240 298 L 226 270 L 210 322 Z
          `;
        case 'wispy':
          return `
            M 190 284 C 186 178, 234 130, 300 130 C 366 130, 414 178, 410 284
            L 398 326 L 382 256 L 368 296 L 352 246 L 336 298 L 318 238 L 304 294
            L 286 238 L 268 296 L 250 248 L 232 296 L 216 256 L 202 326 Z
          `;
        case 'curtain':
          return `
            M 188 288 C 184 176, 232 128, 300 128 C 368 128, 416 176, 412 288
            L 402 342 L 386 306 C 382 258, 354 222, 304 202
            L 322 252 L 298 212 L 280 256 L 292 204
            C 246 222, 218 258, 214 306 L 198 342 Z
          `;
        case 'slick_back':
          return `
            M 194 278 C 188 180, 234 130, 300 130 C 366 130, 412 180, 406 278
            L 394 248 C 378 214, 344 192, 306 188 L 318 218 L 292 188
            C 254 192, 222 214, 206 248 Z
          `;
        case 'side_swept':
        case 'none':
        default:
          return `
            M 188 286 C 184 176, 234 128, 300 128 C 366 128, 416 176, 412 286
            L 402 334 L 384 278 L 372 310 L 356 248
            C 332 284, 304 308, 264 310 L 282 276 L 244 302 L 260 260 L 224 294 L 212 270 L 198 334 Z
          `;
      }
    })();

    return (
      <g>
        {hasLongFaceFraming ? (
          <g fill={hairFrontFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round">
            <path d="M 206 242 C 188 314, 188 418, 220 518 C 216 446, 222 368, 226 290 Z" />
            <path d="M 394 242 C 412 314, 412 418, 380 518 C 384 446, 378 368, 374 290 Z" />
            <path d="M 218 310 C 212 370, 224 416, 246 446 C 234 402, 228 364, 226 310 Z" />
            <path d="M 382 310 C 388 370, 376 416, 354 446 C 366 402, 372 364, 374 310 Z" />
          </g>
        ) : (
          <g fill={hairFrontFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round">
            <path d="M 206 258 C 198 304, 206 346, 224 374 C 220 338, 220 304, 224 272 Z" />
            <path d="M 394 258 C 402 304, 394 346, 376 374 C 380 338, 380 304, 376 272 Z" />
          </g>
        )}

        <path d={bangsPath} fill={hairFrontFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round" />

        {/* Organic loose top strand breaking crown silhouette */}
        <path
          d="M 294 132 Q 312 102 340 118 Q 318 116 306 134 Z"
          fill={hairFrontFill}
          stroke={ink}
          strokeWidth={fineW + 0.5}
          strokeLinejoin="round"
        />

        {/* Delicate G-Pen hair strand flow lines radiating from crown */}
        <g
          stroke={isDarkMangaHair ? '#ffffff' : ink}
          strokeWidth={fineW}
          fill="none"
          strokeLinecap="round"
          opacity={isDarkMangaHair ? 0.3 : 0.48}
        >
          <path d="M 300 144 Q 262 178 248 250" />
          <path d="M 300 144 Q 282 184 278 254" />
          <path d="M 300 144 Q 320 184 328 250" />
          <path d="M 300 144 Q 348 180 364 248" />
          {isLightMangaHair && (
            <>
              <path d="M 244 166 Q 222 206 218 266" />
              <path d="M 356 166 Q 378 206 382 266" />
            </>
          )}
        </g>

        {/* Sleek Hand-Inked Curved Strand-Flow Specular Highlights (replaces robotic zig-zag!) */}
        {isDarkMangaHair ? (
          <g fill="#ffffff" opacity="0.92">
            <path d="M 222 216 Q 238 192 260 184 Q 244 198 232 222 Z" />
            <path d="M 248 206 Q 266 184 286 182 Q 270 194 256 212 Z" />
            <path d="M 314 182 Q 336 184 352 206 Q 332 194 316 190 Z" />
            <path d="M 340 184 Q 362 192 378 216 Q 360 202 346 192 Z" />
          </g>
        ) : !isLightMangaHair ? (
          <g fill={hairHighlight} opacity={is2DAnim ? 0.6 : 0.48}>
            <path d="M 222 216 Q 238 192 260 184 Q 244 198 232 222 Z" />
            <path d="M 248 206 Q 266 184 286 182 Q 270 194 256 212 Z" />
            <path d="M 314 182 Q 336 184 352 206 Q 332 194 316 190 Z" />
            <path d="M 340 184 Q 362 192 378 216 Q 360 202 346 192 Z" />
          </g>
        ) : null}
      </g>
    );
  };

  // Detailed Outfits with Authentic Manga Lapels, Shirt Collars, & Dynamic Cloth Creases
  const renderOutfit = () => {
    const sL = 300 - shoulderW;
    const sR = 300 + shoulderW;
    const tL = 300 - trapW;
    const tR = 300 + trapW;

    const torsoPath = `
      M ${sL - 22} 760
      L ${sL + 4} ${shoulderTopY + 72}
      C ${sL + 10} ${shoulderTopY + 18}, ${sL + 26} ${shoulderTopY + 2}, ${tL} ${shoulderTopY - 12}
      L ${300 - neckW - 8} ${shoulderTopY - 26}
      L ${300 + neckW + 8} ${shoulderTopY - 26}
      L ${tR} ${shoulderTopY - 12}
      C ${sR - 26} ${shoulderTopY + 2}, ${sR - 10} ${shoulderTopY + 18}, ${sR - 4} ${shoulderTopY + 72}
      L ${sR + 22} 760
      Z
    `;

    const clothFolds = (
      <g stroke={ink} strokeWidth={fineW} fill="none" strokeLinecap="round" opacity="0.65">
        <path d={`M ${sL + 42} 628 Q ${sL + 56} 668 ${sL + 46} 735`} />
        <path d={`M ${sL + 56} 642 L ${sL + 72} 668`} />
        <path d={`M ${sR - 42} 628 Q ${sR - 56} 668 ${sR - 46} 735`} />
        <path d={`M ${sR - 56} 642 L ${sR - 72} 668`} />
      </g>
    );

    switch (traits.outfitStyle) {
      case 'ancient_robe':
        return (
          <g>
            <path d={torsoPath} fill={outfitFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round" />
            <path d="M 262 478 L 300 578 L 338 478 L 326 476 L 300 546 L 274 476 Z" fill="#ffffff" stroke={ink} strokeWidth="1.6" />
            <path d="M 248 482 L 328 640 L 348 640 L 268 478 Z" fill={outfitAccent} stroke={ink} strokeWidth="1.9" />
            <path d="M 352 482 L 298 594 L 314 612 L 368 486 Z" fill={outfitAccentDark} stroke={ink} strokeWidth="1.7" />
            <path d="M 224 688 Q 300 706 376 688 L 380 726 Q 300 742 220 726 Z" fill={outfitAccent} stroke={ink} strokeWidth="1.9" />
            <circle cx="300" cy="710" r="13" fill={outfitAccentLight} stroke={ink} strokeWidth="1.6" />
            {clothFolds}
          </g>
        );

      case 'ao_dai':
        return (
          <g>
            <path d={torsoPath} fill={outfitFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round" />
            <path d={`M ${300 - neckW - 5} 458 Q 300 472 ${300 + neckW + 5} 458 L ${300 + neckW + 8} 488 Q 300 502 ${300 - neckW - 8} 488 Z`} fill={outfitPrimary} stroke={ink} strokeWidth="1.9" />
            <path d={`M ${300 - neckW - 5} 465 Q 300 478 ${300 + neckW + 5} 465`} fill="none" stroke={outfitAccent} strokeWidth="3" />
            <path d={`M ${300 - neckW - 6} 488 L ${sL + 46} 618`} stroke={ink} strokeWidth={fineW} opacity="0.55" />
            <path d={`M ${300 + neckW + 6} 488 L ${sR - 46} 618`} stroke={ink} strokeWidth={fineW} opacity="0.55" />
            {clothFolds}
          </g>
        );

      case 'fantasy_armor':
        return (
          <g>
            <path d={torsoPath} fill={outfitFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round" />
            <path d="M 228 512 L 300 546 L 372 512 L 358 678 L 300 712 L 242 678 Z" fill={outfitLight} stroke={ink} strokeWidth="2.1" />
            <path d="M 300 546 L 300 712" stroke={ink} strokeWidth="2" />
            <path d="M 228 512 L 300 546 L 372 512" fill="none" stroke={outfitAccent} strokeWidth="5.5" />
            <path d={`M ${sL - 12} 546 Q ${sL + 36} 468 ${tL + 4} 492 L ${tL - 10} 574 Q ${sL + 20} 596 ${sL - 12} 546 Z`} fill={outfitPrimary} stroke={ink} strokeWidth="2.4" />
            <path d={`M ${sR + 12} 546 Q ${sR - 36} 468 ${tR - 4} 492 L ${tR + 10} 574 Q ${sR - 20} 596 ${sR + 12} 546 Z`} fill={outfitPrimary} stroke={ink} strokeWidth="2.4" />
            <polygon points="300,564 315,588 300,612 285,588" fill={outfitAccent} stroke={ink} strokeWidth="1.9" />
          </g>
        );

      case 'mage_cloak':
        return (
          <g>
            <path d={`M ${sL - 44} 760 L ${sL - 10} 532 Q ${tL - 12} 478 300 476 Q ${tR + 12} 478 ${sR + 10} 532 L ${sR + 44} 760 Z`} fill={outfitFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round" />
            <path d="M 196 512 Q 300 564 404 512 Q 378 472 300 476 Q 222 472 196 512 Z" fill={outfitDark} stroke={ink} strokeWidth="2.2" />
            <path d="M 272 532 L 328 532 L 334 760 L 266 760 Z" fill={outfitDark} stroke={outfitAccent} strokeWidth="2.2" />
            <circle cx="300" cy="528" r="15" fill={outfitAccent} stroke={ink} strokeWidth="2" />
            {clothFolds}
          </g>
        );

      case 'noble_coat':
        return (
          <g>
            <path d={torsoPath} fill={outfitFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round" />
            <path d="M 268 478 L 332 478 L 314 606 L 300 624 L 286 606 Z" fill="#ffffff" stroke={ink} strokeWidth="1.7" />
            <circle cx="300" cy="518" r="9" fill={outfitAccent} stroke={ink} strokeWidth="1.5" />
            <path d="M 248 480 L 282 595 L 242 618 L 222 508 Z" fill={outfitDark} stroke={ink} strokeWidth="2" />
            <path d="M 352 480 L 318 595 L 358 618 L 378 508 Z" fill={outfitDark} stroke={ink} strokeWidth="2" />
            {[595, 645, 695].map((by) => (
              <g key={by} fill={outfitAccent} stroke={ink} strokeWidth="1.4">
                <circle cx="268" cy={by} r="6" />
                <circle cx="332" cy={by} r="6" />
                <line x1="274" y1={by} x2="326" y2={by} stroke={outfitAccent} strokeWidth="2.2" />
              </g>
            ))}
            {clothFolds}
          </g>
        );

      case 'modern_suit':
        return (
          <g>
            <path d={torsoPath} fill={outfitFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round" />
            <path d="M 266 476 L 300 634 L 334 476 Z" fill="#ffffff" stroke={ink} strokeWidth="1.7" />
            <polygon points="292,494 308,494 314,612 300,636 286,612" fill={outfitAccent} stroke={ink} strokeWidth="1.6" />
            <polygon points="290,486 310,486 306,499 294,499" fill={outfitAccentDark} stroke={ink} strokeWidth="1.5" />
            <path d="M 254 478 L 298 634 L 246 592 L 260 554 L 238 538 Z" fill={outfitDark} stroke={ink} strokeWidth="2" />
            <path d="M 346 478 L 302 634 L 354 592 L 340 554 L 362 538 Z" fill={outfitDark} stroke={ink} strokeWidth="2" />
            {clothFolds}
          </g>
        );

      case 'school_uniform':
        return (
          <g>
            <path d={torsoPath} fill={outfitFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round" />
            {/* Crisp Japanese Manga School Blazer Lapels & Inner Shirt */}
            <path d="M 264 478 L 300 594 L 336 478 Z" fill="#ffffff" stroke={ink} strokeWidth="1.8" />
            <path d="M 250 480 L 292 558 L 240 552 L 254 522 L 236 512 Z" fill={outfitDark} stroke={ink} strokeWidth="1.8" opacity={isManga ? 0.16 : 0.9} />
            <path d="M 350 480 L 308 558 L 360 552 L 346 522 L 364 512 Z" fill={outfitDark} stroke={ink} strokeWidth="1.8" opacity={isManga ? 0.16 : 0.9} />
            <path d="M 262 478 L 288 532 L 254 526 Z" fill="#ffffff" stroke={ink} strokeWidth="1.6" />
            <path d="M 338 478 L 312 532 L 346 526 Z" fill="#ffffff" stroke={ink} strokeWidth="1.6" />
            {isFemale ? (
              <g fill={outfitAccent} stroke={ink} strokeWidth="1.6" strokeLinejoin="round">
                <polygon points="300,536 270,518 266,550" />
                <polygon points="300,536 330,518 334,550" />
                <polygon points="295,540 282,592 296,584" />
                <polygon points="305,540 318,592 304,584" />
                <circle cx="300" cy="536" r="7" />
              </g>
            ) : (
              <polygon points="292,512 308,512 314,616 300,636 286,616" fill={outfitAccent} stroke={ink} strokeWidth="1.6" />
            )}
            <line x1="300" y1="594" x2="300" y2="760" stroke={ink} strokeWidth="1.6" />
            <circle cx="290" cy="642" r="4" fill={outfitAccent} stroke={ink} strokeWidth="1.2" />
            <circle cx="290" cy="688" r="4" fill={outfitAccent} stroke={ink} strokeWidth="1.2" />
            {clothFolds}
          </g>
        );

      case 'evening_dress':
        return (
          <g>
            <path
              d={`M ${sL + 4} 570 C ${sL + 16} 512, ${tL} 494, ${300 - neckW - 4} 480 L ${300 + neckW + 4} 480 C ${tR} 494, ${sR - 16} 512, ${sR - 4} 570 L ${sR + 18} 760 L ${sL - 18} 760 Z`}
              fill={skinFill}
              stroke={ink}
              strokeWidth={outerW}
            />
            <path
              d={`M ${sL - 10} 760 L ${sL + 22} 584 Q 258 552 300 586 Q 342 552 ${sR - 22} 584 L ${sR + 10} 760 Z`}
              fill={outfitFill}
              stroke={ink}
              strokeWidth={outerW}
            />
            <path d={`M ${sL + 24} 588 Q 258 560 300 592 Q 342 560 ${sR - 24} 588`} fill="none" stroke={outfitAccent} strokeWidth="3.5" />
          </g>
        );

      case 'hoodie':
        return (
          <g>
            <path d={torsoPath} fill={outfitFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round" />
            <path d="M 228 498 Q 300 546 372 498 Q 354 466 300 476 Q 246 466 228 498 Z" fill={outfitDark} stroke={ink} strokeWidth="2.1" />
            <path d="M 278 524 L 274 618" stroke={outfitAccent} strokeWidth="4" strokeLinecap="round" />
            <path d="M 322 524 L 326 618" stroke={outfitAccent} strokeWidth="4" strokeLinecap="round" />
            {clothFolds}
          </g>
        );

      case 'cyberpunk_jacket':
        return (
          <g>
            <path d={torsoPath} fill={outfitFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round" />
            <path d="M 232 500 L 246 442 L 354 442 L 368 500 Q 300 530 232 500 Z" fill={outfitDark} stroke={ink} strokeWidth="2.4" />
            <path d="M 254 510 L 272 760" stroke={outfitAccent} strokeWidth="3.2" />
            <path d="M 346 510 L 328 760" stroke={outfitAccent} strokeWidth="3.2" />
            {clothFolds}
          </g>
        );

      case 'leather_jacket':
        return (
          <g>
            <path d={torsoPath} fill={outfitFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round" />
            <path d="M 264 480 L 300 618 L 336 480 Z" fill={outfitAccent} stroke={ink} strokeWidth="1.7" />
            <path d="M 248 480 L 284 574 L 226 558 Z" fill={outfitDark} stroke={ink} strokeWidth="2.1" />
            <path d="M 352 480 L 316 574 L 374 558 Z" fill={outfitDark} stroke={ink} strokeWidth="2.1" />
            {clothFolds}
          </g>
        );

      case 'modern_casual':
      default:
        return (
          <g>
            {/* Stylish Open Manga Jacket with Raised Collar, Lapels & Inner Crew/V-Neck Tee */}
            <path d={torsoPath} fill={outfitFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round" />
            {/* Exposed chest/collarbone skin above inner shirt neckline */}
            <path d="M 260 476 L 340 476 L 332 522 Q 300 544 268 522 Z" fill={skinFill} />
            {/* Inner white tee starting cleanly below collarbone */}
            <path d="M 266 516 Q 300 544 334 516 L 346 760 L 254 760 Z" fill="#ffffff" stroke={ink} strokeWidth="1.8" />
            {/* Standing Manga Jacket Collar & Folded Lapels */}
            <path d="M 258 476 L 246 446 L 226 488 L 266 576 L 236 566 L 252 760 L 224 760 L 210 508 Z" fill={outfitFill} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
            <path d="M 342 476 L 354 446 L 374 488 L 334 576 L 364 566 L 348 760 L 376 760 L 390 508 Z" fill={outfitFill} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
            {/* Shirt fold lines */}
            <path d="M 284 584 Q 300 594 316 582" fill="none" stroke={ink} strokeWidth={fineW} opacity="0.45" />
            <path d="M 276 648 Q 298 660 322 646" fill="none" stroke={ink} strokeWidth={fineW} opacity="0.4" />
            {clothFolds}
          </g>
        );
    }
  };

  // Props — Sword naturally slung diagonally across the back (hilt rising behind shoulder!)
  const renderProp = () => {
    switch (traits.propItem) {
      case 'sword':
        return (
          <g transform="translate(362, 410) rotate(34)" strokeLinejoin="round">
            {/* Sheathed blade extending behind torso down-left */}
            <rect x="-12" y="18" width="24" height="390" rx="5" fill={outfitDark} stroke={ink} strokeWidth="2.4" />
            {/* Ornate Handguard (Tsuba) */}
            <rect x="-34" y="8" width="68" height="12" rx="4" fill={outfitAccent} stroke={ink} strokeWidth="2.2" />
            {/* Wrapped Hilt (Tsuka) peeking cleanly over shoulder */}
            <rect x="-9" y="-114" width="18" height="122" rx="4" fill={isManga ? '#ffffff' : outfitDark} stroke={ink} strokeWidth="2.2" />
            {/* Diamond katana/sword hilt wrapping pattern */}
            {[-98, -76, -54, -32, -10].map((wy) => (
              <polygon key={wy} points={`0,${wy - 7} 7,${wy} 0,${wy + 7} -7,${wy}`} fill={isManga ? '#111115' : outfitAccent} />
            ))}
            <rect x="-11" y="-122" width="22" height="10" rx="3" fill={outfitAccent} stroke={ink} strokeWidth="2" />
          </g>
        );
      case 'staff':
        return (
          <g transform="translate(476, 175) rotate(12)">
            <rect x="-6.5" y="60" width="13" height="520" rx="5" fill={isManga ? '#3f3f46' : '#5c3d2e'} stroke={ink} strokeWidth="2" />
            <circle cx="0" cy="36" r="42" fill="none" stroke={outfitAccent} strokeWidth="5" />
            <circle cx="0" cy="36" r="20" fill={isManga ? '#ffffff' : bg.glow} stroke={ink} strokeWidth="1.8" />
          </g>
        );
      case 'fan':
        return (
          <g transform="translate(458, 560) rotate(-18)">
            <path d="M 0 80 L -95 -28 A 125 125 0 0 1 95 -28 Z" fill="#ffffff" stroke={ink} strokeWidth="2.4" />
            <path d="M 0 80 L -60 -18 M 0 80 L -25 -32 M 0 80 L 25 -32 M 0 80 L 60 -18" stroke={ink} strokeWidth="1.2" opacity="0.55" />
          </g>
        );
      case 'lantern':
        return (
          <g transform="translate(108, 430)">
            <line x1="0" y1="-220" x2="0" y2="-45" stroke={ink} strokeWidth="2.2" />
            <ellipse cx="0" cy="0" rx="28" ry="38" fill={isManga ? '#ffffff' : '#fb923c'} stroke={ink} strokeWidth="2.2" />
            <rect x="-16" y="-42" width="32" height="8" rx="3" fill={ink} />
            <rect x="-14" y="34" width="28" height="8" rx="3" fill={ink} />
          </g>
        );
      case 'book':
        return (
          <g transform="translate(445, 590) rotate(-12)">
            <rect x="-52" y="-66" width="104" height="132" rx="6" fill={outfitDark} stroke={ink} strokeWidth="2.6" />
            <rect x="-36" y="-46" width="72" height="92" rx="3" fill="none" stroke={outfitAccentLight} strokeWidth="1.6" />
          </g>
        );
      case 'flower':
        return (
          <g transform="translate(132, 575) rotate(-20)">
            <path d="M 0 0 Q 12 72 28 145" stroke={isManga ? ink : '#15803d'} strokeWidth="4" fill="none" />
            {[0, 60, 120, 180, 240, 300].map((ang) => (
              <ellipse key={ang} cx="0" cy="-20" rx="13" ry="20" transform={`rotate(${ang})`} fill={isManga ? '#ffffff' : '#f43f5e'} stroke={ink} strokeWidth="1.6" />
            ))}
            <circle cx="0" cy="0" r="9" fill={isManga ? '#d4d4d8' : '#fde047'} stroke={ink} strokeWidth="1.5" />
          </g>
        );
      case 'dagger':
        return (
          <g transform="translate(476, 510) rotate(22)">
            <polygon points="0,-115 10,40 0,52 -10,40" fill={isManga ? '#ffffff' : '#cbd5e1'} stroke={ink} strokeWidth="2" />
            <rect x="-26" y="42" width="52" height="10" rx="4" fill={outfitAccent} stroke={ink} strokeWidth="1.8" />
            <rect x="-6" y="52" width="12" height="46" rx="3" fill={ink} />
          </g>
        );
      case 'violin':
        return (
          <g transform="translate(485, 515) rotate(18)">
            <rect x="-5" y="-130" width="10" height="130" fill={ink} />
            <ellipse cx="0" cy="40" rx="34" ry="42" fill={isManga ? '#d4d4d8' : '#9a4a24'} stroke={ink} strokeWidth="2.1" />
            <ellipse cx="0" cy="100" rx="44" ry="50" fill={isManga ? '#a1a1aa' : '#853c1b'} stroke={ink} strokeWidth="2.1" />
          </g>
        );
      case 'gun_scifi':
        return (
          <g transform="translate(465, 560) rotate(-18)">
            <rect x="-48" y="-18" width="104" height="30" rx="6" fill={isManga ? '#27272a' : '#1e293b'} stroke={ink} strokeWidth="2.2" />
            <rect x="-32" y="-7" width="68" height="8" rx="3" fill={isManga ? '#ffffff' : '#38bdf8'} />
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

        <radialGradient id={id('bgHalo')} cx="50%" cy="38%" r="54%">
          <stop offset="0%" stopColor={bg.glow} stopOpacity="0.44" />
          <stop offset="58%" stopColor={bg.accent} stopOpacity="0.14" />
          <stop offset="100%" stopColor={bg.top} stopOpacity="0" />
        </radialGradient>

        <linearGradient id={id('skinGrad')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={shadeHex(skinBase, 0.14)} />
          <stop offset="65%" stopColor={skinBase} />
          <stop offset="100%" stopColor={skinShadow} />
        </linearGradient>

        <linearGradient id={id('hairBackGrad')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={hairDark} />
          <stop offset="60%" stopColor={hairDeep} />
          <stop offset="100%" stopColor={traits.hairHighlightColor || hairDeep} />
        </linearGradient>

        <linearGradient id={id('hairFrontGrad')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={hairLight} />
          <stop offset="32%" stopColor={hairBase} />
          <stop offset="88%" stopColor={hairDark} />
          <stop offset="100%" stopColor={traits.hairHighlightColor || hairDark} />
        </linearGradient>

        <linearGradient id={id('outfitGrad')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={outfitLight} />
          <stop offset="50%" stopColor={outfitPrimary} />
          <stop offset="100%" stopColor={outfitDark} />
        </linearGradient>

        <radialGradient id={id('blushGrad')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f472b6" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#f472b6" stopOpacity="0" />
        </radialGradient>

        <radialGradient id={id('vignette')} cx="50%" cy="48%" r="70%">
          <stop offset="62%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity={isManga ? 0 : is2DAnim ? 0.08 : isInkWash ? 0.14 : isOil ? 0.52 : 0.28} />
        </radialGradient>

        {isManga && (
          <>
            <pattern id={id('mangaBgTone')} width="6" height="6" patternUnits="userSpaceOnUse">
              <circle cx="3" cy="3" r="0.9" fill="#18181b" opacity="0.2" />
            </pattern>
            <pattern id={id('mangaLightHairShadow')} width="6" height="6" patternUnits="userSpaceOnUse">
              <rect width="6" height="6" fill="#f9f9fb" />
              <circle cx="3" cy="3" r="0.95" fill="#18181b" opacity="0.24" />
            </pattern>
            <pattern id={id('mangaHairTone')} width="5" height="5" patternUnits="userSpaceOnUse">
              <rect width="5" height="5" fill="#e4e4e7" />
              <circle cx="2.5" cy="2.5" r="1.25" fill="#18181b" opacity="0.45" />
            </pattern>
            <pattern id={id('mangaHairToneDark')} width="5" height="5" patternUnits="userSpaceOnUse">
              <rect width="5" height="5" fill="#a1a1aa" />
              <circle cx="2.5" cy="2.5" r="1.5" fill="#18181b" opacity="0.58" />
            </pattern>
            <pattern id={id('mangaClothTone')} width="5" height="5" patternUnits="userSpaceOnUse">
              <rect width="5" height="5" fill="#f4f4f5" />
              <circle cx="2.5" cy="2.5" r="1.1" fill="#18181b" opacity="0.38" />
            </pattern>
            <linearGradient id={id('mangaFadeMaskGrad')} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
              <stop offset="46%" stopColor="#ffffff" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            <mask id={id('mangaTopToneMask')}>
              <rect width="600" height="760" fill={`url(#${id('mangaFadeMaskGrad')})`} />
            </mask>
          </>
        )}
      </defs>

      {/* LAYER 1: BACKGROUND */}
      <rect width="600" height="760" fill={isManga ? '#ffffff' : `url(#${id('bgGrad')})`} />

      {isManga && (
        <g>
          <rect width="600" height="760" fill={`url(#${id('mangaBgTone')})`} mask={`url(#${id('mangaTopToneMask')})`} />
          {particles.slice(0, 7).map((p, idx) => (
            <g key={idx} transform={`translate(${p.x}, ${p.y})`} opacity="0.55">
              {traits.atmosphere === 'sakura' ? (
                <path d="M 0 -7 Q 6 -2 0 7 Q -6 -2 0 -7 Z" fill="#ffffff" stroke={ink} strokeWidth="1.2" transform={`rotate(${p.rot})`} />
              ) : (
                <path d="M 0 -7 L 1.6 -1.6 L 7 0 L 1.6 1.6 L 0 7 L -1.6 1.6 L -7 0 L -1.6 -1.6 Z" fill="#ffffff" stroke={ink} strokeWidth="1" />
              )}
            </g>
          ))}
        </g>
      )}

      {is2DAnim && (
        <g>
          <circle cx="300" cy="315" r="245" fill="#ffffff" opacity="0.22" />
          <path d="M 0 610 L 600 520 L 600 760 L 0 760 Z" fill="#000000" opacity="0.1" />
        </g>
      )}

      {!isManga && (
        <g>
          {!is2DAnim && <rect width="600" height="760" fill={`url(#${id('bgHalo')})`} />}
          {traits.atmosphere === 'moonlight' && (
            <g>
              <circle cx="455" cy="155" r="74" fill="#fefce8" opacity="0.92" />
              <circle cx="455" cy="155" r="106" fill="#dbeafe" opacity="0.16" />
            </g>
          )}
          {(traits.atmosphere === 'ink_clouds' || isInkWash) && (
            <g opacity="0.32">
              <circle cx="450" cy="150" r="66" fill="#b91c1c" opacity="0.22" />
              <path d="M -20 540 Q 120 440 260 518 T 620 475 L 620 760 L -20 760 Z" fill="#57534e" />
            </g>
          )}
          {traits.atmosphere === 'mystic_aura' && (
            <g opacity="0.42" stroke={bg.glow} fill="none">
              <circle cx="300" cy="310" r="212" strokeWidth="1.8" strokeDasharray="8 6" />
              <circle cx="300" cy="310" r="188" strokeWidth="1.1" />
            </g>
          )}
          {traits.atmosphere === 'cyber_neon' && (
            <g opacity="0.35">
              <line x1="0" y1="540" x2="600" y2="540" stroke="#22d3ee" strokeWidth="1.5" />
              <line x1="0" y1="620" x2="600" y2="620" stroke="#f43f5e" strokeWidth="1.2" />
            </g>
          )}
          {traits.atmosphere === 'lightning' && (
            <g stroke="#93c5fd" fill="none" strokeLinecap="round" opacity="0.72">
              <polyline points="110,0 142,120 105,155 152,290" strokeWidth="3.5" />
              <polyline points="495,0 462,140 502,175 450,310" strokeWidth="3" />
            </g>
          )}
          {particles.slice(0, 10).map((p, idx) =>
            traits.atmosphere === 'sakura' ? (
              <ellipse key={idx} cx={p.x} cy={p.y} rx={p.r * 2.1} ry={p.r * 1.1} transform={`rotate(${p.rot} ${p.x} ${p.y})`} fill="#fbcfe8" opacity={p.op} />
            ) : (
              <circle key={idx} cx={p.x} cy={p.y} r={p.r} fill={bg.glow} opacity={p.op} />
            )
          )}
        </g>
      )}

      {/* LAYER 2: WINGS, HALO & SHOULDER-SLUNG SWORD */}
      {traits.fantasyFeatures.includes('halo') && (
        <ellipse cx="300" cy="96" rx="88" ry="20" fill="none" stroke={isManga ? ink : '#fde047'} strokeWidth={isManga ? 4 : 6.5} />
      )}
      {(traits.fantasyFeatures.includes('wings_dark') ||
        traits.fantasyFeatures.includes('wings_light')) && (
        <g
          fill={traits.fantasyFeatures.includes('wings_dark') ? '#18181d' : '#ffffff'}
          stroke={ink}
          strokeWidth={outerW}
          strokeLinejoin="round"
        >
          <path d="M 240 520 C 130 430, 50 320, 14 240 C 34 335, 68 405, 114 458 C 60 430, 32 392, 18 346 C 44 440, 84 496, 140 532 C 90 525, 60 505, 38 474 C 68 545, 130 595, 224 610 Z" />
          <path d="M 360 520 C 470 430, 550 320, 586 240 C 566 335, 532 405, 486 458 C 540 430, 568 392, 582 346 C 556 440, 516 496, 460 532 C 510 525, 540 505, 562 474 C 532 545, 470 595, 376 610 Z" />
        </g>
      )}

      {traits.accessories.includes('hat_bamboo') && (
        <ellipse cx="300" cy="176" rx="224" ry="42" fill={isManga ? '#e4e4e7' : '#c79e59'} stroke={ink} strokeWidth={outerW} />
      )}
      {traits.accessories.includes('hat_witch') && (
        <ellipse cx="300" cy="172" rx="184" ry="34" fill={outfitDark} stroke={ink} strokeWidth={outerW} />
      )}

      {/* Prop behind shoulder & back hair */}
      {renderProp()}

      {/* LAYER 3: BACK HAIR */}
      {renderBackHair()}

      {/* LAYER 4: NECK, COLLARBONES & OUTFIT */}
      <g>
        <path
          d={`M ${300 - neckW} 400 C ${300 - neckW + 2} 446, ${300 - neckW - 6} 474, ${300 - trapW + 18} ${shoulderTopY - 8} L ${300 + trapW - 18} ${shoulderTopY - 8} C ${300 + neckW + 6} 474, ${300 + neckW - 2} 446, ${300 + neckW} 400 Z`}
          fill={skinFill}
          stroke={ink}
          strokeWidth={outerW}
          strokeLinejoin="round"
        />
        <path
          d={`M ${300 - neckW} 406 Q 300 444 ${300 + neckW} 406 L ${300 + neckW - 2} 430 L 300 448 L ${300 - neckW + 2} 430 Z`}
          fill={isManga ? `url(#${id('mangaClothTone')})` : skinDeepShadow}
          opacity={isManga ? 0.95 : 0.4}
        />
        <g stroke={ink} strokeWidth={fineW} fill="none" strokeLinecap="round" opacity="0.56">
          <path d={`M ${300 - neckW + 7} 438 Q 288 470 296 490`} />
          <path d={`M ${300 + neckW - 7} 438 Q 312 470 304 490`} />
          <path d="M 246 496 Q 272 505 292 500" />
          <path d="M 354 496 Q 328 505 308 500" />
        </g>

        {renderOutfit()}
      </g>

      {traits.accessories.includes('scarf') && (
        <g>
          <path d="M 232 472 Q 300 508 368 472 Q 380 518 358 534 Q 300 562 242 534 Q 220 518 232 472 Z" fill={outfitAccent} stroke={ink} strokeWidth={outerW} />
          <path d="M 326 520 L 350 676 L 310 664 L 298 526 Z" fill={outfitAccentDark} stroke={ink} strokeWidth="2" />
        </g>
      )}
      {traits.accessories.includes('necklace') && (
        <g>
          <path d="M 266 474 Q 300 516 334 474" fill="none" stroke={isManga ? ink : outfitAccent} strokeWidth="2.4" />
          <polygon points="300,502 309,518 300,534 291,518" fill={outfitAccentLight} stroke={ink} strokeWidth="1.5" />
        </g>
      )}

      {/* LAYER 5: EARS & EARRINGS */}
      <g>
        {traits.fantasyFeatures.includes('elf_ears') ? (
          <g fill={skinFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round">
            <path d={`M ${300 - cheekW + 4} 318 L ${300 - cheekW - 50} 292 Q ${300 - cheekW - 18} 340 ${300 - cheekW + 6} 350 Z`} />
            <path d={`M ${300 + cheekW - 4} 318 L ${300 + cheekW + 50} 292 Q ${300 + cheekW + 18} 340 ${300 + cheekW - 6} 350 Z`} />
          </g>
        ) : (
          <g fill={skinFill} stroke={ink} strokeWidth={outerW}>
            <path d={`M ${300 - cheekW + 3} 316 C ${300 - cheekW - 11} 314, ${300 - cheekW - 11} 348, ${300 - cheekW + 4} 354`} />
            <path d={`M ${300 + cheekW - 3} 316 C ${300 + cheekW + 11} 314, ${300 + cheekW + 11} 348, ${300 + cheekW - 4} 354`} />
          </g>
        )}

        {traits.accessories.includes('earrings_drop') && (
          <g stroke={ink} strokeWidth="1.3">
            <line x1={300 - cheekW - 3} y1="352" x2={300 - cheekW - 3} y2="374" stroke={ink} strokeWidth="1.8" />
            <polygon points={`${300 - cheekW - 3},370 ${300 - cheekW + 4},384 ${300 - cheekW - 3},396 ${300 - cheekW - 10},384`} fill={outfitAccentLight} />
            <line x1={300 + cheekW + 3} y1="352" x2={300 + cheekW + 3} y2="374" stroke={ink} strokeWidth="1.8" />
            <polygon points={`${300 + cheekW + 3},370 ${300 + cheekW + 10},384 ${300 + cheekW + 3},396 ${300 + cheekW - 4},384`} fill={outfitAccentLight} />
          </g>
        )}
        {traits.accessories.includes('earrings_stud') && (
          <g fill={outfitAccentLight} stroke={ink} strokeWidth="1.3">
            <circle cx={300 - cheekW - 3} cy="351" r="4" />
            <circle cx={300 + cheekW + 3} cy="351" r="4" />
          </g>
        )}
      </g>

      {/* LAYER 6: MANGA FACE */}
      <g>
        <path d={facePath} fill={skinFill} stroke={ink} strokeWidth={outerW} strokeLinejoin="round" />

        {(traits.facialMarks.includes('blush') || isFemale || isChild) &&
          (isManga ? (
            <g stroke={ink} strokeWidth="1.2" opacity={traits.facialMarks.includes('blush') ? 0.65 : 0.35} strokeLinecap="round">
              <line x1="234" y1="356" x2="240" y2="347" />
              <line x1="242" y1="356" x2="248" y2="347" />
              <line x1="250" y1="356" x2="256" y2="347" />
              <line x1="344" y1="356" x2="350" y2="347" />
              <line x1="352" y1="356" x2="358" y2="347" />
              <line x1="360" y1="356" x2="366" y2="347" />
            </g>
          ) : (
            <g opacity={traits.facialMarks.includes('blush') ? 0.92 : 0.42}>
              <ellipse cx="244" cy="354" rx="24" ry="12" fill={`url(#${id('blushGrad')})`} />
              <ellipse cx="356" cy="354" rx="24" ry="12" fill={`url(#${id('blushGrad')})`} />
            </g>
          ))}

        {isElder && (
          <g stroke={ink} strokeWidth="1.15" fill="none" opacity="0.42">
            <path d="M 244 350 Q 252 370 266 384" />
            <path d="M 356 350 Q 348 370 334 384" />
          </g>
        )}

        {/* Crisp minimalist manga nose */}
        <g>
          <path d="M 300 349 L 297 359 L 301.5 360.5" fill="none" stroke={ink} strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" />
          <polygon points="300,350 297,359 302,358" fill={isManga ? '#d4d4d8' : skinShadow} opacity="0.68" />
        </g>

        {traits.facialMarks.includes('freckles') && (
          <g fill={isManga ? ink : skinDeepShadow} opacity="0.58">
            {[
              [238, 348], [247, 352], [255, 347], [243, 358],
              [345, 347], [353, 352], [362, 348], [357, 358],
            ].map(([fx, fy], i) => (
              <circle key={i} cx={fx} cy={fy} r="1.5" />
            ))}
          </g>
        )}
        {traits.facialMarks.includes('beauty_mark') && <circle cx="348" cy="344" r="2.2" fill={ink} />}
        {traits.facialMarks.includes('scar_eye') && (
          <g stroke={isManga ? ink : '#9f2b38'} strokeLinecap="round">
            <path d="M 246 288 L 262 352" strokeWidth="2.8" opacity="0.88" />
            <path d="M 244 302 L 254 300 M 248 320 L 258 318 M 252 338 L 262 336" strokeWidth="1.2" opacity="0.7" />
          </g>
        )}
        {traits.facialMarks.includes('scar_cheek') && (
          <path d="M 334 354 L 366 372" stroke={isManga ? ink : '#9f2b38'} strokeWidth="2.6" strokeLinecap="round" opacity="0.85" />
        )}
        {traits.facialMarks.includes('face_tattoo') && (
          <g stroke={isManga ? ink : outfitAccent} fill="none" strokeWidth="2">
            <polygon points="300,250 307,262 300,274 293,262" />
            <path d="M 232 350 L 245 360 L 236 370" />
            <path d="M 368 350 L 355 360 L 364 370" />
          </g>
        )}
        {traits.facialMarks.includes('beard_stubble') && (
          <path d={`M ${300 - jawCornerW + 10} 376 Q 300 ${chinY + 8} ${300 + jawCornerW - 10} 376 Q 300 408 ${300 - jawCornerW + 10} 376 Z`} fill={hairDark} opacity="0.22" />
        )}
        {traits.facialMarks.includes('beard_full') && (
          <path d={`M ${300 - jawCornerW + 4} 362 Q 300 400 ${300 + jawCornerW - 4} 362 C ${300 + jawCornerW} 420, 342 450, 300 456 C 258 450, ${300 - jawCornerW} 420, ${300 - jawCornerW + 4} 362 Z`} fill={hairFrontFill} stroke={ink} strokeWidth="1.9" />
        )}
        {traits.facialMarks.includes('beard_long') && (
          <path d={`M ${300 - jawCornerW + 6} 366 Q 300 398 ${300 + jawCornerW - 6} 366 C ${300 + jawCornerW - 4} 438, 338 516, 300 550 C 262 516, ${300 - jawCornerW + 4} 438, ${300 - jawCornerW + 6} 366 Z`} fill={hairFrontFill} stroke={ink} strokeWidth="1.9" />
        )}
      </g>

      {/* LAYER 7: EYES, BROWS, MOUTH */}
      <g>
        {renderMangaEye('left', eyeLeft)}
        {renderMangaEye('right', eyeRight)}
        {renderEyebrows()}
        {renderMouth()}

        {traits.facialMarks.includes('eyepatch') && (
          <g>
            <line x1="204" y1="284" x2="310" y2="334" stroke="#141418" strokeWidth="4.8" />
            <line x1="208" y1="324" x2="254" y2="322" stroke="#141418" strokeWidth="3.8" />
            <path d="M 230 304 Q 254 296 278 306 Q 276 344 254 344 Q 230 342 230 304 Z" fill="#141418" stroke={ink} strokeWidth="2" />
          </g>
        )}
        {traits.facialMarks.includes('half_mask') && (
          <path
            d={`M ${300 - cheekW + 4} 354 Q 300 338 ${300 + cheekW - 4} 354 L ${300 + jawCornerW - 2} ${jawCornerY + 8} Q 300 ${chinY + 8} ${300 - jawCornerW + 2} ${jawCornerY + 8} Z`}
            fill={outfitDark}
            stroke={ink}
            strokeWidth="2.2"
          />
        )}
      </g>

      {/* LAYER 8: FRONT HAIR */}
      {renderFrontHair()}

      {/* LAYER 9: HEAD FEATURES & ACCESSORIES */}
      <g>
        {traits.fantasyFeatures.includes('demon_horns') && (
          <g fill={isManga ? '#18181d' : '#2d1924'} stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
            <path d="M 228 186 C 190 160, 178 108, 206 74 C 204 116, 224 146, 254 166 Z" />
            <path d="M 372 186 C 410 160, 422 108, 394 74 C 396 116, 376 146, 346 166 Z" />
          </g>
        )}
        {traits.fantasyFeatures.includes('dragon_horns') && (
          <g fill={outfitAccent} stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
            <path d="M 236 176 C 196 144, 172 90, 160 50 C 182 86, 200 96, 212 72 C 214 108, 230 136, 258 160 Z" />
            <path d="M 364 176 C 404 144, 428 90, 440 50 C 418 86, 400 96, 388 72 C 386 108, 370 136, 342 160 Z" />
          </g>
        )}
        {(traits.fantasyFeatures.includes('fox_ears') ||
          traits.fantasyFeatures.includes('cat_ears')) && (
          <g strokeLinejoin="round">
            <polygon points={traits.fantasyFeatures.includes('fox_ears') ? '208,182 176,84 266,148' : '210,182 194,110 262,152'} fill={hairFrontFill} stroke={ink} strokeWidth="2.2" />
            <polygon points={traits.fantasyFeatures.includes('fox_ears') ? '216,170 196,108 250,150' : '218,170 206,124 248,152'} fill={isManga ? '#e4e4e7' : '#f9c6cf'} />
            <polygon points={traits.fantasyFeatures.includes('fox_ears') ? '392,182 424,84 334,148' : '390,182 406,110 338,152'} fill={hairFrontFill} stroke={ink} strokeWidth="2.2" />
            <polygon points={traits.fantasyFeatures.includes('fox_ears') ? '384,170 404,108 350,150' : '382,170 394,124 352,152'} fill={isManga ? '#e4e4e7' : '#f9c6cf'} />
          </g>
        )}
        {traits.accessories.includes('headband') && (
          <path d="M 200 228 Q 300 210 400 228 L 398 244 Q 300 226 202 244 Z" fill={outfitAccent} stroke={ink} strokeWidth="1.8" />
        )}
        {traits.accessories.includes('hairpin') && (
          <g transform="translate(366, 162) rotate(-26)">
            <line x1="-24" y1="0" x2="72" y2="0" stroke={isManga ? ink : outfitAccent} strokeWidth="3.6" strokeLinecap="round" />
            <circle cx="52" cy="0" r="10" fill={outfitAccentLight} stroke={ink} strokeWidth="1.6" />
            <line x1="52" y1="10" x2="52" y2="42" stroke={ink} strokeWidth="1.6" />
            <circle cx="52" cy="44" r="4" fill={outfitAccentLight} stroke={ink} strokeWidth="1.3" />
          </g>
        )}
        {traits.accessories.includes('crown') && (
          <g transform="translate(300, 138)">
            <polygon points="-62,12 -72,-32 -32,-6 0,-44 32,-6 72,-32 62,12" fill={isManga ? '#ffffff' : '#f5c542'} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
            <circle cx="0" cy="-14" r="6" fill={isManga ? ink : '#e11d48'} />
          </g>
        )}
        {traits.accessories.includes('hat_witch') && (
          <g>
            <path d="M 192 170 Q 285 54 365 22 Q 350 90 408 170 Z" fill={outfitDark} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M 202 164 Q 300 184 398 164 L 392 146 Q 300 164 208 146 Z" fill={outfitAccent} stroke={ink} strokeWidth="1.8" />
          </g>
        )}
        {traits.accessories.includes('hat_bamboo') && (
          <path d="M 78 178 L 300 64 L 522 178 Q 300 214 78 178 Z" fill={isManga ? '#f4f4f5' : '#d9b26f'} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
        )}
        {traits.accessories.includes('glasses_round') && (
          <g fill="rgba(255,255,255,0.12)" stroke={ink} strokeWidth="2.2">
            <circle cx="254" cy="323" r="27" />
            <circle cx="346" cy="323" r="27" />
            <path d="M 281 323 Q 300 317 319 323" fill="none" />
          </g>
        )}
        {traits.accessories.includes('glasses_rect') && (
          <g fill="rgba(255,255,255,0.12)" stroke={ink} strokeWidth="2.4">
            <rect x="223" y="306" width="60" height="32" rx="6" />
            <rect x="317" y="306" width="60" height="32" rx="6" />
            <line x1="283" y1="320" x2="317" y2="320" />
          </g>
        )}
        {traits.accessories.includes('monocle') && (
          <g>
            <circle cx="346" cy="323" r="26" fill="rgba(255,255,255,0.14)" stroke={isManga ? ink : '#eab308'} strokeWidth="2.6" />
            <path d="M 372 331 Q 386 390 374 472" fill="none" stroke={isManga ? ink : '#eab308'} strokeWidth="1.6" strokeDasharray="3 2" />
          </g>
        )}
      </g>

      {/* LAYER 10: CLEAN FINISH */}
      <g pointerEvents="none">
        {!isManga && (
          <>
            {particles.slice(10).map((p, idx) =>
              traits.atmosphere === 'sakura' ? (
                <ellipse key={idx} cx={p.x} cy={p.y} rx={p.r * 2.2} ry={p.r * 1.1} transform={`rotate(${p.rot} ${p.x} ${p.y})`} fill="#fce7f3" opacity={p.op} />
              ) : (
                <circle key={idx} cx={p.x} cy={p.y} r={p.r * 0.9} fill={bg.glow} opacity={p.op * 0.8} />
              )
            )}
            <rect width="600" height="760" fill={`url(#${id('vignette')})`} />
          </>
        )}

        {isManga && (
          <rect x="16" y="16" width="568" height="728" fill="none" stroke="#111115" strokeWidth="3.5" />
        )}

        {is2DAnim && (
          <rect x="12" y="12" width="576" height="736" rx="12" fill="none" stroke="#14111a" strokeWidth="4" />
        )}

        {isInkWash && (
          <g>
            <rect x="14" y="14" width="572" height="732" rx="6" fill="none" stroke="#57534e" strokeWidth="1.8" opacity="0.45" />
            <rect x="526" y="678" width="40" height="40" rx="4" fill="#b91c1c" opacity="0.88" />
            <rect x="530" y="682" width="32" height="32" rx="2" fill="none" stroke="#fef2f2" strokeWidth="1.4" />
            <text x="546" y="706" textAnchor="middle" fontSize="21" fontFamily="serif" fill="#fef2f2">
              印
            </text>
          </g>
        )}

        {isOil && (
          <g>
            <rect x="14" y="14" width="572" height="732" rx="8" fill="none" stroke="#f59e0b" strokeWidth="2.2" opacity="0.52" />
            <rect x="22" y="22" width="556" height="716" rx="4" fill="none" stroke="#fbbf24" strokeWidth="1" opacity="0.32" />
          </g>
        )}
      </g>
    </svg>
  );
};
