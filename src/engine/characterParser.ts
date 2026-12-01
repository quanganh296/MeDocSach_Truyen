import type {
  Accessory,
  AgeGroup,
  ArtStyle,
  Atmosphere,
  BangsStyle,
  CharacterVisualTraits,
  Expression,
  EyeShape,
  FaceShape,
  FacialMark,
  FantasyFeature,
  Gender,
  HairStyle,
  OutfitStyle,
  PropItem,
} from '../../shared/types';

export interface ParsedCharacterResult {
  suggestedName: string;
  suggestedRole: string;
  suggestedAgeText: string;
  personality: string[];
  traits: CharacterVisualTraits;
  aiPrompt: string;
}

interface ColorEntry {
  hex: string;
  name: string;
  en: string;
  patterns: string[];
}

export const COLOR_PALETTE: ColorEntry[] = [
  {
    hex: '#1c1b22',
    name: 'Đen tuyền',
    en: 'jet black',
    patterns: ['đen tuyền', 'đen nhánh', 'đen láy', 'đen mun', 'màu đen', 'đen', 'black', 'ebony', 'obsidian'],
  },
  {
    hex: '#e8edf5',
    name: 'Bạch kim / Trắng bạc',
    en: 'platinum silver-white',
    patterns: ['bạch kim', 'trắng bạc', 'màu bạc', 'tóc bạc', 'màu trắng', 'trắng muốt', 'trắng tinh', 'trắng', 'bạc', 'silver', 'white', 'platinum', 'snowy'],
  },
  {
    hex: '#8a94a6',
    name: 'Xám khói',
    en: 'smoky ash gray',
    patterns: ['xám khói', 'xám tro', 'màu xám', 'xám bạc', 'xám', 'gray', 'grey', 'ash'],
  },
  {
    hex: '#e6b84c',
    name: 'Vàng kim',
    en: 'radiant golden blonde',
    patterns: ['vàng kim', 'vàng óng', 'vàng rực', 'vàng ánh kim', 'vàng nắng', 'màu vàng', 'vàng', 'hổ phách', 'gold', 'golden', 'blonde', 'amber', 'yellow'],
  },
  {
    hex: '#6b4226',
    name: 'Nâu hạt dẻ',
    en: 'warm chestnut brown',
    patterns: ['nâu hạt dẻ', 'nâu sẫm', 'nâu trầm', 'nâu trà', 'nâu đất', 'màu nâu', 'nâu', 'brown', 'chestnut', 'brunette', 'coffee'],
  },
  {
    hex: '#b86f42',
    name: 'Nâu đồng / Hung đỏ',
    en: 'auburn copper',
    patterns: ['nâu đỏ', 'nâu đồng', 'tóc hung', 'đỏ đồng', 'cam đất', 'auburn', 'copper', 'ginger'],
  },
  {
    hex: '#c92a3e',
    name: 'Đỏ thẫm / Huyết hồng',
    en: 'deep crimson red',
    patterns: ['đỏ rực', 'đỏ thẫm', 'đỏ rượu', 'đỏ máu', 'đỏ huyết', 'huyết sắc', 'màu đỏ', 'đỏ', 'crimson', 'scarlet', 'red', 'ruby'],
  },
  {
    hex: '#e87a3d',
    name: 'Cam rực',
    en: 'vibrant fiery orange',
    patterns: ['cam rực', 'cam cháy', 'màu cam', 'cam', 'orange', 'flame'],
  },
  {
    hex: '#ec82a6',
    name: 'Hồng anh đào',
    en: 'sakura rose pink',
    patterns: ['hồng phấn', 'hồng anh đào', 'hồng pastel', 'màu hồng', 'hồng', 'pink', 'rose', 'sakura'],
  },
  {
    hex: '#7c4dff',
    name: 'Tím tử tinh',
    en: 'mystic amethyst violet',
    patterns: ['tím thẫm', 'tím biếc', 'tím than', 'tím lavender', 'tím oải hương', 'tử sắc', 'màu tím', 'tím', 'purple', 'violet', 'amethyst', 'lavender'],
  },
  {
    hex: '#2563eb',
    name: 'Xanh lam / Đại dương',
    en: 'deep sapphire blue',
    patterns: ['xanh dương', 'xanh biển', 'xanh lam', 'xanh thẫm', 'xanh navy', 'xanh đậm', 'lam sắc', 'xanh da trời', 'xanh băng', 'blue', 'sapphire', 'navy', 'azure', 'cobalt'],
  },
  {
    hex: '#0ea5c6',
    name: 'Xanh ngọc lam',
    en: 'luminous cyan teal',
    patterns: ['xanh ngọc', 'ngọc lam', 'xanh lơ', 'xanh băng giá', 'cyan', 'teal', 'turquoise', 'aqua', 'ice blue'],
  },
  {
    hex: '#168a5c',
    name: 'Xanh lục bảo',
    en: 'emerald forest green',
    patterns: ['xanh lục', 'lục bảo', 'xanh lá', 'xanh rêu', 'xanh ngọc bích', 'ngọc bích', 'lục sắc', 'green', 'emerald', 'jade', 'forest'],
  },
];

export const SKIN_TONES: Array<{ hex: string; name: string; en: string; patterns: string[] }> = [
  {
    hex: '#fdf1ea',
    name: 'Trắng sứ',
    en: 'porcelain pale fair skin',
    patterns: ['trắng sứ', 'trắng bệch', 'trắng như tuyết', 'nhợt nhạt', 'tái nhợt', 'trắng muốt', 'porcelain', 'pale', 'ivory'],
  },
  {
    hex: '#f8dccb',
    name: 'Trắng hồng',
    en: 'fair rosy skin',
    patterns: ['trắng hồng', 'trắng trẻo', 'da trắng', 'mịn màng', 'fair', 'rosy', 'light skin'],
  },
  {
    hex: '#ecc3a4',
    name: 'Vàng ấm tự nhiên',
    en: 'warm light-medium skin',
    patterns: ['vàng ấm', 'tự nhiên', 'da sáng', 'warm skin', 'natural skin'],
  },
  {
    hex: '#d6a079',
    name: 'Bánh mật / Rám nắng',
    en: 'sun-kissed golden tan skin',
    patterns: ['bánh mật', 'rám nắng', 'mật ong', 'ngăm nhẹ', 'tan', 'sun-kissed', 'olive', 'golden skin'],
  },
  {
    hex: '#ab7250',
    name: 'Ngăm đồng',
    en: 'warm bronze brown skin',
    patterns: ['ngăm đen', 'da ngăm', 'da đồng', 'nâu đồng', 'bronze', 'brown skin', 'tanned'],
  },
  {
    hex: '#774936',
    name: 'Nâu trầm',
    en: 'rich deep brown skin',
    patterns: ['da nâu sẫm', 'da đen', 'dark skin', 'deep brown', 'ebony skin'],
  },
  {
    hex: '#d5e0e8',
    name: 'Xanh lạnh kỳ ảo',
    en: 'ethereal pale moonlit skin',
    patterns: ['da xanh', 'da xám', 'ma cà rồng', 'vong linh', 'vampire', 'undead'],
  },
];

function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function normalizeText(input: string): string {
  return input.toLowerCase().replace(/\s+/g, ' ').trim();
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h % 999983) + 1;
}

