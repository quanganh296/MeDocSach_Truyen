import type {
  Accessory,
  AgeGroup,
  ArtStyle,
  Atmosphere,
  BangsStyle,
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

export const GENDER_LABELS: Record<Gender, string> = {
  female: 'Nữ',
  male: 'Nam',
  androgynous: 'Trung tính / Phi giới tính',
};

export const AGE_LABELS: Record<AgeGroup, string> = {
  child: 'Thiếu nhi',
  teen: 'Thiếu niên',
  young_adult: 'Thanh niên',
  adult: 'Trưởng thành',
  elder: 'Cao niên',
};

export const ART_STYLE_LABELS: Record<ArtStyle, string> = {
  anime: 'Anime',
  manga: 'Manga (Đen trắng)',
  animation_2d: 'Hoạt hình 2D',
  style_3d: '3D Render',
  stickman: 'Người que',
  chibi: 'Chibi dễ thương',
  pixel_art: 'Pixel Art RPG',
  ink_wash: 'Cổ trang Thủy mặc',
  fantasy_oil: 'Sơn dầu Kỳ ảo',
};

export const ART_STYLE_META: Array<{
  id: ArtStyle;
  name: string;
  tagline: string;
  badge: string;
  swatch: string;
}> = [
  {
    id: 'stickman',
    name: 'Người que',
    tagline: 'Phác thảo giấy kẻ ô, toàn thân năng động',
    badge: 'Tối giản',
    swatch: 'from-stone-100 to-stone-200 text-stone-800',
  },
  {
    id: 'animation_2d',
    name: 'Hoạt hình 2D',
    tagline: 'Viền đậm hoạt họa, màu tươi cel-shading',
    badge: '2D Cartoon',
    swatch: 'from-sky-400 to-amber-300 text-stone-900',
  },
  {
    id: 'manga',
    name: 'Manga',
    tagline: 'Mực đen trắng, chấm screentone & tia tốc độ',
    badge: 'B&W Ink',
    swatch: 'from-zinc-900 to-zinc-600 text-white',
  },
  {
    id: 'anime',
    name: 'Anime',
    tagline: 'Light Novel sắc nét, mắt lấp lánh, ánh tóc',
    badge: 'Anime',
    swatch: 'from-indigo-500 to-pink-400 text-white',
  },
  {
    id: 'style_3d',
    name: '3D Render',
    tagline: 'Khối cầu mềm, không viền đen, ánh sáng rim 3D',
    badge: 'CGI 3D',
    swatch: 'from-cyan-500 to-violet-600 text-white',
  },
  {
    id: 'chibi',
    name: 'Chibi',
    tagline: 'Đầu tròn mắt to long lanh, phong cách sticker',
    badge: 'Kawaii',
    swatch: 'from-rose-300 to-amber-200 text-stone-900',
  },
  {
    id: 'pixel_art',
    name: 'Pixel Art',
    tagline: 'Điểm ảnh 16-bit cổ điển phong cách game RPG',
    badge: '16-bit',
    swatch: 'from-emerald-600 to-teal-800 text-white',
  },
  {
    id: 'ink_wash',
    name: 'Thủy mặc',
    tagline: 'Giấy tuyên, mực loang cổ trang & ấn đỏ',
    badge: 'Cổ phong',
    swatch: 'from-stone-400 to-amber-100 text-stone-900',
  },
  {
    id: 'fantasy_oil',
    name: 'Sơn dầu',
    tagline: 'Ánh sáng kịch tính, khung viền giả tưởng',
    badge: 'Painterly',
    swatch: 'from-amber-800 to-stone-900 text-amber-100',
  },
];

export const FACE_SHAPE_LABELS: Record<FaceShape, string> = {
  oval: 'Trái xoan',
  soft: 'Mềm mại',
  sharp: 'Sắc nét / V-line',
  round: 'Tròn bầu bĩnh',
  angular: 'Góc cạnh',
};

export const HAIR_STYLE_LABELS: Record<HairStyle, string> = {
  long_straight: 'Dài suôn mượt',
  long_wavy: 'Dài xoăn gợn sóng',
  medium_layered: 'Ngang vai tỉa tầng',
  short_neat: 'Ngắn gọn gàng',
  bob: 'Tóc Bob ngang cằm',
  high_ponytail: 'Buộc đuôi ngựa cao',
  twin_tails: 'Buộc hai chùm',
  ancient_bun: 'Búi cao cổ trang',
  braid: 'Tết bím dài',
  spiky: 'Tóc dựng cá tính',
  messy: 'Tóc rối phóng khoáng',
  bald: 'Trọc đầu',
};

export const BANGS_LABELS: Record<BangsStyle, string> = {
  side_swept: 'Mái chéo',
  wispy: 'Mái thưa',
  full: 'Mái bằng',
  curtain: 'Mái rẽ đôi',
  slick_back: 'Vuốt ngược',
  none: 'Không mái',
};

export const EYE_SHAPE_LABELS: Record<EyeShape, string> = {
  almond: 'Hạnh nhân hài hòa',
  round: 'To tròn long lanh',
  sharp_phoenix: 'Mắt phượng sắc lạnh',
  gentle_droop: 'Mắt dịu / Đượm buồn',
  narrow: 'Mắt hẹp thâm sâu',
};

export const EXPRESSION_LABELS: Record<Expression, string> = {
  neutral: 'Điềm tĩnh',
  gentle_smile: 'Mỉm cười dịu dàng',
  cold: 'Lạnh lùng',
  smirk: 'Nhếch mép kiêu ngạo',
  melancholy: 'U buồn trầm tư',
  fierce: 'Sắc bén / Quyết liệt',
  cheerful: 'Vui vẻ rạng rỡ',
  mysterious: 'Bí ẩn khó đoán',
  shy: 'E thẹn nhút nhát',
};

export const FACIAL_MARK_LABELS: Record<FacialMark, string> = {
  scar_eye: 'Vết sẹo qua mắt',
  scar_cheek: 'Vết sẹo trên má',
  freckles: 'Tàn nhang',
  beauty_mark: 'Nốt ruồi lệ',
  blush: 'Má ửng hồng',
  beard_stubble: 'Râu lún phún',
  beard_full: 'Râu quai nón',
  beard_long: 'Râu dài tiên phong',
  face_tattoo: 'Ấn ký / Hình xăm mặt',
  eyepatch: 'Bịt mắt',
  half_mask: 'Mặt nạ nửa mặt',
};

export const FANTASY_FEATURE_LABELS: Record<FantasyFeature, string> = {
  elf_ears: 'Tai nhọn tinh linh',
  demon_horns: 'Sừng ác quỷ',
  dragon_horns: 'Sừng rồng',
  fox_ears: 'Tai cáo hồ ly',
  cat_ears: 'Tai mèo',
  halo: 'Vòng hào quang',
  wings_dark: 'Đôi cánh đen',
  wings_light: 'Đôi cánh trắng',
};

export const ACCESSORY_LABELS: Record<Accessory, string> = {
  glasses_round: 'Kính gọng tròn',
  glasses_rect: 'Kính gọng vuông',
  monocle: 'Kính một mắt',
  earrings_drop: 'Khuyên tai dài',
  earrings_stud: 'Khuyên tai nụ',
  necklace: 'Dây chuyền / Mặt dây',
  hairpin: 'Trâm cài tóc',
  crown: 'Vương miện',
  headband: 'Băng trán',
  scarf: 'Khăn choàng cổ',
  hat_witch: 'Mũ phù thủy',
  hat_bamboo: 'Nón tre / Đấu lạp',
};

export const OUTFIT_LABELS: Record<OutfitStyle, string> = {
  ancient_robe: 'Cổ trang / Hán phục',
  ao_dai: 'Áo dài truyền thống',
  fantasy_armor: 'Chiến giáp hiệp sĩ',
  mage_cloak: 'Áo choàng pháp sư',
  noble_coat: 'Lễ phục quý tộc',
  modern_suit: 'Áo vest / Âu phục',
  modern_casual: 'Hiện đại thường ngày',
  hoodie: 'Áo Hoodie năng động',
  school_uniform: 'Đồng phục học đường',
  evening_dress: 'Váy dạ hội',
  cyberpunk_jacket: 'Áo khoác Cyberpunk',
  leather_jacket: 'Áo khoác da',
};

export const PROP_LABELS: Record<PropItem, string> = {
  none: 'Không có',
  sword: 'Thanh kiếm',
  staff: 'Quyền trượng phép',
  book: 'Cuốn sách cổ',
  fan: 'Quạt xếp',
  flower: 'Đóa hoa',
  lantern: 'Đèn lồng phát sáng',
  dagger: 'Dao găm',
  violin: 'Đàn vĩ cầm',
  gun_scifi: 'Súng năng lượng',
};

export const ATMOSPHERE_LABELS: Record<Atmosphere, string> = {
  warm_studio: 'Ánh sáng ấm áp',
  moonlight: 'Đêm ánh trăng',
  sakura: 'Hoa anh đào rơi',
  fire_embers: 'Tàn lửa hỏa diễm',
  snow: 'Tuyết rơi mùa đông',
  lightning: 'Sấm sét lôi điện',
  mystic_aura: 'Hào quang ma pháp',
  forest_light: 'Ánh nắng rừng sâu',
  night_stars: 'Bầu trời ngân hà',
  ink_clouds: 'Mây sơn thủy mặc',
  cyber_neon: 'Đêm phố Cyberpunk',
  crimson_mist: 'Sương đỏ huyền bí',
};

