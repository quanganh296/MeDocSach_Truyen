export type WorkType = 'novel' | 'short_story';
export type WorkStatus = 'draft' | 'writing' | 'completed';
export type ChapterStatus = 'draft' | 'revised' | 'final';

export interface UserPublic {
  id: string;
  username: string;
  displayName: string;
  penName?: string;
  createdAt: string;
}

export interface AuthResponse {
  user: UserPublic;
  token: string;
}

export interface Chapter {
  id: string;
  title: string;
  content: string;
  summary: string;
  status: ChapterStatus;
  wordCount: number;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface Work {
  id: string;
  title: string;
  type: WorkType;
  genre: string;
  synopsis: string;
  status: WorkStatus;
  coverTheme: string;
  coverImage?: string;
  notes: string;
  wordGoal: number;
  chapters: Chapter[];
  createdAt: string;
  updatedAt: string;
}

export type Gender = 'female' | 'male' | 'androgynous';
export type AgeGroup = 'child' | 'teen' | 'young_adult' | 'adult' | 'elder';
export type ArtStyle =
  | 'anime'
  | 'manga'
  | 'animation_2d'
  | 'style_3d'
  | 'stickman'
  | 'chibi'
  | 'pixel_art'
  | 'ink_wash'
  | 'fantasy_oil';
export type FaceShape = 'soft' | 'sharp' | 'oval' | 'round' | 'angular';

export type HairStyle =
  | 'long_straight'
  | 'long_wavy'
  | 'medium_layered'
  | 'short_neat'
  | 'bob'
  | 'high_ponytail'
  | 'twin_tails'
  | 'ancient_bun'
  | 'braid'
  | 'spiky'
  | 'messy'
  | 'bald';

export type BangsStyle = 'side_swept' | 'wispy' | 'full' | 'curtain' | 'slick_back' | 'none';

export type EyeShape = 'almond' | 'round' | 'sharp_phoenix' | 'gentle_droop' | 'narrow';

export type Expression =
  | 'neutral'
  | 'gentle_smile'
  | 'cold'
  | 'smirk'
  | 'melancholy'
  | 'fierce'
  | 'cheerful'
  | 'mysterious'
  | 'shy';

export type FacialMark =
  | 'scar_eye'
  | 'scar_cheek'
  | 'freckles'
  | 'beauty_mark'
  | 'blush'
  | 'beard_stubble'
  | 'beard_full'
  | 'beard_long'
  | 'face_tattoo'
  | 'eyepatch'
  | 'half_mask';

export type FantasyFeature =
  | 'elf_ears'
  | 'demon_horns'
  | 'dragon_horns'
  | 'fox_ears'
  | 'cat_ears'
  | 'halo'
  | 'wings_dark'
  | 'wings_light';

export type Accessory =
  | 'glasses_round'
  | 'glasses_rect'
  | 'monocle'
  | 'earrings_drop'
  | 'earrings_stud'
  | 'necklace'
  | 'hairpin'
  | 'crown'
  | 'headband'
  | 'scarf'
  | 'hat_witch'
  | 'hat_bamboo';

export type OutfitStyle =
  | 'ancient_robe'
  | 'ao_dai'
  | 'fantasy_armor'
  | 'mage_cloak'
  | 'noble_coat'
  | 'modern_suit'
  | 'modern_casual'
  | 'hoodie'
  | 'school_uniform'
  | 'evening_dress'
  | 'cyberpunk_jacket'
  | 'leather_jacket';

export type PropItem =
  | 'none'
  | 'sword'
  | 'staff'
  | 'book'
  | 'fan'
  | 'flower'
  | 'lantern'
  | 'dagger'
  | 'violin'
  | 'gun_scifi';

export type Atmosphere =
  | 'moonlight'
  | 'sakura'
  | 'fire_embers'
  | 'snow'
  | 'lightning'
  | 'mystic_aura'
  | 'forest_light'
  | 'night_stars'
  | 'ink_clouds'
  | 'cyber_neon'
  | 'warm_studio'
  | 'crimson_mist';

export interface CharacterVisualTraits {
  gender: Gender;
  ageGroup: AgeGroup;
  artStyle: ArtStyle;
  skinTone: string;
  skinToneName: string;
  faceShape: FaceShape;
  hairStyle: HairStyle;
  bangsStyle: BangsStyle;
  hairColor: string;
  hairColorName: string;
  hairHighlightColor?: string;
  eyeShape: EyeShape;
  eyeColor: string;
  eyeColorName: string;
  eyeColorSecondary?: string;
  expression: Expression;
  facialMarks: FacialMark[];
  fantasyFeatures: FantasyFeature[];
  accessories: Accessory[];
  outfitStyle: OutfitStyle;
  outfitPrimaryColor: string;
  outfitPrimaryColorName: string;
  outfitAccentColor: string;
  outfitAccentColorName: string;
  propItem: PropItem;
  atmosphere: Atmosphere;
  seed: number;
  extractedKeywords: string[];
}

export interface CharacterProfile {
  id: string;
  workId: string | null;
  name: string;
  role: string;
  ageText: string;
  description: string;
  traits: CharacterVisualTraits;
  personality: string[];
  backstory: string;
  portraitMode: 'studio' | 'ai' | 'upload';
  aiImageUrl?: string;
  aiPrompt?: string;
  createdAt: string;
  updatedAt: string;
}

export type AIProvider = 'none' | 'gemini' | 'openai' | 'huggingface' | 'pollinations' | 'custom_sd';
export type EditorTheme = 'paper' | 'sepia' | 'night';
export type EditorFont = 'serif' | 'sans';

export interface AppSettings {
  aiProvider: AIProvider;
  geminiApiKey?: string;
  geminiModel?: string;
  openaiApiKey?: string;
  huggingfaceToken?: string;
  customSdUrl?: string;
  editorTheme: EditorTheme;
  editorFont: EditorFont;
  editorFontSize: number;
  editorLineHeight: number;
}

export interface StudioDatabase {
  works: Work[];
  characters: CharacterProfile[];
  settings: AppSettings;
}