function matchPattern(text: string, strippedText: string, pattern: string): boolean {
  const p = pattern.toLowerCase();
  const ps = stripDiacritics(p);
  const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const reAccent = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegex(p)}($|[^\\p{L}\\p{N}])`, 'u');
  if (reAccent.test(text)) return true;
  // Only fall back to diacritic-free matching when the user's input is written without Vietnamese accents
  if (text === strippedText) {
    const rePlain = new RegExp(`(^|[^a-z0-9])${escapeRegex(ps)}($|[^a-z0-9])`);
    if (rePlain.test(strippedText)) return true;
  }
  return false;
}

function matchAny(
  text: string,
  strippedText: string,
  patterns: string[],
  hits?: string[]
): boolean {
  for (const p of patterns) {
    if (matchPattern(text, strippedText, p)) {
      if (hits && !hits.includes(p)) hits.push(p);
      return true;
    }
  }
  return false;
}

/**
 * Extracts clauses/windows around specific anchor words (e.g., "tóc", "mắt", "áo", "viền")
 * so color words bind to the correct visual element instead of bleeding across features!
 */
function getScopedSegments(
  text: string,
  anchors: string[],
  lookbehindChars = 12
): string[] {
  const clauses = text
    .split(/[,.;!?\n()–—-]+/)
    .map((c) => c.trim())
    .filter(Boolean);

  const matched: string[] = [];
  for (const clause of clauses) {
    const stripped = stripDiacritics(clause);
    if (anchors.some((a) => matchPattern(clause, stripped, a))) {
      matched.push(clause);
    }
  }

  // Grab local sub-window around anchor inside a clause
  const windows: string[] = [];
  for (const clause of matched) {
    const stripped = stripDiacritics(clause);
    for (const anchor of anchors) {
      const idx = clause.indexOf(anchor);
      const sIdx = stripped.indexOf(stripDiacritics(anchor));
      const pos = idx !== -1 ? idx : sIdx;
      if (pos !== -1) {
        windows.push(
          clause.slice(Math.max(0, pos - lookbehindChars), Math.min(clause.length, pos + 52))
        );
      }
    }
  }

  return lookbehindChars === 0 ? windows : [...windows, ...matched];
}

function findColorsInSegments(segments: string[], hits?: string[]): ColorEntry[] {
  const found: ColorEntry[] = [];
  for (const seg of segments) {
    const stripped = stripDiacritics(seg);
    // Find earliest/best color matches ordered by position in the segment
    const indexed: Array<{ pos: number; len: number; entry: ColorEntry; matched: string }> = [];
    for (const entry of COLOR_PALETTE) {
      for (const p of entry.patterns) {
        if (matchPattern(seg, stripped, p)) {
          const pos = seg.indexOf(p);
          const sPos = stripped.indexOf(stripDiacritics(p));
          const realPos = pos !== -1 ? pos : sPos !== -1 ? sPos : 999;
          indexed.push({ pos: realPos, len: p.length, entry, matched: p });
          break;
        }
      }
    }
    indexed.sort((a, b) => a.pos - b.pos || b.len - a.len);
    for (const item of indexed) {
      if (!found.some((f) => f.hex === item.entry.hex)) {
        found.push(item.entry);
        if (hits && !hits.includes(item.matched)) hits.push(item.matched);
      }
    }
    if (found.length >= 2) break;
  }
  return found;
}

export function parseCharacterDescription(
  rawDescription: string,
  preferredArtStyle?: ArtStyle,
  overrideSeed?: number
): ParsedCharacterResult {
  const description = rawDescription.trim();
  const text = normalizeText(description);
  const stripped = stripDiacritics(text);
  const hits: string[] = [];
  const seed = overrideSeed ?? hashString(description || 'character');

  // 1. Suggested Name (if explicitly stated like "tên là Linh", "nhân vật tên Minh")
  let suggestedName = '';
  const nameRegex =
    /(?:tên(?:\s+là)?|gọi\s+là|danh\s+xưng(?:\s+là)?|name(?:d)?(?:\s+is)?)\s*[:\-]?\s*["'«“]?([A-ZÀ-Ỹ][a-zà-ỹA-ZÀ-Ỹ]+(?:\s+[A-ZÀ-Ỹ][a-zà-ỹA-ZÀ-Ỹ]+){0,3})["'»”]?/u;
  const nameMatch = description.match(nameRegex);
  if (nameMatch?.[1]) {
    suggestedName = nameMatch[1].trim();
  }

  // 2. Gender
  let gender: Gender = 'female';
  const malePatterns = [
    'chàng trai',
    'nam giới',
    'đàn ông',
    'anh chàng',
    'thiếu niên',
    'cậu bé',
    'nam thanh niên',
    'công tử',
    'hoàng tử',
    'lão ông',
    'ông lão',
    'chú',
    'hắn',
    'anh ta',
    'cậu ta',
    'chàng',
    'nam chính',
    'nam nhân',
    'trai',
    'nam',
    'râu quai nón',
    'râu dài',
    'boy',
    'man',
    'male',
    'prince',
    'guy',
    'gentleman',
  ];
  const femalePatterns = [
    'cô gái',
    'thiếu nữ',
    'nữ giới',
    'phụ nữ',
    'cô bé',
    'nàng',
    'cô ấy',
    'cô ta',
    'tiểu thư',
    'công chúa',
    'nữ chính',
    'nữ nhân',
    'mỹ nhân',
    'tiên nữ',
    'nữ hoàng',
    'bà lão',
    'gái',
    'nữ',
    'váy dạ hội',
    'áo dài',
    'girl',
    'woman',
    'female',
    'princess',
    'lady',
    'maiden',
  ];
  const androPatterns = [
    'phi giới tính',
    'trung tính',
    'lưỡng tính',
    'khó phân biệt nam nữ',
    'phi nhân loại',
    'androgynous',
    'non-binary',
  ];

  const isAndro = matchAny(text, stripped, androPatterns, hits);
  const isMale = matchAny(text, stripped, malePatterns, hits);
  const isFemale = matchAny(text, stripped, femalePatterns, hits);

  if (isAndro) {
    gender = 'androgynous';
  } else if (isMale && !isFemale) {
    gender = 'male';
  } else if (isFemale && !isMale) {
    gender = 'female';
  } else if (isMale && isFemale) {
    // Check which appears earlier
    const mIdx = malePatterns.reduce(
      (min, p) => (text.includes(p) ? Math.min(min, text.indexOf(p)) : min),
      9999
    );
    const fIdx = femalePatterns.reduce(
      (min, p) => (text.includes(p) ? Math.min(min, text.indexOf(p)) : min),
      9999
    );
    gender = mIdx < fIdx ? 'male' : 'female';
  }

  // 3. Age Group & Age Text
  let ageGroup: AgeGroup = 'young_adult';
  let suggestedAgeText = '';
  const ageNumMatch = text.match(/(\d{1,3})\s*(?:tuổi|years?\s*old|yo)/i);
  if (ageNumMatch) {
    const num = Number(ageNumMatch[1]);
    suggestedAgeText = `${num} tuổi`;
    hits.push(`${num} tuổi`);
    if (num <= 12) ageGroup = 'child';
    else if (num <= 19) ageGroup = 'teen';
    else if (num <= 30) ageGroup = 'young_adult';
    else if (num <= 54) ageGroup = 'adult';
    else ageGroup = 'elder';
  } else if (matchAny(text, stripped, ['trẻ con', 'cô bé', 'cậu bé', 'nhỏ tuổi', 'nhi đồng', 'bé gái', 'bé trai', 'child', 'kid'], hits)) {
    ageGroup = 'child';
    suggestedAgeText = 'Thiếu nhi';
  } else if (matchAny(text, stripped, ['thiếu niên', 'thiếu nữ', 'học sinh', 'cấp ba', 'cấp hai', 'tuổi teen', 'teen', 'adolescent'], hits)) {
    ageGroup = 'teen';
    suggestedAgeText = 'Thiếu niên';
  } else if (matchAny(text, stripped, ['lão nhân', 'ông lão', 'bà lão', 'già nua', 'tóc bạc phơ', 'tiền bối', 'trưởng lão', 'elder', 'old man', 'old woman'], hits)) {
    ageGroup = 'elder';
    suggestedAgeText = 'Cao niên';
  } else if (matchAny(text, stripped, ['trung niên', 'trưởng thành', 'chín chắn', 'từng trải', 'đứng tuổi', 'adult', 'mature', 'middle-aged'], hits)) {
    ageGroup = 'adult';
    suggestedAgeText = 'Trưởng thành';
  }

  // 4. Art Style (supports 9 distinct visual design styles)
  let artStyle: ArtStyle = preferredArtStyle || 'anime';
  if (!preferredArtStyle) {
    if (matchAny(text, stripped, ['người que', 'stickman', 'stick figure', 'vẽ que', 'nét que'], hits)) {
      artStyle = 'stickman';
    } else if (matchAny(text, stripped, ['3d', 'hoạt hình 3d', 'pixar', 'disney 3d', 'blender', 'cgi', 'mô hình 3d'], hits)) {
      artStyle = 'style_3d';
    } else if (matchAny(text, stripped, ['chibi', 'nhí nhảnh', 'đầu to', 'siêu dễ thương', 'kawaii'], hits)) {
      artStyle = 'chibi';
    } else if (matchAny(text, stripped, ['pixel', 'pixel art', '8-bit', '16-bit', 'retro game', 'điểm ảnh'], hits)) {
      artStyle = 'pixel_art';
    } else if (matchAny(text, stripped, ['manga', 'truyện tranh đen trắng', 'đen trắng', 'nhật bản đen trắng', 'screentone'], hits)) {
      artStyle = 'manga';
    } else if (matchAny(text, stripped, ['2d animation', 'hoạt hình 2d', 'hoạt hình', 'cartoon', 'phim hoạt hình', 'vector 2d'], hits)) {
      artStyle = 'animation_2d';
    } else if (matchAny(text, stripped, ['thủy mặc', 'cổ trang', 'tiên hiệp', 'kiếm hiệp', 'hán phục', 'giang hồ', 'tu tiên', 'áo dài', 'ink wash', 'wuxia', 'xianxia'], hits)) {
      artStyle = 'ink_wash';
    } else if (matchAny(text, stripped, ['sơn dầu', 'kỳ ảo', 'fantasy', 'ma pháp', 'pháp sư', 'rồng', 'hiệp sĩ', 'hoàng gia', 'quý tộc', 'medieval', 'oil painting'], hits)) {
      artStyle = 'fantasy_oil';
    } else if (matchAny(text, stripped, ['anime', 'light novel', 'hoạt hình nhật'], hits)) {
      artStyle = 'anime';
    }
  }

  // 5. Skin Tone
  const skinSegments = getScopedSegments(text, ['da', 'làn da', 'nước da', 'skin', 'complexion']);
  let skinTone = SKIN_TONES[1]; // default Trắng hồng
  let skinMatched = false;
  for (const seg of skinSegments) {
    const sSeg = stripDiacritics(seg);
    for (const tone of SKIN_TONES) {
      if (matchAny(seg, sSeg, tone.patterns, hits)) {
        skinTone = tone;
        skinMatched = true;
        break;
      }
    }
    if (skinMatched) break;
  }
  if (!skinMatched) {
    for (const tone of SKIN_TONES) {
      if (matchAny(text, stripped, tone.patterns, hits)) {
        skinTone = tone;
        break;
      }
    }
  }

  // 6. Hair Style, Bangs, Hair Color & Highlight
  let hairStyle: HairStyle = gender === 'male' ? 'short_neat' : 'long_straight';
  if (matchAny(text, stripped, ['trọc đầu', 'cạo trọc', 'đầu trọc', 'hói', 'không tóc', 'bald'], hits)) {
    hairStyle = 'bald';
  } else if (matchAny(text, stripped, ['búi cao', 'búi tóc', 'tóc búi', 'búi cổ trang', 'búi củ tỏi', 'topknot', 'bun'], hits)) {
    hairStyle = 'ancient_bun';
  } else if (matchAny(text, stripped, ['buộc hai bên', 'tóc hai bím', 'hai chùm', 'twin tails', 'twintails', 'pigtails'], hits)) {
    hairStyle = 'twin_tails';
  } else if (matchAny(text, stripped, ['đuôi ngựa', 'buộc cao', 'cột cao', 'ponytail'], hits)) {
    hairStyle = 'high_ponytail';
  } else if (matchAny(text, stripped, ['tết bím', 'thắt bím', 'bím tóc', 'tóc tết', 'braid', 'braided'], hits)) {
    hairStyle = 'braid';
  } else if (matchAny(text, stripped, ['tóc dài xoăn', 'dài xoăn', 'tóc xoăn', 'uốn xoăn', 'gợn sóng', 'xoăn nhẹ', 'xoăn dài', 'lượn sóng', 'wavy', 'curly'], hits)) {
    hairStyle = 'long_wavy';
  } else if (matchAny(text, stripped, ['tóc bob', 'ngang cằm', 'tóc ngắn ôm mặt', 'bob cut', 'bob'], hits)) {
    hairStyle = 'bob';
  } else if (matchAny(text, stripped, ['tóc dựng', 'tóc nhím', 'chỉa', 'spiky'], hits)) {
    hairStyle = 'spiky';
  } else if (matchAny(text, stripped, ['tóc rối', 'bù xù', 'tóc xù', 'rối bù', 'messy'], hits)) {
    hairStyle = 'messy';
  } else if (matchAny(text, stripped, ['ngang vai', 'lưng chừng', 'tỉa tầng', 'layer', 'medium hair', 'shoulder length'], hits)) {
    hairStyle = 'medium_layered';
  } else if (matchAny(text, stripped, ['tóc ngắn', 'cắt ngắn', 'gọn gàng', 'short hair'], hits)) {
    hairStyle = 'short_neat';
  } else if (matchAny(text, stripped, ['tóc dài', 'dài thướt tha', 'dài ngang lưng', 'dài chấm eo', 'xõa dài', 'suôn mượt', 'long hair'], hits)) {
    hairStyle = 'long_straight';
  }

  let bangsStyle: BangsStyle = gender === 'male' ? 'curtain' : 'side_swept';
  if (hairStyle === 'bald') {
    bangsStyle = 'none';
  } else if (matchAny(text, stripped, ['vuốt ngược', 'không mái', 'hở trán', 'rẽ ngôi giữa', 'slick back', 'no bangs'], hits)) {
    bangsStyle = 'slick_back';
  } else if (matchAny(text, stripped, ['mái bằng', 'mái ngang', 'mái dày', 'full bangs', 'blunt bangs'], hits)) {
    bangsStyle = 'full';
  } else if (matchAny(text, stripped, ['mái thưa', 'mái bay', 'wispy bangs'], hits)) {
    bangsStyle = 'wispy';
  } else if (matchAny(text, stripped, ['mái rẽ', 'rẽ đôi', 'hai bên trán', 'curtain bangs'], hits)) {
    bangsStyle = 'curtain';
  } else if (matchAny(text, stripped, ['mái chéo', 'mái lệch', 'che một mắt', 'side swept'], hits)) {
    bangsStyle = 'side_swept';
  }

  const hairSegments = getScopedSegments(text, ['tóc', 'mái', 'lọn tóc', 'bím', 'búi', 'hair']);
  const hairColors = findColorsInSegments(hairSegments, hits);
  let hairColorEntry = hairColors[0] ?? COLOR_PALETTE[0]; // default jet black
  if (!hairColors.length && ageGroup === 'elder') {
    hairColorEntry = COLOR_PALETTE[1]; // silver-white for elders
  }
  const hairHighlightColor =
    hairColors[1] &&
    matchAny(text, stripped, ['nhuộm đuôi', 'ombre', 'gẩy light', 'highlight', 'pha', 'ánh', 'lẫn', 'streak', 'tipped'])
      ? hairColors[1].hex
      : undefined;

  // 7. Eyes (Shape, Color, Heterochromia)
  let eyeShape: EyeShape = 'almond';
  if (matchAny(text, stripped, ['mắt phượng', 'sắc lạnh', 'mắt xếch', 'sắc sảo', 'mắt cáo', 'sharp eyes', 'phoenix eyes', 'fox eyes'], hits)) {
    eyeShape = 'sharp_phoenix';
  } else if (matchAny(text, stripped, ['mắt to', 'to tròn', 'long lanh', 'ngây thơ', 'round eyes', 'big eyes'], hits)) {
    eyeShape = 'round';
  } else if (matchAny(text, stripped, ['mắt buồn', 'mắt cụp', 'dịu dàng', 'u sầu', 'gentle eyes', 'droopy'], hits)) {
    eyeShape = 'gentle_droop';
  } else if (matchAny(text, stripped, ['mắt hẹp', 'mắt hí', 'nheo mắt', 'narrow eyes'], hits)) {
    eyeShape = 'narrow';
  } else if (ageGroup === 'child') {
    eyeShape = 'round';
  }

  const eyeSegments = getScopedSegments(text, ['mắt', 'đồng tử', 'con ngươi', 'ánh nhìn', 'eye', 'eyes', 'iris']);
  const eyeColors = findColorsInSegments(eyeSegments, hits);
  const eyeColorEntry = eyeColors[0] ?? COLOR_PALETTE[4]; // default warm brown
  let eyeColorSecondary: string | undefined = undefined;
  if (
    eyeColors.length >= 2 &&
    matchAny(text, stripped, ['hai màu', 'dị sắc', 'khác màu', 'mắt trái', 'mắt phải', 'heterochromia', 'một bên'], hits)
  ) {
    eyeColorSecondary = eyeColors[1].hex;
  } else if (matchAny(text, stripped, ['hai màu mắt', 'mắt hai màu', 'mắt dị sắc', 'heterochromia'], hits)) {
    eyeColorSecondary = eyeColorEntry.hex === '#c92a3e' ? '#2563eb' : '#e6b84c';
  }

  // 8. Face Shape
  let faceShape: FaceShape = gender === 'male' ? 'angular' : 'oval';
  if (matchAny(text, stripped, ['mặt tròn', 'bầu bĩnh', 'tròn trịa', 'round face'], hits) || ageGroup === 'child') {
    faceShape = 'round';
  } else if (matchAny(text, stripped, ['góc cạnh', 'vuông vức', 'quai hàm', 'nam tính', 'angular', 'chiseled'], hits)) {
    faceShape = 'angular';
  } else if (matchAny(text, stripped, ['sắc nét', 'v-line', 'cằm nhọn', 'thanh tú', 'sharp jaw'], hits)) {
    faceShape = 'sharp';
  } else if (matchAny(text, stripped, ['mềm mại', 'hiền hậu', 'dịu', 'soft face'], hits)) {
    faceShape = 'soft';
  }

  // 9. Expression & Mood
  let expression: Expression = 'neutral';
  if (matchAny(text, stripped, ['nhếch mép', 'cười nhếch', 'kiêu ngạo', 'ngạo mạn', 'tự mãn', 'ranh mãnh', 'tinh quái', 'smirk', 'arrogant', 'cocky'], hits)) {
    expression = 'smirk';
  } else if (matchAny(text, stripped, ['lạnh lùng', 'vô cảm', 'lạnh nhạt', 'băng giá', 'lãnh đạm', 'kiêu kỳ', 'cold', 'stoic', 'aloof'], hits)) {
    expression = 'cold';
  } else if (matchAny(text, stripped, ['vui vẻ', 'rạng rỡ', 'cười tươi', 'tươi cười', 'hào hứng', 'năng động', 'cheerful', 'bright smile', 'happy'], hits)) {
    expression = 'cheerful';
  } else if (matchAny(text, stripped, ['dịu dàng', 'mỉm cười', 'hiền hòa', 'ấm áp', 'nhẹ nhàng', 'gentle', 'warm smile', 'kind'], hits)) {
    expression = 'gentle_smile';
  } else if (matchAny(text, stripped, ['u buồn', 'đượm buồn', 'trầm tư', 'cô đơn', 'bi thương', 'u sầu', 'melancholy', 'sad', 'sorrow'], hits)) {
    expression = 'melancholy';
  } else if (matchAny(text, stripped, ['giận dữ', 'hung dữ', 'quyết liệt', 'sát khí', 'nghiêm nghị', 'dữ dội', 'fierce', 'angry', 'intense'], hits)) {
    expression = 'fierce';
  } else if (matchAny(text, stripped, ['nhút nhát', 'ngại ngùng', 'e thẹn', 'rụt rè', 'bẽn lẽn', 'shy', 'timid', 'bashful'], hits)) {
    expression = 'shy';
  } else if (matchAny(text, stripped, ['bí ẩn', 'huyền bí', 'thâm sâu', 'khó đoán', 'mysterious', 'enigmatic'], hits)) {
    expression = 'mysterious';
  }

  // 10. Facial Marks
  const facialMarks: FacialMark[] = [];
  if (matchAny(text, stripped, ['sẹo mắt', 'sẹo qua mắt', 'sẹo dưới mắt', 'sẹo trên mắt', 'vết sẹo gần mắt', 'eye scar'], hits)) {
    facialMarks.push('scar_eye');
  } else if (matchAny(text, stripped, ['vết sẹo', 'sẹo trên má', 'sẹo mặt', 'có sẹo', 'scar'], hits)) {
    facialMarks.push('scar_cheek');
  }
  if (matchAny(text, stripped, ['tàn nhang', 'freckles'], hits)) facialMarks.push('freckles');
  if (matchAny(text, stripped, ['nốt ruồi', 'nốt ruồi lệ', 'beauty mark', 'mole'], hits)) facialMarks.push('beauty_mark');
  if (matchAny(text, stripped, ['má hồng', 'ửng hồng', 'đỏ mặt', 'blush'], hits) || expression === 'shy') {
    facialMarks.push('blush');
  }
  if (matchAny(text, stripped, ['râu dài', 'râu bạc', 'râu tiên', 'long beard'], hits)) {
    facialMarks.push('beard_long');
  } else if (matchAny(text, stripped, ['râu quai nón', 'râu rậm', 'râu dày', 'full beard', 'beard'], hits)) {
    facialMarks.push('beard_full');
  } else if (matchAny(text, stripped, ['râu lún phún', 'ria mép', 'râu mỏng', 'stubble', 'mustache'], hits)) {
    facialMarks.push('beard_stubble');
  }
  if (matchAny(text, stripped, ['hình xăm', 'xăm mặt', 'hoa văn trên mặt', 'ấn ký', 'dấu ấn trên trán', 'face tattoo', 'marking'], hits)) {
    facialMarks.push('face_tattoo');
  }
  if (matchAny(text, stripped, ['bịt mắt', 'băng mắt', 'che một mắt', 'eyepatch'], hits)) {
    facialMarks.push('eyepatch');
  }
  if (matchAny(text, stripped, ['mặt nạ', 'khẩu trang', 'che mặt', 'nửa mặt nạ', 'mask'], hits)) {
    facialMarks.push('half_mask');
  }

  // 11. Fantasy Features
  const fantasyFeatures: FantasyFeature[] = [];
  if (matchAny(text, stripped, ['tai nhọn', 'tai yêu tinh', 'tinh linh', 'elf', 'elven'], hits)) {
    fantasyFeatures.push('elf_ears');
  }
  if (matchAny(text, stripped, ['sừng rồng', 'long tộc', 'dragon horns'], hits)) {
    fantasyFeatures.push('dragon_horns');
  } else if (matchAny(text, stripped, ['sừng quỷ', 'có sừng', 'cặp sừng', 'ma tộc', 'ác quỷ', 'demon horns', 'horns'], hits)) {
    fantasyFeatures.push('demon_horns');
  }
  if (matchAny(text, stripped, ['tai cáo', 'hồ ly', 'cửu vĩ', 'fox ears'], hits)) {
    fantasyFeatures.push('fox_ears');
  }
  if (matchAny(text, stripped, ['tai mèo', 'miêu tộc', 'cat ears', 'neko'], hits)) {
    fantasyFeatures.push('cat_ears');
  }
  if (matchAny(text, stripped, ['vòng hào quang', 'vòng thiên thần', 'thiên sứ', 'halo'], hits)) {
    fantasyFeatures.push('halo');
  }
  if (matchAny(text, stripped, ['cánh đen', 'cánh ác quỷ', 'cánh dơi', 'cánh quạ', 'dark wings', 'demon wings'], hits)) {
    fantasyFeatures.push('wings_dark');
  } else if (matchAny(text, stripped, ['cánh trắng', 'cánh thiên thần', 'đôi cánh', 'angel wings', 'white wings', 'wings'], hits)) {
    fantasyFeatures.push('wings_light');
  }

  // 12. Accessories
  const accessories: Accessory[] = [];
  if (matchAny(text, stripped, ['kính một mắt', 'monocle'], hits)) {
    accessories.push('monocle');
  } else if (matchAny(text, stripped, ['kính tròn', 'gọng tròn', 'round glasses'], hits)) {
    accessories.push('glasses_round');
  } else if (matchAny(text, stripped, ['đeo kính', 'kính mắt', 'kính cận', 'kính gọng', 'glasses', 'spectacles'], hits)) {
    accessories.push('glasses_rect');
  }
  if (matchAny(text, stripped, ['bông tai dài', 'khuyên tai dài', 'bông tai bạc', 'bông tai vàng', 'bông tai', 'hoa tai', 'khuyên tai', 'earrings'], hits)) {
    accessories.push(gender === 'male' ? 'earrings_stud' : 'earrings_drop');
  }
  if (matchAny(text, stripped, ['dây chuyền', 'vòng cổ', 'mặt dây', 'ngọc bội', 'necklace', 'pendant', 'choker'], hits)) {
    accessories.push('necklace');
  }
  if (matchAny(text, stripped, ['trâm cài', 'cài tóc', 'trâm ngọc', 'kẹp tóc', 'hoa cài tóc', 'hairpin'], hits)) {
    accessories.push('hairpin');
  }
  if (matchAny(text, stripped, ['vương miện', 'mũ miện', 'tiara', 'crown', 'hoàng hậu', 'quốc vương'], hits)) {
    accessories.push('crown');
  }
  if (matchAny(text, stripped, ['băng trán', 'dải lụa trán', 'băng đầu', 'headband'], hits)) {
    accessories.push('headband');
  }
  if (matchAny(text, stripped, ['khăn choàng', 'khăn quàng', 'khăn len', 'scarf'], hits)) {
    accessories.push('scarf');
  }
  if (matchAny(text, stripped, ['mũ phù thủy', 'nón phù thủy', 'mũ chóp nhọn', 'witch hat', 'wizard hat'], hits)) {
    accessories.push('hat_witch');
  } else if (matchAny(text, stripped, ['nón lá', 'nón tre', 'nón đấu lạp', 'nón rộng vành', 'bamboo hat', 'straw hat'], hits)) {
    accessories.push('hat_bamboo');
  }

  // 13. Outfit Style & Colors
  const outfitSegments = getScopedSegments(text, [
    'mặc',
    'áo',
    'váy',
    'đầm',
    'giáp',
    'choàng',
    'trang phục',
    'y phục',
    'đồng phục',
    'bào',
    'vest',
    'hoodie',
    'wearing',
    'outfit',
    'cloak',
    'robe',
    'coat',
    'dress',
    'armor',
  ]);
  const outfitScopeText = outfitSegments.join(' , ') || text;
  const outfitScopeStripped = stripDiacritics(outfitScopeText);

  let outfitStyle: OutfitStyle = 'modern_casual';
  const matchOutfit = (patterns: string[]) =>
    matchAny(outfitScopeText, outfitScopeStripped, patterns, hits) ||
    matchAny(text, stripped, patterns, hits);

  if (matchAny(outfitScopeText, outfitScopeStripped, ['áo dài', 'ao dai'], hits)) {
    outfitStyle = 'ao_dai';
  } else if (matchAny(outfitScopeText, outfitScopeStripped, ['áo vest', 'com-lê', 'âu phục', 'sơ mi cà vạt', 'vest', 'suit', 'tuxedo'], hits)) {
    outfitStyle = 'modern_suit';
  } else if (matchAny(outfitScopeText, outfitScopeStripped, ['áo khoác da', 'đồ da', 'leather jacket'], hits)) {
    outfitStyle = 'leather_jacket';
  } else if (matchAny(outfitScopeText, outfitScopeStripped, ['hoodie', 'áo nỉ', 'áo trùm đầu'], hits)) {
    outfitStyle = 'hoodie';
  } else if (matchAny(outfitScopeText, outfitScopeStripped, ['đồng phục', 'thủy thủ', 'school uniform', 'blazer'], hits)) {
    outfitStyle = 'school_uniform';
  } else if (matchAny(outfitScopeText, outfitScopeStripped, ['váy dạ hội', 'đầm dạ hội', 'váy công chúa', 'lễ phục', 'váy dài', 'váy', 'gown', 'evening dress', 'dress'], hits)) {
    outfitStyle = 'evening_dress';
  } else if (matchAny(outfitScopeText, outfitScopeStripped, ['áo giáp', 'giáp sắt', 'chiến giáp', 'giáp bạc', 'giáp vàng', 'armor'], hits)) {
    outfitStyle = 'fantasy_armor';
  } else if (matchAny(outfitScopeText, outfitScopeStripped, ['áo choàng', 'mũ trùm', 'choàng dài', 'cloak', 'cape'], hits)) {
    outfitStyle = 'mage_cloak';
  } else if (matchAny(outfitScopeText, outfitScopeStripped, ['cổ trang', 'hán phục', 'đạo bào', 'trường bào', 'y phục cổ', 'áo bào', 'hanfu', 'traditional robe'], hits)) {
    outfitStyle = 'ancient_robe';
  } else if (matchAny(outfitScopeText, outfitScopeStripped, ['quý tộc', 'hoàng gia', 'quân phục', 'noble', 'royal coat'], hits)) {
    outfitStyle = 'noble_coat';
  } else if (matchAny(outfitScopeText, outfitScopeStripped, ['cyberpunk', 'phi hành gia', 'cơ khí', 'techwear', 'futuristic'], hits)) {
    outfitStyle = 'cyberpunk_jacket';
  } else if (matchOutfit(['kiếm hiệp', 'tiên hiệp'])) {
    outfitStyle = 'ancient_robe';
  } else if (matchOutfit(['hiệp sĩ', 'chiến binh', 'knight', 'paladin'])) {
    outfitStyle = 'fantasy_armor';
  } else if (matchOutfit(['pháp sư', 'phù thủy', 'mage', 'wizard', 'witch'])) {
    outfitStyle = 'mage_cloak';
  } else if (matchOutfit(['công tước', 'hoàng tử', 'bá tước', 'aristocrat'])) {
    outfitStyle = 'noble_coat';
  } else if (matchOutfit(['học sinh', 'nữ sinh', 'nam sinh'])) {
    outfitStyle = 'school_uniform';
  } else if (matchOutfit(['doanh nhân', 'thám tử'])) {
    outfitStyle = 'modern_suit';
  } else if (matchOutfit(['cyberpunk', 'tương lai', 'khoa học viễn tưởng', 'sci-fi'])) {
    outfitStyle = 'cyberpunk_jacket';
  }

  // Look only AFTER accent anchor words so primary outfit color doesn't steal the accent slot!
  const accentSegments = getScopedSegments(
    text,
    ['viền', 'thêu', 'họa tiết', 'nơ', 'cà vạt', 'khăn', 'đai', 'trim', 'accent', 'embroidered'],
    0
  );

  const outfitColors = findColorsInSegments(outfitSegments, hits);
  const accentColors = findColorsInSegments(accentSegments, hits);

  const defaultPrimaryByOutfit: Record<OutfitStyle, ColorEntry> = {
    ancient_robe: COLOR_PALETTE[10], // sapphire
    ao_dai: COLOR_PALETTE[1], // white
    fantasy_armor: COLOR_PALETTE[2], // steel gray
    mage_cloak: COLOR_PALETTE[9], // violet
    noble_coat: COLOR_PALETTE[6], // crimson
    modern_suit: COLOR_PALETTE[0], // black
    modern_casual: COLOR_PALETTE[10], // blue
    hoodie: COLOR_PALETTE[2], // ash gray
    school_uniform: COLOR_PALETTE[10], // navy
    evening_dress: COLOR_PALETTE[6], // crimson
    cyberpunk_jacket: COLOR_PALETTE[0], // dark
    leather_jacket: COLOR_PALETTE[0], // black
  };

  const outfitPrimaryEntry = outfitColors[0] ?? defaultPrimaryByOutfit[outfitStyle];
  const outfitAccentEntry =
    accentColors[0] ??
    outfitColors.find((c) => c.hex !== outfitPrimaryEntry.hex) ??
    (outfitPrimaryEntry.hex === '#e6b84c' ? COLOR_PALETTE[0] : COLOR_PALETTE[3]); // gold trim fallback

  // 14. Prop / Held Item
  let propItem: PropItem = 'none';
  if (matchAny(text, stripped, ['thanh kiếm', 'trường kiếm', 'cầm kiếm', 'đeo kiếm', 'kiếm khách', 'đao', 'katana', 'sword', 'blade'], hits)) {
    propItem = 'sword';
  } else if (matchAny(text, stripped, ['quyền trượng', 'gậy phép', 'pháp trượng', 'staff', 'wand'], hits)) {
    propItem = 'staff';
  } else if (matchAny(text, stripped, ['dao găm', 'chủy thủ', 'sát thủ', 'dagger', 'knife'], hits)) {
    propItem = 'dagger';
  } else if (matchAny(text, stripped, ['cuốn sách', 'sách phép', 'ma đạo thư', 'cầm sách', 'quyển sổ', 'book', 'grimoire'], hits)) {
    propItem = 'book';
  } else if (matchAny(text, stripped, ['quạt giấy', 'quạt xếp', 'cầm quạt', 'folding fan', 'fan'], hits)) {
    propItem = 'fan';
  } else if (matchAny(text, stripped, ['đèn lồng', 'lồng đèn', 'lantern'], hits)) {
    propItem = 'lantern';
  } else if (matchAny(text, stripped, ['đàn violin', 'vĩ cầm', 'đàn violon', 'violin'], hits)) {
    propItem = 'violin';
  } else if (matchAny(text, stripped, ['súng laser', 'súng năng lượng', 'khẩu súng', 'cầm súng', 'gun', 'blaster', 'pistol'], hits)) {
    propItem = 'gun_scifi';
  } else if (matchAny(text, stripped, ['hoa hồng', 'hoa sen', 'bông hoa', 'cầm hoa', 'bó hoa', 'rose', 'lotus', 'flower'], hits)) {
    propItem = 'flower';
  }

  // 15. Atmosphere / Background / Aura
  let atmosphere: Atmosphere = 'warm_studio';
  if (matchAny(text, stripped, ['cyberpunk', 'neon', 'thành phố đêm', 'tương lai', 'hologram'], hits)) {
    atmosphere = 'cyber_neon';
  } else if (matchAny(text, stripped, ['lửa', 'hỏa diễm', 'ngọn lửa', 'tàn lửa', 'bùng cháy', 'fire', 'flame', 'embers'], hits)) {
    atmosphere = 'fire_embers';
  } else if (matchAny(text, stripped, ['sấm sét', 'lôi điện', 'tia chớp', 'bão tố', 'lightning', 'thunder'], hits)) {
    atmosphere = 'lightning';
  } else if (matchAny(text, stripped, ['tuyết', 'băng giá', 'mùa đông', 'lạnh giá', 'snow', 'frost', 'ice', 'winter'], hits)) {
    atmosphere = 'snow';
  } else if (matchAny(text, stripped, ['anh đào', 'cánh hoa rơi', 'mùa xuân', 'sakura', 'petals', 'blossom'], hits)) {
    atmosphere = 'sakura';
  } else if (matchAny(text, stripped, ['huyết', 'sương đỏ', 'máu', 'ma cà rồng', 'hắc ám', 'bóng tối', 'crimson', 'blood moon', 'darkness'], hits)) {
    atmosphere = 'crimson_mist';
  } else if (matchAny(text, stripped, ['phép thuật', 'ma pháp', 'linh khí', 'hào quang', 'phát sáng', 'ma thuật', 'magic', 'arcane', 'aura'], hits)) {
    atmosphere = 'mystic_aura';
  } else if (matchAny(text, stripped, ['ánh trăng', 'đêm trăng', 'trăng tròn', 'nguyệt', 'moonlight', 'full moon'], hits)) {
    atmosphere = 'moonlight';
  } else if (matchAny(text, stripped, ['rừng', 'khu rừng', 'thiên nhiên', 'lá xanh', 'tinh linh', 'forest', 'woods', 'nature'], hits)) {
    atmosphere = 'forest_light';
  } else if (matchAny(text, stripped, ['bầu trời sao', 'ngân hà', 'vũ trụ', 'đêm sao', 'starry', 'galaxy', 'cosmos'], hits)) {
    atmosphere = 'night_stars';
  } else if (matchAny(text, stripped, ['thủy mặc', 'mây mù', 'sơn thủy', 'tiên cảnh', 'cổ trang', 'tiên hiệp', 'kiếm hiệp', 'clouds', 'mist'], hits)) {
    atmosphere = 'ink_clouds';
  } else if (outfitStyle === 'ancient_robe' || outfitStyle === 'ao_dai') {
    atmosphere = 'ink_clouds';
  } else if (outfitStyle === 'mage_cloak') {
    atmosphere = 'mystic_aura';
  } else if (outfitStyle === 'cyberpunk_jacket') {
    atmosphere = 'cyber_neon';
  } else if (expression === 'cold' || expression === 'mysterious') {
    atmosphere = 'moonlight';
  }

  // 16. Personality Traits Extraction
  const personalityMap: Array<{ label: string; patterns: string[] }> = [
    { label: 'Lạnh lùng', patterns: ['lạnh lùng', 'lãnh đạm', 'vô cảm', 'băng giá', 'cold', 'stoic'] },
    { label: 'Bí ẩn', patterns: ['bí ẩn', 'huyền bí', 'khó đoán', 'thâm sâu', 'mysterious'] },
    { label: 'Kiêu ngạo', patterns: ['kiêu ngạo', 'ngạo mạn', 'kiêu kỳ', 'tự tin', 'arrogant', 'proud'] },
    { label: 'Dịu dàng', patterns: ['dịu dàng', 'hiền lành', 'ấm áp', 'nhân hậu', 'tốt bụng', 'gentle', 'kind'] },
    { label: 'Thông minh', patterns: ['thông minh', 'sắc sảo', 'mưu trí', 'tinh anh', 'học thức', 'intelligent', 'clever'] },
    { label: 'Dũng cảm', patterns: ['dũng cảm', 'kiên cường', 'bất khuất', 'quả cảm', 'mạnh mẽ', 'brave', 'fierce'] },
    { label: 'Trầm lặng', patterns: ['trầm lặng', 'ít nói', 'trầm tư', 'hướng nội', 'cô độc', 'quiet', 'introvert'] },
    { label: 'Lạc quan', patterns: ['vui vẻ', 'lạc quan', 'rạng rỡ', 'năng động', 'nhiệt huyết', 'cheerful', 'energetic'] },
    { label: 'Nổi loạn', patterns: ['nổi loạn', 'bất cần', 'ngang tàng', 'tự do', 'phóng khoáng', 'rebellious'] },
    { label: 'U sầu', patterns: ['u buồn', 'u sầu', 'bi thương', 'tổn thương', 'đa sầu', 'melancholy'] },
    { label: 'Nhút nhát', patterns: ['nhút nhát', 'rụt rè', 'e thẹn', 'ngại ngùng', 'shy'] },
    { label: 'Ranh mãnh', patterns: ['ranh mãnh', 'tinh quái', 'xảo quyệt', 'mưu mô', 'cunning', 'mischievous'] },
    { label: 'Chính trực', patterns: ['chính trực', 'công bằng', 'trung thành', 'trượng nghĩa', 'loyal', 'honorable'] },
  ];

  const personality: string[] = [];
  for (const item of personalityMap) {
    if (matchAny(text, stripped, item.patterns)) {
      personality.push(item.label);
    }
  }

  // 17. Suggested Role
  const roleMap: Array<{ label: string; patterns: string[] }> = [
    { label: 'Kiếm khách', patterns: ['kiếm khách', 'kiếm sĩ', 'hiệp khách', 'swordsman', 'swordswoman'] },
    { label: 'Pháp sư / Ma đạo sĩ', patterns: ['pháp sư', 'phù thủy', 'ma đạo', 'mage', 'wizard', 'witch'] },
    { label: 'Sát thủ', patterns: ['sát thủ', 'thích khách', 'assassin'] },
    { label: 'Thám tử', patterns: ['thám tử', 'điều tra viên', 'detective'] },
    { label: 'Hoàng gia / Quý tộc', patterns: ['hoàng tử', 'công chúa', 'vua', 'nữ hoàng', 'công tước', 'quý tộc', 'tiểu thư', 'công tử', 'prince', 'princess', 'noble'] },
    { label: 'Hiệp sĩ / Chiến binh', patterns: ['hiệp sĩ', 'chiến binh', 'tướng quân', 'knight', 'warrior'] },
    { label: 'Học sinh / Sinh viên', patterns: ['học sinh', 'sinh viên', 'nữ sinh', 'nam sinh', 'student'] },
    { label: 'Tu tiên / Tiên nhân', patterns: ['tu tiên', 'tiên nữ', 'tiên nhân', 'đạo sĩ', 'tông chủ', 'immortal'] },
    { label: 'Phản diện', patterns: ['phản diện', 'ma vương', 'ác nhân', 'villain', 'dark lord'] },
    { label: 'Nhân vật chính', patterns: ['nhân vật chính', 'nam chính', 'nữ chính', 'protagonist'] },
  ];
  let suggestedRole = '';
  for (const r of roleMap) {
    if (matchAny(text, stripped, r.patterns)) {
      suggestedRole = r.label;
      break;
    }
  }

  const traits: CharacterVisualTraits = {
    gender,
    ageGroup,
    artStyle,
    skinTone: skinTone.hex,
    skinToneName: skinTone.name,
    faceShape,
    hairStyle,
    bangsStyle,
    hairColor: hairColorEntry.hex,
    hairColorName: hairColorEntry.name,
    hairHighlightColor,
    eyeShape,
    eyeColor: eyeColorEntry.hex,
    eyeColorName: eyeColorEntry.name,
    eyeColorSecondary,
    expression,
    facialMarks,
    fantasyFeatures,
    accessories,
    outfitStyle,
    outfitPrimaryColor: outfitPrimaryEntry.hex,
    outfitPrimaryColorName: outfitPrimaryEntry.name,
    outfitAccentColor: outfitAccentEntry.hex,
    outfitAccentColorName: outfitAccentEntry.name,
    propItem,
    atmosphere,
    seed,
    extractedKeywords: hits.slice(0, 18),
  };

  const aiPrompt = buildAIArtPrompt(traits, description);

  return {
    suggestedName,
    suggestedRole,
    suggestedAgeText,
    personality,
    traits,
    aiPrompt,
  };
}

export function buildAIArtPrompt(traits: CharacterVisualTraits, rawDescription = ''): string {
  const styleDesc: Record<ArtStyle, string> = {
    anime:
      'authentic hand-drawn Japanese anime key-visual character illustration, clean G-pen ink lineart, classic 2D studio cel shading, natural manga anatomy, not glossy 3D AI plastic look',
    manga:
      'authentic traditional hand-drawn Japanese black and white ink manga character art, crisp G-pen ink linework on white paper, subtle screentone shading, classic Shonen/Shojo manga book page aesthetic, zero 3D glossy AI rendering',
    animation_2d:
      'clean hand-drawn 2D TV animation character design sheet, expressive bold 2D ink outlines, flat vibrant cel-shaded colors, classic hand-animated film look, not 3D CGI',
    style_3d:
      'stylized 3D animated movie character render, soft sculptural lighting, clean studio rim light, Pixar and Blender 3D aesthetic',
    stickman:
      'charming hand-drawn stick figure character illustration on grid notebook paper, expressive minimalist 2D stickman animation style',
    chibi:
      'hand-drawn Japanese kawaii chibi anime character illustration, clean 2D ink outlines, adorable compact proportions, flat cel colors',
    pixel_art:
      'crisp 16-bit retro JRPG pixel art character portrait, clean hand-placed pixel clusters, classic console RPG portrait frame',
    ink_wash:
      'traditional East Asian hand-painted ink wash watercolor character illustration on rice paper, delicate calligraphy brushwork',
    fantasy_oil:
      'classic traditional hand-painted fantasy book cover oil illustration, visible painterly brushwork, dramatic lighting',
  };

  const genderAge: Record<Gender, Record<AgeGroup, string>> = {
    female: {
      child: 'young girl',
      teen: 'teenage girl',
      young_adult: 'young woman',
      adult: 'mature woman',
      elder: 'elderly woman',
    },
    male: {
      child: 'young boy',
      teen: 'teenage boy',
      young_adult: 'young man',
      adult: 'mature man',
      elder: 'elderly man',
    },
    androgynous: {
      child: 'androgynous child',
      teen: 'androgynous youth',
      young_adult: 'androgynous young person',
      adult: 'androgynous adult',
      elder: 'androgynous elder',
    },
  };

  const hairMap: Record<HairStyle, string> = {
    long_straight: 'long flowing straight hair',
    long_wavy: 'long wavy cascading hair',
    medium_layered: 'shoulder-length layered hair',
    short_neat: 'neat short hair',
    bob: 'chin-length bob haircut',
    high_ponytail: 'high ponytail',
    twin_tails: 'twin tails hairstyle',
    ancient_bun: 'traditional ornate high hair bun with flowing strands',
    braid: 'long braided hair',
    spiky: 'dynamic spiky hair',
    messy: 'tousled messy hair',
    bald: 'clean-shaven bald head',
  };

  const outfitMap: Record<OutfitStyle, string> = {
    ancient_robe: 'ornate ancient East Asian wuxia silk robes with embroidered trim',
    ao_dai: 'elegant Vietnamese traditional ao dai with delicate patterns',
    fantasy_armor: 'intricate fantasy steel and gilded plate armor',
    mage_cloak: 'mysterious hooded arcane mage cloak with mystic trim',
    noble_coat: 'aristocratic royal tailored coat with gold accents',
    modern_suit: 'sharp tailored modern suit and dress shirt',
    modern_casual: 'stylish modern casual layered jacket and shirt',
    hoodie: 'modern comfortable streetwear hoodie',
    school_uniform: 'crisp academy school uniform blazer',
    evening_dress: 'elegant formal evening gown',
    cyberpunk_jacket: 'futuristic cyberpunk techwear jacket with glowing collar trim',
    leather_jacket: 'rugged fitted leather jacket',
  };

  const exprMap: Record<Expression, string> = {
    neutral: 'calm composed expression',
    gentle_smile: 'warm gentle smile',
    cold: 'cold aloof piercing gaze',
    smirk: 'confident knowing smirk',
    melancholy: 'soft melancholic wistful gaze',
    fierce: 'fierce determined intense gaze',
    cheerful: 'bright joyful cheerful smile',
    mysterious: 'enigmatic mysterious gaze',
    shy: 'shy bashful expression with light blush',
  };

  const atmoMap: Record<Atmosphere, string> = {
    moonlight: 'silver moonlit night background, soft mist',
    sakura: 'drifting cherry blossom petals, soft spring light',
    fire_embers: 'glowing fire embers, dramatic warm rim lighting',
    snow: 'gently falling snow, crisp winter twilight',
    lightning: 'crackling electric lightning storm aura',
    mystic_aura: 'glowing magical runes and ethereal floating particles',
    forest_light: 'sunlit enchanted forest dappled bokeh',
    night_stars: 'deep starry midnight sky and nebula glow',
    ink_clouds: 'misty ink-wash mountain clouds',
    cyber_neon: 'neon-lit futuristic cyberpunk night city bokeh',
    warm_studio: 'warm atmospheric painterly studio backdrop',
    crimson_mist: 'dramatic crimson moon mist and dark shadows',
  };

  const skinEn = SKIN_TONES.find((s) => s.hex === traits.skinTone)?.en ?? 'natural skin';
  const hairEn = COLOR_PALETTE.find((c) => c.hex === traits.hairColor)?.en ?? traits.hairColorName;
  const eyeEn = COLOR_PALETTE.find((c) => c.hex === traits.eyeColor)?.en ?? traits.eyeColorName;
  const outfitPrimaryEn =
    COLOR_PALETTE.find((c) => c.hex === traits.outfitPrimaryColor)?.en ?? traits.outfitPrimaryColorName;
  const outfitAccentEn =
    COLOR_PALETTE.find((c) => c.hex === traits.outfitAccentColor)?.en ?? traits.outfitAccentColorName;

  const extras: string[] = [];
  if (traits.eyeColorSecondary) {
    const secondEn =
      COLOR_PALETTE.find((c) => c.hex === traits.eyeColorSecondary)?.en ?? 'contrasting color';
    extras.push(`heterochromia eyes (${eyeEn} and ${secondEn})`);
  } else {
    extras.push(`${eyeEn} eyes`);
  }

  if (traits.facialMarks.includes('scar_eye')) extras.push('distinctive scar across eye');
  if (traits.facialMarks.includes('scar_cheek')) extras.push('scar on cheek');
  if (traits.facialMarks.includes('freckles')) extras.push('light freckles');
  if (traits.facialMarks.includes('beauty_mark')) extras.push('teardrop beauty mark under eye');
  if (traits.facialMarks.includes('eyepatch')) extras.push('stylish eyepatch');
  if (traits.facialMarks.includes('half_mask')) extras.push('ornate half face mask');
  if (traits.facialMarks.includes('beard_long')) extras.push('long dignified beard');
  if (traits.facialMarks.includes('beard_full')) extras.push('full groomed beard');
  if (traits.facialMarks.includes('beard_stubble')) extras.push('light stubble beard');
  if (traits.facialMarks.includes('face_tattoo')) extras.push('mystic facial marking tattoo');

  if (traits.fantasyFeatures.includes('elf_ears')) extras.push('pointed elf ears');
  if (traits.fantasyFeatures.includes('demon_horns')) extras.push('curved dark demon horns');
  if (traits.fantasyFeatures.includes('dragon_horns')) extras.push('majestic branching dragon horns');
  if (traits.fantasyFeatures.includes('fox_ears')) extras.push('fluffy fox ears');
  if (traits.fantasyFeatures.includes('cat_ears')) extras.push('cute cat ears');
  if (traits.fantasyFeatures.includes('halo')) extras.push('glowing golden halo');
  if (traits.fantasyFeatures.includes('wings_dark')) extras.push('dark feathered wings');
  if (traits.fantasyFeatures.includes('wings_light')) extras.push('radiant white feathered wings');

  if (traits.accessories.includes('glasses_round')) extras.push('wearing round wire glasses');
  if (traits.accessories.includes('glasses_rect')) extras.push('wearing sleek rectangular glasses');
  if (traits.accessories.includes('monocle')) extras.push('wearing golden monocle');
  if (traits.accessories.includes('earrings_drop') || traits.accessories.includes('earrings_stud')) {
    extras.push('wearing detailed earrings');
  }
  if (traits.accessories.includes('necklace')) extras.push('wearing ornate necklace');
  if (traits.accessories.includes('hairpin')) extras.push('wearing ornate traditional hairpin');
  if (traits.accessories.includes('crown')) extras.push('wearing royal crown');
  if (traits.accessories.includes('scarf')) extras.push('wearing cozy scarf');
  if (traits.accessories.includes('hat_witch')) extras.push('wearing pointed witch hat');
  if (traits.accessories.includes('hat_bamboo')) extras.push('wearing traditional bamboo wide hat');

  if (traits.propItem !== 'none') {
    const propMap: Record<Exclude<PropItem, 'none'>, string> = {
      sword: 'holding a glowing finely crafted sword',
      staff: 'holding an arcane crystal staff',
      book: 'holding an ancient leather-bound grimoire',
      fan: 'holding an ornate folding fan',
      flower: 'holding a delicate glowing blossom',
      lantern: 'holding a warm glowing paper lantern',
      dagger: 'holding an ornate assassin dagger',
      violin: 'holding a classic wooden violin',
      gun_scifi: 'holding a sleek sci-fi energy pistol',
    };
    extras.push(propMap[traits.propItem]);
  }

  const parts = [
    `Bust portrait of a ${genderAge[traits.gender][traits.ageGroup]}`,
    `${skinEn}`,
    traits.hairStyle === 'bald' ? 'bald' : `${hairEn} ${hairMap[traits.hairStyle]}`,
    exprMap[traits.expression],
    ...extras,
    `wearing ${outfitPrimaryEn} ${outfitMap[traits.outfitStyle]} with ${outfitAccentEn} accents`,
    atmoMap[traits.atmosphere],
    styleDesc[traits.artStyle],
    'centered composition, upper body portrait, no text, no watermark',
  ];

  // Include a brief hint if the user wrote specific English phrases not covered above
  if (rawDescription && /[a-z]{4,}/i.test(rawDescription) && rawDescription.length < 180) {
    // keep prompt focused and clean
  }

  return parts.join(', ');
}

