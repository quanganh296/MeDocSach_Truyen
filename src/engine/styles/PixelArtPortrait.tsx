import React from 'react';
import type { CharacterVisualTraits } from '../../../shared/types';
import { ATMOSPHERE_PALETTES, mixHex, seededRand, shadeHex } from './colorUtils';

interface Props {
  traits: CharacterVisualTraits;
  className?: string;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

const P = 20; // 30x38 pixel grid inside 600x760

export const PixelArtPortrait: React.FC<Props> = ({ traits, className = '', svgRef }) => {
  const bg = ATMOSPHERE_PALETTES[traits.atmosphere];
  const skin = traits.skinTone;
  const skinSh = mixHex(skin, '#8d4d42', 0.3);
  const hair = traits.hairColor;
  const hairDk = shadeHex(hair, -0.4);
  const hairLt = shadeHex(hair, 0.28);
  const outfit = traits.outfitPrimaryColor;
  const outfitDk = shadeHex(outfit, -0.38);
  const accent = traits.outfitAccentColor;
  const eyeL = traits.eyeColor;
  const eyeR = traits.eyeColorSecondary || traits.eyeColor;
  const ink = '#14111a';

  const rects: Array<{ x: number; y: number; w: number; h: number; fill: string }> = [];
  const px = (x: number, y: number, fill: string, w = 1, h = 1) => {
    rects.push({ x, y, w, h, fill });
  };

  // Dithered Sky Background (30 x 38)
  for (let y = 0; y < 38; y++) {
    const band = y < 12 ? bg.top : y < 24 ? bg.mid : bg.bot;
    px(0, y, band, 30, 1);
    if (y === 12 || y === 24) {
      for (let x = 0; x < 30; x += 2) {
        px(x, y, y === 12 ? bg.top : bg.mid);
      }
    }
  }

  // Pixel Ambient Stars / Embers / Petals
  for (let i = 0; i < 16; i++) {
    const sx = Math.floor(seededRand(traits.seed, i * 2 + 1) * 26) + 2;
    const sy = Math.floor(seededRand(traits.seed, i * 2 + 2) * 20) + 2;
    px(sx, sy, traits.atmosphere === 'sakura' ? '#fbcfe8' : bg.glow);
  }
  if (traits.atmosphere === 'moonlight') {
    px(22, 4, '#fef9c3', 4, 4);
    px(21, 5, '#fef9c3', 6, 2);
  }

  // Wings & Halo
  if (traits.fantasyFeatures.includes('halo')) {
    px(11, 3, '#fde047', 8, 1);
    px(10, 4, '#facc15', 10, 1);
  }
  if (
    traits.fantasyFeatures.includes('wings_dark') ||
    traits.fantasyFeatures.includes('wings_light')
  ) {
    const wc = traits.fantasyFeatures.includes('wings_dark') ? '#27272a' : '#f8fafc';
    const wsh = traits.fantasyFeatures.includes('wings_dark') ? '#09090b' : '#cbd5e1';
    px(3, 18, wc, 5, 8);
    px(2, 20, wsh, 4, 6);
    px(22, 18, wc, 5, 8);
    px(24, 20, wsh, 4, 6);
  }

  // Back Hair
  if (traits.hairStyle !== 'bald') {
    const isLong =
      traits.hairStyle === 'long_straight' ||
      traits.hairStyle === 'long_wavy' ||
      traits.hairStyle === 'ancient_bun' ||
      traits.hairStyle === 'braid';
    px(9, 7, hairDk, 12, 14);
    px(8, 9, hairDk, 14, 12);
    if (isLong) {
      px(7, 15, hairDk, 4, 20);
      px(19, 15, hairDk, 4, 20);
      px(8, 16, hair, 2, 18);
      px(20, 16, hair, 2, 18);
    }
    if (traits.hairStyle === 'twin_tails') {
      px(5, 11, hair, 3, 16);
      px(22, 11, hair, 3, 16);
      px(8, 11, accent, 1, 2);
      px(21, 11, accent, 1, 2);
    }
    if (traits.hairStyle === 'high_ponytail') {
      px(18, 6, hair, 5, 12);
      px(20, 14, hairDk, 4, 10);
      px(17, 6, accent, 2, 2);
    }
    if (traits.hairStyle === 'ancient_bun') {
      px(12, 4, hair, 6, 3);
      px(11, 6, accent, 8, 1);
    }
    if (traits.hairStyle === 'spiky') {
      px(10, 5, hair, 2, 3);
      px(14, 4, hair, 3, 3);
      px(18, 5, hair, 2, 3);
      px(7, 9, hair, 2, 2);
      px(21, 9, hair, 2, 2);
    }
  }

  // Shoulders & Outfit (y: 24..37)
  const shoulderW = traits.gender === 'male' ? 18 : 14;
  const shoulderX = Math.floor((30 - shoulderW) / 2);
  px(shoulderX - 1, 25, ink, shoulderW + 2, 13);
  px(shoulderX, 26, outfit, shoulderW, 12);
  px(shoulderX, 26, outfitDk, 2, 12);
  px(shoulderX + shoulderW - 2, 26, outfitDk, 2, 12);

  // Outfit collar & trim accents
  if (traits.outfitStyle === 'ancient_robe' || traits.outfitStyle === 'ao_dai') {
    px(12, 26, '#f8fafc', 6, 4);
    px(11, 26, accent, 2, 9);
    px(13, 30, accent, 4, 2);
    px(17, 26, accent, 2, 7);
  } else if (traits.outfitStyle === 'modern_suit' || traits.outfitStyle === 'school_uniform') {
    px(13, 26, '#ffffff', 4, 7);
    px(14, 27, accent, 2, 6);
  } else if (traits.outfitStyle === 'fantasy_armor') {
    px(shoulderX - 1, 25, accent, 4, 4);
    px(shoulderX + shoulderW - 3, 25, accent, 4, 4);
    px(14, 29, accent, 2, 3);
  } else {
    px(12, 26, accent, 6, 2);
    px(14, 28, accent, 2, 8);
  }

  // Neck
  px(13, 22, skinSh, 4, 4);
  px(14, 23, skin, 2, 3);

  // Elf Ears or Normal Ears
  if (traits.fantasyFeatures.includes('elf_ears')) {
    px(7, 15, skin, 3, 2);
    px(6, 14, skin, 2, 1);
    px(20, 15, skin, 3, 2);
    px(22, 14, skin, 2, 1);
  } else {
    px(9, 16, skinSh, 1, 3);
    px(20, 16, skinSh, 1, 3);
  }

  // Head Silhouette
  px(10, 10, ink, 10, 13);
  px(9, 11, ink, 12, 10);
  px(10, 11, skin, 10, 10);
  px(11, 21, skin, 8, 2);
  px(10, 11, skinSh, 10, 2); // forehead hair shadow
  px(11, 21, skinSh, 8, 1); // chin shading

  // Blush
  if (traits.facialMarks.includes('blush') || traits.gender === 'female') {
    px(11, 18, '#f472b6', 2, 1);
    px(17, 18, '#f472b6', 2, 1);
  }

  // Pixel Eyes (3x3 expressive clusters)
  // Left Eye
  px(11, 15, '#ffffff', 3, 3);
  px(12, 15, eyeL, 2, 3);
  px(12, 16, ink, 1, 1);
  px(11, 15, ink, 3, 1);
  px(13, 15, '#ffffff', 1, 1);
  // Right Eye
  px(16, 15, '#ffffff', 3, 3);
  px(16, 15, eyeR, 2, 3);
  px(17, 16, ink, 1, 1);
  px(16, 15, ink, 3, 1);
  px(16, 15, '#ffffff', 1, 1);

  // Expression Mouth
  if (traits.expression === 'cheerful' || traits.expression === 'gentle_smile') {
    px(13, 20, '#b84a56', 4, 1);
    px(12, 19, skinSh, 1, 1);
    px(17, 19, skinSh, 1, 1);
  } else if (traits.expression === 'smirk') {
    px(14, 20, ink, 3, 1);
    px(17, 19, ink, 1, 1);
  } else {
    px(14, 20, ink, 2, 1);
  }

  // Facial Marks
  if (traits.facialMarks.includes('scar_eye') || traits.facialMarks.includes('scar_cheek')) {
    px(12, 14, '#dc2626', 1, 5);
  }
  if (traits.facialMarks.includes('eyepatch')) {
    px(11, 15, '#18181b', 3, 3);
    px(10, 14, '#18181b', 2, 1);
  }
  if (traits.facialMarks.includes('beard_full') || traits.facialMarks.includes('beard_long')) {
    px(11, 20, hair, 8, traits.facialMarks.includes('beard_long') ? 6 : 3);
    px(13, 20, skin, 4, 1);
  }
  if (traits.facialMarks.includes('half_mask')) {
    px(10, 18, outfitDk, 10, 4);
    px(11, 18, accent, 8, 1);
  }

  // Front Hair & Specular Highlights
  if (traits.hairStyle !== 'bald') {
    px(10, 8, hair, 10, 4);
    px(9, 9, hair, 12, 3);
    px(10, 11, hair, 3, 3);
    px(14, 11, hair, 2, 2);
    px(17, 11, hair, 3, 3);
    px(11, 9, hairLt, 3, 1);
    px(16, 9, hairLt, 3, 1);
  }

  // Horns / Animal Ears / Crown / Glasses
  if (
    traits.fantasyFeatures.includes('demon_horns') ||
    traits.fantasyFeatures.includes('dragon_horns')
  ) {
    const hc = traits.fantasyFeatures.includes('dragon_horns') ? accent : '#3f1d2b';
    px(9, 6, hc, 2, 3);
    px(8, 5, hc, 2, 2);
    px(19, 6, hc, 2, 3);
    px(20, 5, hc, 2, 2);
  }
  if (
    traits.fantasyFeatures.includes('cat_ears') ||
    traits.fantasyFeatures.includes('fox_ears')
  ) {
    px(9, 6, hair, 3, 3);
    px(10, 7, '#f9a8d4', 1, 2);
    px(18, 6, hair, 3, 3);
    px(19, 7, '#f9a8d4', 1, 2);
  }
  if (traits.accessories.includes('crown')) {
    px(11, 6, '#facc15', 8, 2);
    px(11, 5, '#facc15', 2, 1);
    px(14, 4, '#facc15', 2, 2);
    px(17, 5, '#facc15', 2, 1);
    px(14, 6, '#e11d48', 2, 1);
  }
  if (
    traits.accessories.includes('glasses_round') ||
    traits.accessories.includes('glasses_rect')
  ) {
    px(10, 14, '#27272a', 5, 1);
    px(10, 18, '#27272a', 5, 1);
    px(15, 14, '#27272a', 5, 1);
    px(15, 18, '#27272a', 5, 1);
    px(14, 16, '#27272a', 2, 1);
  }

  // Pixel Props (right side)
  if (traits.propItem === 'sword') {
    px(24, 10, '#e2e8f0', 2, 16);
    px(24, 9, '#ffffff', 1, 16);
    px(22, 25, accent, 6, 2);
    px(24, 27, '#57534e', 2, 4);
  } else if (traits.propItem === 'staff') {
    px(24, 12, '#78350f', 2, 22);
    px(23, 8, accent, 4, 4);
    px(24, 9, bg.glow, 2, 2);
  } else if (traits.propItem === 'flower') {
    px(5, 25, '#16a34a', 1, 8);
    px(4, 22, '#f43f5e', 3, 3);
    px(5, 23, '#fde047', 1, 1);
  } else if (traits.propItem === 'lantern') {
    px(5, 16, '#292524', 2, 1);
    px(4, 17, '#fb923c', 4, 5);
    px(5, 18, '#fef3c7', 2, 3);
    px(5, 22, '#292524', 2, 1);
  } else if (traits.propItem === 'book') {
    px(22, 24, accent, 5, 7);
    px(23, 25, '#fef3c7', 3, 5);
  }

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 600 760"
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="crispEdges"
      className={`select-none ${className}`}
      role="img"
      aria-label="Chân dung nhân vật phong cách Pixel Art 16-bit"
    >
      {rects.map((r, i) => (
        <rect key={i} x={r.x * P} y={r.y * P} width={r.w * P} height={r.h * P} fill={r.fill} />
      ))}

      {/* Classic 16-bit RPG Portrait Frame */}
      <rect x="8" y="8" width="584" height="744" fill="none" stroke="#18181b" strokeWidth="16" />
      <rect x="18" y="18" width="564" height="724" fill="none" stroke="#fbbf24" strokeWidth="4" />
      <rect x="26" y="26" width="548" height="708" fill="none" stroke="#18181b" strokeWidth="4" />
      <rect x="430" y="704" width="136" height="28" fill="#18181b" />
      <text x="498" y="723" textAnchor="middle" fontFamily="monospace" fontSize="14" fontWeight="bold" fill="#fbbf24">
        16-BIT PIXEL
      </text>
    </svg>
  );
};

