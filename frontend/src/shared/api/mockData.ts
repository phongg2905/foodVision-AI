import {
  Ingredient,
  RecipeDetail,
  RecipeSummary,
} from './types';

/**
 * Danh mục 5 gia vị sẵn có trong bếp (category = 'pantry') đồng bộ 1-1 với backend/app/core/seed_fixtures.py & supabase/seed.sql:
 * Muối, Nước mắm, Dầu ăn, Đường, Tiêu xay (BR-04 & ADR-008).
 */
export const MOCK_PANTRY_INGREDIENTS: Ingredient[] = [
  {
    "id": "11111111-1111-4111-8111-111111111106",
    "slug": "muoi",
    "name_vi": "Muối",
    "category": "pantry",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111107",
    "slug": "nuoc-mam",
    "name_vi": "Nước mắm",
    "category": "pantry",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111108",
    "slug": "dau-an",
    "name_vi": "Dầu ăn",
    "category": "pantry",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111109",
    "slug": "duong",
    "name_vi": "Đường",
    "category": "pantry",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111110",
    "slug": "tieu-xay",
    "name_vi": "Tiêu xay",
    "category": "pantry",
    "is_active": true
  }
];

/**
 * Danh mục 48 nguyên liệu chính chuẩn (category != 'pantry', bao gồm Cua đồng) đồng bộ 1-1 UUID & slug với Backend.
 */
export const MOCK_MAIN_INGREDIENTS: Ingredient[] = [
  {
    "id": "11111111-1111-4111-8111-111111111101",
    "slug": "ca-chua",
    "name_vi": "Cà chua",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111102",
    "slug": "trung-ga",
    "name_vi": "Trứng gà",
    "category": "protein",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111103",
    "slug": "dau-hu",
    "name_vi": "Đậu hũ",
    "category": "protein",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111104",
    "slug": "thit-ba-chi",
    "name_vi": "Thịt ba chỉ",
    "category": "protein",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111105",
    "slug": "hanh-la",
    "name_vi": "Hành lá",
    "category": "spice",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111202",
    "slug": "khoai-tay",
    "name_vi": "Khoai tây",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111203",
    "slug": "ca-rot",
    "name_vi": "Cà rốt",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111204",
    "slug": "hanh-tay",
    "name_vi": "Hành tây",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111205",
    "slug": "toi",
    "name_vi": "Tỏi",
    "category": "spice",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111206",
    "slug": "ot",
    "name_vi": "Ớt",
    "category": "spice",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111207",
    "slug": "dua-leo",
    "name_vi": "Dưa leo",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111208",
    "slug": "bap-cai",
    "name_vi": "Bắp cải",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111209",
    "slug": "bong-cai-xanh",
    "name_vi": "Bông cải xanh",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111210",
    "slug": "nam",
    "name_vi": "Nấm",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111212",
    "slug": "thit-ga-song",
    "name_vi": "Thịt gà sống",
    "category": "protein",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111213",
    "slug": "thit-heo-song",
    "name_vi": "Thịt heo sống",
    "category": "protein",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111214",
    "slug": "tom",
    "name_vi": "Tôm tươi",
    "category": "seafood",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111215",
    "slug": "ca-nguyen-con",
    "name_vi": "Cá nguyên con",
    "category": "seafood",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111216",
    "slug": "gung",
    "name_vi": "Gừng",
    "category": "spice",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111218",
    "slug": "ot-chuong",
    "name_vi": "Ớt chuông",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111219",
    "slug": "bap-ngot",
    "name_vi": "Bắp ngọt",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111301",
    "slug": "thit-bo",
    "name_vi": "Thịt bò",
    "category": "protein",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111302",
    "slug": "mi-y",
    "name_vi": "Mì Ý",
    "category": "other",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111303",
    "slug": "bo-lat",
    "name_vi": "Bơ lạt",
    "category": "other",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111304",
    "slug": "pho-mai-cheddar",
    "name_vi": "Phô mai Cheddar",
    "category": "other",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111305",
    "slug": "banh-mi-burger",
    "name_vi": "Vỏ bánh Burger",
    "category": "other",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111306",
    "slug": "xa-lach",
    "name_vi": "Rau xà lách",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111307",
    "slug": "sa",
    "name_vi": "Sả",
    "category": "spice",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111308",
    "slug": "nghe",
    "name_vi": "Nghệ tươi",
    "category": "spice",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111309",
    "slug": "la-chanh",
    "name_vi": "Lá chanh",
    "category": "spice",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111310",
    "slug": "hanh-tim",
    "name_vi": "Hành tím",
    "category": "spice",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111311",
    "slug": "chanh",
    "name_vi": "Chanh tươi",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111312",
    "slug": "rau-muong",
    "name_vi": "Rau muống",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111313",
    "slug": "cai-thia",
    "name_vi": "Cải thìa",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111314",
    "slug": "bi-do",
    "name_vi": "Bí đỏ",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111315",
    "slug": "muc-tuoi",
    "name_vi": "Mực tươi",
    "category": "seafood",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111316",
    "slug": "cua-dong",
    "name_vi": "Cua đồng",
    "category": "seafood",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111317",
    "slug": "rau-day",
    "name_vi": "Rau đay",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111318",
    "slug": "mong-toi",
    "name_vi": "Rau mồng tơi",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111319",
    "slug": "bun-tuoi",
    "name_vi": "Bún tươi",
    "category": "other",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111320",
    "slug": "me-chua",
    "name_vi": "Me chua",
    "category": "spice",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111321",
    "slug": "suon-heo",
    "name_vi": "Sườn heo",
    "category": "protein",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111322",
    "slug": "dau-que",
    "name_vi": "Đậu que",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111323",
    "slug": "bi-dao",
    "name_vi": "Bí đao",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111324",
    "slug": "ca-tim",
    "name_vi": "Cà tím",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111325",
    "slug": "gia-do",
    "name_vi": "Giá đỗ",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111326",
    "slug": "muop-huong",
    "name_vi": "Mướp hương",
    "category": "vegetable",
    "is_active": true
  },
  {
    "id": "11111111-1111-4111-8111-111111111327",
    "slug": "dau-phong",
    "name_vi": "Đậu phộng",
    "category": "protein",
    "is_active": true
  }
];

export const MOCK_ALL_INGREDIENTS: Ingredient[] = [
  ...MOCK_MAIN_INGREDIENTS,
  ...MOCK_PANTRY_INGREDIENTS,
];

/**
 * Danh mục 45 công thức đã kiểm duyệt (VN / EU / US, gồm 3 món Cua đồng) đồng bộ 1-1 với Backend.
 */
export const MOCK_RECIPES: RecipeSummary[] = [
  {
    "id": "22222222-2222-4222-8222-222222222201",
    "slug": "dau-hu-sot-ca-chua",
    "name_vi": "Đậu hũ sốt cà chua",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 20,
    "total_minutes": 30,
    "cover_image_url": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222202",
    "slug": "canh-ca-chua-trung",
    "name_vi": "Canh cà chua trứng",
    "cuisine_code": "VN",
    "prep_minutes": 5,
    "cook_minutes": 10,
    "total_minutes": 15,
    "cover_image_url": "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222203",
    "slug": "thit-kho-trung",
    "name_vi": "Thịt kho trứng",
    "cuisine_code": "VN",
    "prep_minutes": 15,
    "cook_minutes": 45,
    "total_minutes": 60,
    "cover_image_url": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222204",
    "slug": "trung-xao-ca-chua",
    "name_vi": "Trứng xào cà chua",
    "cuisine_code": "VN",
    "prep_minutes": 5,
    "cook_minutes": 10,
    "total_minutes": 15,
    "cover_image_url": "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222205",
    "slug": "mi-y-sot-ca-chua-thit-bam",
    "name_vi": "Mì Ý sốt cà chua thịt băm",
    "cuisine_code": "EU",
    "prep_minutes": 10,
    "cook_minutes": 20,
    "total_minutes": 30,
    "cover_image_url": "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222206",
    "slug": "bong-cai-xanh-nam-ap-chao-bo-toi",
    "name_vi": "Bông cải xanh và nấm áp chảo bơ tỏi",
    "cuisine_code": "EU",
    "prep_minutes": 6,
    "cook_minutes": 8,
    "total_minutes": 14,
    "cover_image_url": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222207",
    "slug": "burger-bo-pho-mai-kieu-my",
    "name_vi": "Burger bò phô mai kiểu Mỹ",
    "cuisine_code": "US",
    "prep_minutes": 10,
    "cook_minutes": 12,
    "total_minutes": 22,
    "cover_image_url": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222208",
    "slug": "bap-ngot-khoai-tay-dut-lo-bo-toi",
    "name_vi": "Bắp ngọt và khoai tây đút lò bơ tỏi",
    "cuisine_code": "US",
    "prep_minutes": 10,
    "cook_minutes": 25,
    "total_minutes": 35,
    "cover_image_url": "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222209",
    "slug": "ga-hap-sa",
    "name_vi": "Gà hấp sả",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 20,
    "total_minutes": 30,
    "cover_image_url": "https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222210",
    "slug": "ga-kho-sa-nghe",
    "name_vi": "Gà kho sả nghệ",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 25,
    "total_minutes": 35,
    "cover_image_url": "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222211",
    "slug": "ga-xao-sa-ot",
    "name_vi": "Gà xào sả ớt",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 12,
    "total_minutes": 22,
    "cover_image_url": "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222212",
    "slug": "tom-rang-hanh-toi",
    "name_vi": "Tôm rang hành tỏi",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 10,
    "total_minutes": 18,
    "cover_image_url": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222213",
    "slug": "ca-kho-gung",
    "name_vi": "Cá kho gừng",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 30,
    "total_minutes": 40,
    "cover_image_url": "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222214",
    "slug": "thit-heo-ham-khoai-tay-ca-rot",
    "name_vi": "Thịt heo hầm khoai tây cà rốt",
    "cuisine_code": "VN",
    "prep_minutes": 15,
    "cook_minutes": 30,
    "total_minutes": 45,
    "cover_image_url": "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222215",
    "slug": "bo-xao-bong-cai-xanh-nam",
    "name_vi": "Thịt bò xào bông cải xanh nấm",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 10,
    "total_minutes": 18,
    "cover_image_url": "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222216",
    "slug": "bap-cai-xao-nam-toi",
    "name_vi": "Bắp cải xào nấm tỏi",
    "cuisine_code": "VN",
    "prep_minutes": 6,
    "cook_minutes": 8,
    "total_minutes": 14,
    "cover_image_url": "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222217",
    "slug": "dua-leo-tron-toi-ot",
    "name_vi": "Dưa leo trộn tỏi ớt",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 0,
    "total_minutes": 10,
    "cover_image_url": "https://images.unsplash.com/photo-1495195134817-aeb325a55b65?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222218",
    "slug": "bo-xao-ot-chuong-hanh-tay",
    "name_vi": "Thịt bò xào ớt chuông hành tây kiểu Âu",
    "cuisine_code": "EU",
    "prep_minutes": 8,
    "cook_minutes": 12,
    "total_minutes": 20,
    "cover_image_url": "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222219",
    "slug": "bap-ngot-ap-chao-bo-toi-kieu-my",
    "name_vi": "Bắp ngọt áp chảo bơ tỏi kiểu Mỹ",
    "cuisine_code": "US",
    "prep_minutes": 5,
    "cook_minutes": 10,
    "total_minutes": 15,
    "cover_image_url": "https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222220",
    "slug": "rau-muong-xao-toi",
    "name_vi": "Rau muống xào tỏi",
    "cuisine_code": "VN",
    "prep_minutes": 5,
    "cook_minutes": 7,
    "total_minutes": 12,
    "cover_image_url": "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222221",
    "slug": "ca-chua-nhoi-thit-sot-trung",
    "name_vi": "Cà chua nhồi thịt sốt trứng",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 15,
    "total_minutes": 25,
    "cover_image_url": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222222",
    "slug": "canh-cua-rau-day-mong-toi",
    "name_vi": "Canh cua rau đay mồng tơi",
    "cuisine_code": "VN",
    "prep_minutes": 15,
    "cook_minutes": 10,
    "total_minutes": 25,
    "cover_image_url": "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222223",
    "slug": "bun-rieu-cua-dong-dau-hu",
    "name_vi": "Bún riêu cua đồng đậu hũ",
    "cuisine_code": "VN",
    "prep_minutes": 15,
    "cook_minutes": 20,
    "total_minutes": 35,
    "cover_image_url": "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222224",
    "slug": "cua-dong-rang-me-toi-ot",
    "name_vi": "Cua đồng rang me tỏi ớt",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 12,
    "total_minutes": 22,
    "cover_image_url": "https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222225",
    "slug": "dau-hu-chien-sa-ot",
    "name_vi": "Đậu hũ chiên sả ớt",
    "cuisine_code": "VN",
    "prep_minutes": 5,
    "cook_minutes": 10,
    "total_minutes": 15,
    "cover_image_url": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222226",
    "slug": "canh-dau-hu-nam-ca-chua",
    "name_vi": "Canh đậu hũ nấm cà chua",
    "cuisine_code": "VN",
    "prep_minutes": 6,
    "cook_minutes": 10,
    "total_minutes": 16,
    "cover_image_url": "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222227",
    "slug": "dau-hu-nhoi-thit-sot-ca",
    "name_vi": "Đậu hũ nhồi thịt sốt cà chua",
    "cuisine_code": "VN",
    "prep_minutes": 12,
    "cook_minutes": 18,
    "total_minutes": 30,
    "cover_image_url": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222228",
    "slug": "canh-bi-dao-nau-tom",
    "name_vi": "Canh bí đao nấu tôm tươi",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 10,
    "total_minutes": 18,
    "cover_image_url": "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222229",
    "slug": "tom-xao-bong-cai-xanh-ca-rot",
    "name_vi": "Tôm xào bông cải xanh cà rốt",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 8,
    "total_minutes": 16,
    "cover_image_url": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222230",
    "slug": "tom-hap-sa-gung",
    "name_vi": "Tôm hấp sả gừng",
    "cuisine_code": "VN",
    "prep_minutes": 6,
    "cook_minutes": 8,
    "total_minutes": 14,
    "cover_image_url": "https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222231",
    "slug": "canh-chua-ca-ca-chua",
    "name_vi": "Canh chua cá nấu me cà chua",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 15,
    "total_minutes": 25,
    "cover_image_url": "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222232",
    "slug": "ca-hap-gung-hanh-la",
    "name_vi": "Cá hấp gừng hành lá",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 18,
    "total_minutes": 28,
    "cover_image_url": "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222233",
    "slug": "ca-chien-sot-ca-chua",
    "name_vi": "Cá chiên sốt cà chua",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 18,
    "total_minutes": 28,
    "cover_image_url": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222234",
    "slug": "salad-dua-leo-ca-chua-kieu-au",
    "name_vi": "Salad dưa leo cà chua kiểu Âu",
    "cuisine_code": "EU",
    "prep_minutes": 10,
    "cook_minutes": 0,
    "total_minutes": 10,
    "cover_image_url": "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222235",
    "slug": "tom-xao-dua-leo-hanh-tay",
    "name_vi": "Tôm xào dưa leo hành tây",
    "cuisine_code": "VN",
    "prep_minutes": 7,
    "cook_minutes": 7,
    "total_minutes": 14,
    "cover_image_url": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222236",
    "slug": "canh-bap-cai-thit-heo-gung",
    "name_vi": "Canh bắp cải thịt heo gừng",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 12,
    "total_minutes": 20,
    "cover_image_url": "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222237",
    "slug": "bap-cai-cuon-thit-hap",
    "name_vi": "Bắp cải cuộn thịt hấp",
    "cuisine_code": "VN",
    "prep_minutes": 15,
    "cook_minutes": 15,
    "total_minutes": 30,
    "cover_image_url": "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222238",
    "slug": "ga-xao-ot-chuong-hanh-tay",
    "name_vi": "Gà xào ớt chuông hành tây",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 10,
    "total_minutes": 18,
    "cover_image_url": "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222239",
    "slug": "trung-chien-ot-chuong-kieu-my",
    "name_vi": "Trứng chiên ớt chuông hành tây kiểu Mỹ",
    "cuisine_code": "US",
    "prep_minutes": 5,
    "cook_minutes": 7,
    "total_minutes": 12,
    "cover_image_url": "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222240",
    "slug": "canh-suon-heo-bi-do-ca-rot",
    "name_vi": "Canh sườn heo bí đỏ cà rốt",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 35,
    "total_minutes": 45,
    "cover_image_url": "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222241",
    "slug": "ca-rot-xao-dau-que-thit-heo",
    "name_vi": "Cà rốt xào đậu que thịt heo",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 10,
    "total_minutes": 18,
    "cover_image_url": "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222242",
    "slug": "canh-khoai-tay-ca-rot-thit-bam",
    "name_vi": "Canh khoai tây cà rốt thịt băm",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 15,
    "total_minutes": 25,
    "cover_image_url": "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222243",
    "slug": "sup-bap-ngot-thit-ga-trung",
    "name_vi": "Súp bắp ngọt thịt gà trứng",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 12,
    "total_minutes": 20,
    "cover_image_url": "https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222244",
    "slug": "muc-xao-ot-chuong-hanh-tay",
    "name_vi": "Mực tươi xào ớt chuông hành tây",
    "cuisine_code": "VN",
    "prep_minutes": 7,
    "cook_minutes": 8,
    "total_minutes": 15,
    "cover_image_url": "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80"
  },
  {
    "id": "22222222-2222-4222-8222-222222222245",
    "slug": "ca-tim-nuong-mo-hanh-dau-phong",
    "name_vi": "Cà tím nướng mỡ hành đậu phộng",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 20,
    "total_minutes": 28,
    "cover_image_url": "https://images.unsplash.com/photo-1495195134817-aeb325a55b65?auto=format&fit=crop&w=800&q=80"
  }
];

export type MockIngredientRole = 'core' | 'secondary' | 'spice' | 'optional';
export type MockDishRole = 'main' | 'sub';

export interface MockRecipeScoringMeta {
  cookingMethod: string;
  rolesByIngredientId: Record<
    string,
    {
      role: MockIngredientRole;
      dishRole: MockDishRole;
      weight: number;
    }
  >;
}

export const MOCK_RECIPE_SCORING_META: Record<string, MockRecipeScoringMeta> = {
  "22222222-2222-4222-8222-222222222201": {
    "cookingMethod": "braise",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111103": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111101": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222202": {
    "cookingMethod": "boil",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111101": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111102": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222203": {
    "cookingMethod": "braise",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111104": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111102": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222204": {
    "cookingMethod": "stir_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111101": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111102": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222205": {
    "cookingMethod": "simmer",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111302": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111301": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111101": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111204": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222206": {
    "cookingMethod": "pan_sear",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111209": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111210": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111303": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222207": {
    "cookingMethod": "grill",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111301": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111305": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111304": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111101": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111306": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111204": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222208": {
    "cookingMethod": "bake",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111219": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111202": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111303": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222209": {
    "cookingMethod": "steam",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111212": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111307": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111309": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111216": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222210": {
    "cookingMethod": "braise",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111212": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111307": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111308": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111109": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222211": {
    "cookingMethod": "stir_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111212": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111307": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111206": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222212": {
    "cookingMethod": "stir_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111214": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111109": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222213": {
    "cookingMethod": "braise",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111215": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111216": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111206": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111109": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222214": {
    "cookingMethod": "simmer",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111213": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111202": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111203": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111204": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222215": {
    "cookingMethod": "stir_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111301": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111209": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111210": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222216": {
    "cookingMethod": "stir_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111208": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111210": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222217": {
    "cookingMethod": "mix",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111207": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111206": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111311": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111109": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222218": {
    "cookingMethod": "stir_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111301": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111218": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111204": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111303": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222219": {
    "cookingMethod": "pan_sear",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111219": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111303": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222220": {
    "cookingMethod": "stir_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111312": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222221": {
    "cookingMethod": "braise",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111101": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111213": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111102": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222222": {
    "cookingMethod": "boil",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111316": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111317": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111318": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111326": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222223": {
    "cookingMethod": "boil",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111316": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111101": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111103": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111319": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111310": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222224": {
    "cookingMethod": "stir_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111316": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111320": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111206": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111109": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222225": {
    "cookingMethod": "pan_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111103": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111307": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111206": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222226": {
    "cookingMethod": "boil",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111103": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111210": {
        "role": "secondary",
        "dishRole": "main",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111101": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222227": {
    "cookingMethod": "braise",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111103": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111213": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111101": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111310": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222228": {
    "cookingMethod": "boil",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111214": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111323": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111310": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222229": {
    "cookingMethod": "stir_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111214": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111209": {
        "role": "secondary",
        "dishRole": "main",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111203": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222230": {
    "cookingMethod": "steam",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111214": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111307": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111216": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111311": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222231": {
    "cookingMethod": "boil",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111215": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111101": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111320": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111325": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111206": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111109": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222232": {
    "cookingMethod": "steam",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111215": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111216": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111206": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222233": {
    "cookingMethod": "pan_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111215": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111101": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111109": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222234": {
    "cookingMethod": "mix",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111207": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111101": {
        "role": "secondary",
        "dishRole": "main",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111306": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111204": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111311": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222235": {
    "cookingMethod": "stir_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111207": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111214": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111204": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222236": {
    "cookingMethod": "boil",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111208": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111213": {
        "role": "secondary",
        "dishRole": "main",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111216": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222237": {
    "cookingMethod": "steam",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111208": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111213": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111210": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111203": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222238": {
    "cookingMethod": "stir_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111212": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111218": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111204": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222239": {
    "cookingMethod": "pan_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111102": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111218": {
        "role": "secondary",
        "dishRole": "main",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111204": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111303": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222240": {
    "cookingMethod": "simmer",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111321": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111314": {
        "role": "secondary",
        "dishRole": "main",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111203": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222241": {
    "cookingMethod": "stir_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111322": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111203": {
        "role": "secondary",
        "dishRole": "main",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111213": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222242": {
    "cookingMethod": "boil",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111202": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111203": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111213": {
        "role": "secondary",
        "dishRole": "main",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222243": {
    "cookingMethod": "boil",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111219": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111212": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111102": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111203": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111106": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111110": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222244": {
    "cookingMethod": "stir_fry",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111315": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111218": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111204": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111216": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  },
  "22222222-2222-4222-8222-222222222245": {
    "cookingMethod": "bake",
    "rolesByIngredientId": {
      "11111111-1111-4111-8111-111111111324": {
        "role": "core",
        "dishRole": "main",
        "weight": 4.0
      },
      "11111111-1111-4111-8111-111111111105": {
        "role": "secondary",
        "dishRole": "sub",
        "weight": 2.0
      },
      "11111111-1111-4111-8111-111111111327": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111205": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111206": {
        "role": "optional",
        "dishRole": "sub",
        "weight": 0.0
      },
      "11111111-1111-4111-8111-111111111108": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111107": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      },
      "11111111-1111-4111-8111-111111111109": {
        "role": "spice",
        "dishRole": "sub",
        "weight": 1.0
      }
    }
  }
};

export const MOCK_RECIPE_DETAILS: Record<string, RecipeDetail> = {
  "22222222-2222-4222-8222-222222222201": {
    "id": "22222222-2222-4222-8222-222222222201",
    "slug": "dau-hu-sot-ca-chua",
    "name_vi": "Đậu hũ sốt cà chua",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 20,
    "total_minutes": 30,
    "cover_image_url": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
    "description": "Món đậu hũ sốt cà chua thanh đạm, đưa cơm.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111103",
        "name_vi": "Đậu hũ",
        "category": "protein",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "2 bìa",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111101",
        "name_vi": "Cà chua",
        "category": "vegetable",
        "is_required": true,
        "grams": 150.0,
        "display_quantity": "2 quả",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 15.0,
        "display_quantity": "2 nhánh",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 5.0,
        "display_quantity": "1 muỗng cà phê",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 5
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Cắt đậu hũ thành miếng vuông vừa ăn, chiên vàng đều các mặt.",
        "estimated_minutes": 10
      },
      {
        "step_no": 2,
        "instruction": "Băm nhỏ cà chua, xào nhừ với muối rồi cho đậu hũ vào rim 20 phút.",
        "estimated_minutes": 20
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170457/nutrients"
        ],
        "note": "Cà chua cung cấp lycopene và vitamin C tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333301",
          "code": "HIGH_PROTEIN_PLANT",
          "name_vi": "Giàu đạm thực vật",
          "description": "Cung cấp protein thực vật lành mạnh từ họ đậu.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/172475/nutrients"
        ],
        "note": "Đậu hũ giàu đạm thực vật và canxi."
      }
    ],
    "usda_nutrition": {
      "kcal": 316.4,
      "protein_g": 17.75,
      "fat_g": 24.89,
      "carb_g": 10.68,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/172475/nutrients",
        "https://fdc.nal.usda.gov/food-details/170457/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/dau-hu-sot-ca-chua",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222202": {
    "id": "22222222-2222-4222-8222-222222222202",
    "slug": "canh-ca-chua-trung",
    "name_vi": "Canh cà chua trứng",
    "cuisine_code": "VN",
    "prep_minutes": 5,
    "cook_minutes": 10,
    "total_minutes": 15,
    "cover_image_url": "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80",
    "description": "Canh trứng cà chua thanh mát nấu nhanh trong 15 phút.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111101",
        "name_vi": "Cà chua",
        "category": "vegetable",
        "is_required": true,
        "grams": 150.0,
        "display_quantity": "2 quả",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111102",
        "name_vi": "Trứng gà",
        "category": "protein",
        "is_required": true,
        "grams": 100.0,
        "display_quantity": "2 quả",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 5.0,
        "display_quantity": "1 muỗng cà phê",
        "sort_order": 3
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Xào cà chua với chút muối rồi thêm 500ml nước đun sôi.",
        "estimated_minutes": 5
      },
      {
        "step_no": 2,
        "instruction": "Đánh tan trứng gà, đổ từ từ vào nồi nước sôi và khuấy nhẹ tạo vân mây.",
        "estimated_minutes": 5
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170457/nutrients"
        ],
        "note": "Cà chua cung cấp lycopene và vitamin C tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Muối ăn cung cấp natri điện giải (khuyến nghị dùng vừa phải)."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171287/nutrients"
        ],
        "note": "Trứng gà cung cấp protein hoàn chỉnh và choline."
      }
    ],
    "usda_nutrition": {
      "kcal": 171.0,
      "protein_g": 13.88,
      "fat_g": 9.81,
      "carb_g": 6.55,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/170457/nutrients",
        "https://fdc.nal.usda.gov/food-details/171287/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": null,
    "source_url": null,
    "content_license": null
  },
  "22222222-2222-4222-8222-222222222203": {
    "id": "22222222-2222-4222-8222-222222222203",
    "slug": "thit-kho-trung",
    "name_vi": "Thịt kho trứng",
    "cuisine_code": "VN",
    "prep_minutes": 15,
    "cook_minutes": 45,
    "total_minutes": 60,
    "cover_image_url": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
    "description": "Thịt ba chỉ kho trứng gà đậm đà truyền thống.",
    "country_code": "VN",
    "base_servings": 4,
    "servings": 4,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111104",
        "name_vi": "Thịt ba chỉ",
        "category": "protein",
        "is_required": true,
        "grams": 300.0,
        "display_quantity": "300g",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111102",
        "name_vi": "Trứng gà",
        "category": "protein",
        "is_required": true,
        "grams": 150.0,
        "display_quantity": "3 quả",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 30.0,
        "display_quantity": "2 muỗng canh",
        "sort_order": 3
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Ướp thịt ba chỉ với nước mắm trong 15 phút.",
        "estimated_minutes": 15
      },
      {
        "step_no": 2,
        "instruction": "Kho thịt và trứng đã luộc trên lửa nhỏ trong 45 phút đến khi mềm.",
        "estimated_minutes": 45
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/167814/nutrients",
          "https://fdc.nal.usda.gov/food-details/171287/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Thịt ba chỉ cung cấp đạm động vật và năng lượng chất béo."
      }
    ],
    "usda_nutrition": {
      "kcal": 1780.5,
      "protein_g": 48.38,
      "fat_g": 173.3,
      "carb_g": 2.17,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/167814/nutrients",
        "https://fdc.nal.usda.gov/food-details/171287/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": null,
    "source_url": null,
    "content_license": null
  },
  "22222222-2222-4222-8222-222222222204": {
    "id": "22222222-2222-4222-8222-222222222204",
    "slug": "trung-xao-ca-chua",
    "name_vi": "Trứng xào cà chua",
    "cuisine_code": "VN",
    "prep_minutes": 5,
    "cook_minutes": 10,
    "total_minutes": 15,
    "cover_image_url": "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80",
    "description": "Trứng gà xào cà chua mềm mọng hoàn thành trong 15 phút.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111101",
        "name_vi": "Cà chua",
        "category": "vegetable",
        "is_required": true,
        "grams": 150.0,
        "display_quantity": "2 quả",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111102",
        "name_vi": "Trứng gà",
        "category": "protein",
        "is_required": true,
        "grams": 100.0,
        "display_quantity": "2 quả",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 15.0,
        "display_quantity": "2 nhánh",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 5
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Phi thơm hành, xào chín mềm cà chua với chút nước mắm.",
        "estimated_minutes": 5
      },
      {
        "step_no": 2,
        "instruction": "Đổ trứng gà đã đánh tan vào đảo đều trên lửa vừa rồi rắc hành lá.",
        "estimated_minutes": 10
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170457/nutrients"
        ],
        "note": "Cà chua cung cấp lycopene và vitamin C tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171287/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Trứng gà cung cấp protein hoàn chỉnh và choline."
      }
    ],
    "usda_nutrition": {
      "kcal": 311.9,
      "protein_g": 14.66,
      "fat_g": 24.84,
      "carb_g": 8.02,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/170457/nutrients",
        "https://fdc.nal.usda.gov/food-details/171287/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": null,
    "source_url": null,
    "content_license": null
  },
  "22222222-2222-4222-8222-222222222205": {
    "id": "22222222-2222-4222-8222-222222222205",
    "slug": "mi-y-sot-ca-chua-thit-bam",
    "name_vi": "Mì Ý sốt cà chua thịt băm",
    "cuisine_code": "EU",
    "prep_minutes": 10,
    "cook_minutes": 20,
    "total_minutes": 30,
    "cover_image_url": "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80",
    "description": "Mì Spaghetti kiểu Âu nấu sốt cà chua, hành tây, tỏi và thịt bò băm.",
    "country_code": "IT",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111302",
        "name_vi": "Mì Ý",
        "category": "other",
        "is_required": true,
        "grams": 160.0,
        "display_quantity": "160 g mì khô",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111301",
        "name_vi": "Thịt bò",
        "category": "protein",
        "is_required": true,
        "grams": 150.0,
        "display_quantity": "150 g băm",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111101",
        "name_vi": "Cà chua",
        "category": "vegetable",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "3 quả chín",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111204",
        "name_vi": "Hành tây",
        "category": "vegetable",
        "is_required": true,
        "grams": 50.0,
        "display_quantity": "1/2 củ",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": false,
        "grams": 10.0,
        "display_quantity": "2 tép",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 muỗng cà phê",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 4.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 7
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 8
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Luộc mì Ý trong nước sôi có pha chút muối khoảng 9 phút cho chín dẻo rồi để ráo.",
        "estimated_minutes": 10
      },
      {
        "step_no": 2,
        "instruction": "Phi thơm hành tây và tỏi băm với dầu ăn, cho thịt bò băm vào đảo tơi đến khi chín săn.",
        "estimated_minutes": 8
      },
      {
        "step_no": 3,
        "instruction": "Thêm cà chua băm nhuyễn, muối và hạt tiêu vào đun sánh 10 phút rồi trộn đều cùng mì Ý.",
        "estimated_minutes": 12
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170457/nutrients",
          "https://fdc.nal.usda.gov/food-details/170000/nutrients",
          "https://fdc.nal.usda.gov/food-details/169230/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Cà chua cung cấp lycopene và vitamin C tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169736/nutrients",
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Mì Ý cung cấp năng lượng tinh bột cho bữa chính."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Muối ăn cung cấp natri điện giải (khuyến nghị dùng vừa phải)."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/174032/nutrients"
        ],
        "note": "Thịt bò cung cấp đạm động vật, sắt heme và kẽm."
      }
    ],
    "usda_nutrition": {
      "kcal": 1083.42,
      "protein_g": 52.52,
      "fat_g": 35.48,
      "carb_g": 136.51,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/169736/nutrients",
        "https://fdc.nal.usda.gov/food-details/174032/nutrients",
        "https://fdc.nal.usda.gov/food-details/170457/nutrients",
        "https://fdc.nal.usda.gov/food-details/170000/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/mi-y-sot-ca-chua-thit-bam",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222206": {
    "id": "22222222-2222-4222-8222-222222222206",
    "slug": "bong-cai-xanh-nam-ap-chao-bo-toi",
    "name_vi": "Bông cải xanh và nấm áp chảo bơ tỏi",
    "cuisine_code": "EU",
    "prep_minutes": 6,
    "cook_minutes": 8,
    "total_minutes": 14,
    "cover_image_url": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",
    "description": "Món rau củ kiểu Âu nhanh gọn 14 phút giữ trọn độ giòn ngọt tự nhiên.",
    "country_code": "FR",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111209",
        "name_vi": "Bông cải xanh",
        "category": "vegetable",
        "is_required": true,
        "grams": 180.0,
        "display_quantity": "1 bông vừa",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111210",
        "name_vi": "Nấm",
        "category": "vegetable",
        "is_required": true,
        "grams": 120.0,
        "display_quantity": "120 g nấm tươi",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111303",
        "name_vi": "Bơ lạt",
        "category": "other",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 tép",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 3.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/3 muỗng cà phê",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Rửa sạch bông cải xanh và nấm tươi, cắt miếng vừa ăn và để thật ráo nước.",
        "estimated_minutes": 6
      },
      {
        "step_no": 2,
        "instruction": "Đun chảy bơ lạt cùng tỏi băm, cho nấm và bông cải xanh vào áp chảo lửa vừa với muối tiêu đến khi chín kỹ.",
        "estimated_minutes": 8
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169230/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Tỏi chứa allicin và hợp chất lưu huỳnh có lợi cho miễn dịch."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/173430/nutrients"
        ],
        "note": "Bơ lạt cung cấp năng lượng cô đặc và vitamin A hòa tan chất béo."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170379/nutrients",
          "https://fdc.nal.usda.gov/food-details/169251/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Bông cải xanh giàu chất xơ, vitamin C và vitamin K."
      }
    ],
    "usda_nutrition": {
      "kcal": 215.07,
      "protein_g": 9.76,
      "fat_g": 13.36,
      "carb_g": 20.46,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/170379/nutrients",
        "https://fdc.nal.usda.gov/food-details/169251/nutrients",
        "https://fdc.nal.usda.gov/food-details/173430/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/bong-cai-xanh-nam-ap-chao-bo-toi",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222207": {
    "id": "22222222-2222-4222-8222-222222222207",
    "slug": "burger-bo-pho-mai-kieu-my",
    "name_vi": "Burger bò phô mai kiểu Mỹ",
    "cuisine_code": "US",
    "prep_minutes": 10,
    "cook_minutes": 12,
    "total_minutes": 22,
    "cover_image_url": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
    "description": "Bánh burger nhân thịt bò áp chảo phủ phô mai Cheddar, cà chua và xà lách.",
    "country_code": "US",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111301",
        "name_vi": "Thịt bò",
        "category": "protein",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "2 viên thịt bò xay",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111305",
        "name_vi": "Vỏ bánh Burger",
        "category": "other",
        "is_required": true,
        "grams": 120.0,
        "display_quantity": "2 vỏ bánh",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111304",
        "name_vi": "Phô mai Cheddar",
        "category": "other",
        "is_required": true,
        "grams": 40.0,
        "display_quantity": "2 lát",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111101",
        "name_vi": "Cà chua",
        "category": "vegetable",
        "is_required": true,
        "grams": 60.0,
        "display_quantity": "4 lát tròn",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111306",
        "name_vi": "Rau xà lách",
        "category": "vegetable",
        "is_required": true,
        "grams": 40.0,
        "display_quantity": "4 lá tươi",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111204",
        "name_vi": "Hành tây",
        "category": "vegetable",
        "is_required": false,
        "grams": 30.0,
        "display_quantity": "3 khoanh mỏng",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 5.0,
        "display_quantity": "1 muỗng cà phê",
        "sort_order": 7
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 3.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 8
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 9
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Ướp nhẹ thịt bò xay với muối và hạt tiêu, nắn thành 2 viên dẹt đều nhau; rửa sạch xà lách, cắt lát cà chua và hành tây.",
        "estimated_minutes": 10
      },
      {
        "step_no": 2,
        "instruction": "Áp chảo viên thịt bò chín kỹ hai mặt, đặt lát phô mai Cheddar lên mặt thịt nóng cho chảy nhẹ rồi kẹp vào vỏ bánh Burger đã áp chảo cùng rau.",
        "estimated_minutes": 12
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170457/nutrients",
          "https://fdc.nal.usda.gov/food-details/170000/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Cà chua cung cấp lycopene và vitamin C tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/172684/nutrients",
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Vỏ bánh Burger cung cấp năng lượng tinh bột cho bữa ăn."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169248/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Xà lách bổ sung chất xơ và vitamin A."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/174032/nutrients",
          "https://fdc.nal.usda.gov/food-details/173414/nutrients"
        ],
        "note": "Thịt bò cung cấp đạm động vật, sắt heme và kẽm."
      }
    ],
    "usda_nutrition": {
      "kcal": 1008.02,
      "protein_g": 60.85,
      "fat_g": 53.69,
      "carb_g": 68.32,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/174032/nutrients",
        "https://fdc.nal.usda.gov/food-details/172684/nutrients",
        "https://fdc.nal.usda.gov/food-details/173414/nutrients",
        "https://fdc.nal.usda.gov/food-details/170457/nutrients",
        "https://fdc.nal.usda.gov/food-details/169248/nutrients",
        "https://fdc.nal.usda.gov/food-details/170000/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/burger-bo-pho-mai-kieu-my",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222208": {
    "id": "22222222-2222-4222-8222-222222222208",
    "slug": "bap-ngot-khoai-tay-dut-lo-bo-toi",
    "name_vi": "Bắp ngọt và khoai tây đút lò bơ tỏi",
    "cuisine_code": "US",
    "prep_minutes": 10,
    "cook_minutes": 25,
    "total_minutes": 35,
    "cover_image_url": "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80",
    "description": "Món ăn kèm kiểu Mỹ nướng lò thơm ngậy bơ lạt, tỏi và tiêu đen.",
    "country_code": "US",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111219",
        "name_vi": "Bắp ngọt",
        "category": "vegetable",
        "is_required": true,
        "grams": 150.0,
        "display_quantity": "1 trái tách hạt",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111202",
        "name_vi": "Khoai tây",
        "category": "vegetable",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "2 củ cắt múi cau",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111303",
        "name_vi": "Bơ lạt",
        "category": "other",
        "is_required": true,
        "grams": 20.0,
        "display_quantity": "1.5 muỗng canh",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 tép băm",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 10.0,
        "display_quantity": "1 nhánh cắt nhỏ",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 4.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/3 muỗng cà phê",
        "sort_order": 7
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Gọt vỏ khoai tây cắt múi cau, tách hạt bắp ngọt rồi trộn đều cùng bơ lạt đun chảy, tỏi băm, muối và tiêu.",
        "estimated_minutes": 10
      },
      {
        "step_no": 2,
        "instruction": "Dàn đều khoai tây và bắp ngọt lên khay, đút lò ở 200 độ C trong 25 phút cho chín vàng thơm rồi rắc hành lá.",
        "estimated_minutes": 25
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169230/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Tỏi chứa allicin và hợp chất lưu huỳnh có lợi cho miễn dịch."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169998/nutrients",
          "https://fdc.nal.usda.gov/food-details/170026/nutrients",
          "https://fdc.nal.usda.gov/food-details/173430/nutrients"
        ],
        "note": "Bắp ngọt bổ sung chất xơ và năng lượng tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      }
    ],
    "usda_nutrition": {
      "kcal": 449.52,
      "protein_g": 10.2,
      "fat_g": 18.56,
      "carb_g": 68.36,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/169998/nutrients",
        "https://fdc.nal.usda.gov/food-details/170026/nutrients",
        "https://fdc.nal.usda.gov/food-details/173430/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/bap-ngot-khoai-tay-dut-lo-bo-toi",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222209": {
    "id": "22222222-2222-4222-8222-222222222209",
    "slug": "ga-hap-sa",
    "name_vi": "Gà hấp sả",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 20,
    "total_minutes": 30,
    "cover_image_url": "https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80",
    "description": "Thịt gà hấp cùng sả đập dập thơm thanh, giữ trọn vị ngọt tự nhiên.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111212",
        "name_vi": "Thịt gà sống",
        "category": "protein",
        "is_required": true,
        "grams": 350.0,
        "display_quantity": "350 g",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111307",
        "name_vi": "Sả",
        "category": "spice",
        "is_required": true,
        "grams": 40.0,
        "display_quantity": "2 củ đập dập",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111309",
        "name_vi": "Lá chanh",
        "category": "spice",
        "is_required": false,
        "grams": 5.0,
        "display_quantity": "4 lá",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111216",
        "name_vi": "Gừng",
        "category": "spice",
        "is_required": false,
        "grams": 10.0,
        "display_quantity": "3 lát mỏng",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 4.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Xát muối rửa sạch thịt gà, ướp với chút muối và tiêu xay 10 phút; đập dập sả lót đáy nồi.",
        "estimated_minutes": 10
      },
      {
        "step_no": 2,
        "instruction": "Đặt gà lên lớp sả, rắc lá chanh và gừng nếu có rồi hấp cách thủy lửa vừa 20 phút cho chín kỹ.",
        "estimated_minutes": 20
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/168573/nutrients",
          "https://fdc.nal.usda.gov/food-details/172232/nutrients",
          "https://fdc.nal.usda.gov/food-details/169231/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Sả chứa tinh dầu citral và hợp chất thực vật thơm tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Muối ăn cung cấp natri điện giải (khuyến nghị dùng vừa phải)."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171077/nutrients"
        ],
        "note": "Thịt gà sống giàu protein nạc, ít chất béo bão hòa."
      }
    ],
    "usda_nutrition": {
      "kcal": 474.12,
      "protein_g": 79.9,
      "fat_g": 9.52,
      "carb_g": 13.71,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/171077/nutrients",
        "https://fdc.nal.usda.gov/food-details/168573/nutrients",
        "https://fdc.nal.usda.gov/food-details/172232/nutrients",
        "https://fdc.nal.usda.gov/food-details/169231/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/ga-hap-sa",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222210": {
    "id": "22222222-2222-4222-8222-222222222210",
    "slug": "ga-kho-sa-nghe",
    "name_vi": "Gà kho sả nghệ",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 25,
    "total_minutes": 35,
    "cover_image_url": "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80",
    "description": "Thịt gà kho đậm đà với sả băm và nghệ tươi vàng ươm đưa cơm.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111212",
        "name_vi": "Thịt gà sống",
        "category": "protein",
        "is_required": true,
        "grams": 350.0,
        "display_quantity": "350 g chặt miếng",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111307",
        "name_vi": "Sả",
        "category": "spice",
        "is_required": true,
        "grams": 30.0,
        "display_quantity": "2 củ băm nhỏ",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111308",
        "name_vi": "Nghệ tươi",
        "category": "spice",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "1 nhánh giã nhuyễn",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 muỗng cà phê",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111109",
        "name_vi": "Đường",
        "category": "pantry",
        "is_required": true,
        "grams": 5.0,
        "display_quantity": "1 muỗng cà phê",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Ướp thịt gà chặt miếng cùng nghệ tươi giã nhuyễn, nửa phần sả băm, nước mắm và đường 10 phút.",
        "estimated_minutes": 10
      },
      {
        "step_no": 2,
        "instruction": "Phi thơm phần sả còn lại với dầu ăn, cho gà vào đảo săn rồi rim lửa nhỏ 25 phút đến khi sánh vị.",
        "estimated_minutes": 25
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/168573/nutrients",
          "https://fdc.nal.usda.gov/food-details/172231/nutrients"
        ],
        "note": "Sả chứa tinh dầu citral và hợp chất thực vật thơm tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients",
          "https://fdc.nal.usda.gov/food-details/169655/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171077/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Thịt gà sống giàu protein nạc, ít chất béo bão hòa."
      }
    ],
    "usda_nutrition": {
      "kcal": 609.5,
      "protein_g": 81.51,
      "fat_g": 19.81,
      "carb_g": 23.21,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/171077/nutrients",
        "https://fdc.nal.usda.gov/food-details/168573/nutrients",
        "https://fdc.nal.usda.gov/food-details/172231/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/169655/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/ga-kho-sa-nghe",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222211": {
    "id": "22222222-2222-4222-8222-222222222211",
    "slug": "ga-xao-sa-ot",
    "name_vi": "Gà xào sả ớt",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 12,
    "total_minutes": 22,
    "cover_image_url": "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&w=800&q=80",
    "description": "Thịt gà xào sả ớt thơm nồng, cay ấm chuẩn cơm gia đình Việt.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111212",
        "name_vi": "Thịt gà sống",
        "category": "protein",
        "is_required": true,
        "grams": 300.0,
        "display_quantity": "300 g",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111307",
        "name_vi": "Sả",
        "category": "spice",
        "is_required": true,
        "grams": 30.0,
        "display_quantity": "2 củ băm",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111206",
        "name_vi": "Ớt",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "1 quả cắt lát",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 tép băm",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 muỗng cà phê",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Cắt thịt gà miếng vừa ăn, ướp nhanh với nước mắm; băm nhỏ sả, tỏi và cắt lát ớt.",
        "estimated_minutes": 10
      },
      {
        "step_no": 2,
        "instruction": "Phi thơm sả, tỏi và ớt trong dầu nóng rồi xào gà lửa lớn 12 phút cho săn vàng thơm.",
        "estimated_minutes": 12
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/168573/nutrients",
          "https://fdc.nal.usda.gov/food-details/170106/nutrients",
          "https://fdc.nal.usda.gov/food-details/169230/nutrients"
        ],
        "note": "Sả chứa tinh dầu citral và hợp chất thực vật thơm tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171077/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Thịt gà sống giàu protein nạc, ít chất béo bão hòa."
      }
    ],
    "usda_nutrition": {
      "kcal": 502.25,
      "protein_g": 69.63,
      "fat_g": 18.1,
      "carb_g": 12.33,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/171077/nutrients",
        "https://fdc.nal.usda.gov/food-details/168573/nutrients",
        "https://fdc.nal.usda.gov/food-details/170106/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/ga-xao-sa-ot",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222212": {
    "id": "22222222-2222-4222-8222-222222222212",
    "slug": "tom-rang-hanh-toi",
    "name_vi": "Tôm rang hành tỏi",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 10,
    "total_minutes": 18,
    "cover_image_url": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80",
    "description": "Tôm tươi rang mặn ngọt bóng đẹp cùng tỏi phi và hành lá thơm lừng.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111214",
        "name_vi": "Tôm tươi",
        "category": "seafood",
        "is_required": true,
        "grams": 250.0,
        "display_quantity": "250 g",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "3 tép băm",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "2 nhánh",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111109",
        "name_vi": "Đường",
        "category": "pantry",
        "is_required": true,
        "grams": 8.0,
        "display_quantity": "1.5 muỗng cà phê",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 muỗng cà phê",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/3 muỗng cà phê",
        "sort_order": 7
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Cắt râu, rút chỉ lưng tôm tươi, rửa sạch để ráo; băm tỏi và cắt khúc hành lá.",
        "estimated_minutes": 8
      },
      {
        "step_no": 2,
        "instruction": "Phi thơm tỏi với dầu ăn, đảo tôm săn đỏ rồi nêm nước mắm, đường rim cạn sốt, rắc hành tiêu.",
        "estimated_minutes": 10
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169230/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Tỏi chứa allicin và hợp chất lưu huỳnh có lợi cho miễn dịch."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169655/nutrients",
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Đường cung cấp carbohydrate hấp thu nhanh (nên dùng điều độ)."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/175180/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Tôm tươi giàu đạm biển, selen và ít chất béo."
      }
    ],
    "usda_nutrition": {
      "kcal": 363.76,
      "protein_g": 52.1,
      "fat_g": 11.43,
      "carb_g": 14.78,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/175180/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients",
        "https://fdc.nal.usda.gov/food-details/169655/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/tom-rang-hanh-toi",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222213": {
    "id": "22222222-2222-4222-8222-222222222213",
    "slug": "ca-kho-gung",
    "name_vi": "Cá kho gừng",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 30,
    "total_minutes": 40,
    "cover_image_url": "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80",
    "description": "Cá tươi kho gừng thái sợi ấm bụng, khử tanh và đậm đà vị mắm tiêu.",
    "country_code": "VN",
    "base_servings": 3,
    "servings": 3,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111215",
        "name_vi": "Cá nguyên con",
        "category": "seafood",
        "is_required": true,
        "grams": 400.0,
        "display_quantity": "1 con làm sạch cắt khúc",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111216",
        "name_vi": "Gừng",
        "category": "spice",
        "is_required": true,
        "grams": 25.0,
        "display_quantity": "1 củ thái sợi",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111206",
        "name_vi": "Ớt",
        "category": "spice",
        "is_required": false,
        "grams": 8.0,
        "display_quantity": "1 quả",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 15.0,
        "display_quantity": "2 nhánh",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 25.0,
        "display_quantity": "2 muỗng canh",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111109",
        "name_vi": "Đường",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 muỗng cà phê",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 muỗng cà phê",
        "sort_order": 7
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 8
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Làm sạch cá cắt khúc, ướp với nước mắm, tiêu và nửa phần gừng thái sợi trong 10 phút.",
        "estimated_minutes": 10
      },
      {
        "step_no": 2,
        "instruction": "Thắng nhẹ đường với dầu ăn tạo màu cánh gián, xếp cá và phần gừng còn lại kho lửa nhỏ 30 phút.",
        "estimated_minutes": 30
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169231/nutrients",
          "https://fdc.nal.usda.gov/food-details/170106/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Gừng tươi giàu gingerol hỗ trợ tiêu hóa và chống oxy hóa."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169655/nutrients",
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Đường cung cấp carbohydrate hấp thu nhanh (nên dùng điều độ)."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/175159/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Cá nguyên con cung cấp đạm chất lượng cao và omega-3."
      }
    ],
    "usda_nutrition": {
      "kcal": 552.87,
      "protein_g": 82.67,
      "fat_g": 17.12,
      "carb_g": 18.44,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/175159/nutrients",
        "https://fdc.nal.usda.gov/food-details/169231/nutrients",
        "https://fdc.nal.usda.gov/food-details/170106/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients",
        "https://fdc.nal.usda.gov/food-details/169655/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/ca-kho-gung",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222214": {
    "id": "22222222-2222-4222-8222-222222222214",
    "slug": "thit-heo-ham-khoai-tay-ca-rot",
    "name_vi": "Thịt heo hầm khoai tây cà rốt",
    "cuisine_code": "VN",
    "prep_minutes": 15,
    "cook_minutes": 30,
    "total_minutes": 45,
    "cover_image_url": "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80",
    "description": "Canh hầm thịt heo mềm ngọt kết hợp khoai tây bùi béo và cà rốt thanh mát.",
    "country_code": "VN",
    "base_servings": 3,
    "servings": 3,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111213",
        "name_vi": "Thịt heo sống",
        "category": "protein",
        "is_required": true,
        "grams": 300.0,
        "display_quantity": "300 g cắt khối",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111202",
        "name_vi": "Khoai tây",
        "category": "vegetable",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "2 củ cắt khối",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111203",
        "name_vi": "Cà rốt",
        "category": "vegetable",
        "is_required": true,
        "grams": 120.0,
        "display_quantity": "1 củ cắt khoanh",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111204",
        "name_vi": "Hành tây",
        "category": "vegetable",
        "is_required": true,
        "grams": 60.0,
        "display_quantity": "1/2 củ bổ múi",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 15.0,
        "display_quantity": "2 nhánh",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 5.0,
        "display_quantity": "1 muỗng cà phê",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 7
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 8
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Sơ chế thịt heo, gọt vỏ cắt khối khoai tây, cà rốt và hành tây; chần sơ thịt cho trong nước.",
        "estimated_minutes": 15
      },
      {
        "step_no": 2,
        "instruction": "Hầm thịt heo 15 phút rồi thêm khoai tây, cà rốt, hành tây nấu mềm thêm 15 phút, nêm muối mắm tiêu.",
        "estimated_minutes": 30
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170393/nutrients",
          "https://fdc.nal.usda.gov/food-details/170000/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Cà rốt giàu beta-carotene hỗ trợ thị lực và chống oxy hóa."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170026/nutrients"
        ],
        "note": "Khoai tây cung cấp tinh bột phức và kali."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/167820/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Thịt heo nạc giàu protein và vitamin nhóm B."
      }
    ],
    "usda_nutrition": {
      "kcal": 669.52,
      "protein_g": 71.07,
      "fat_g": 17.6,
      "carb_g": 54.82,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/167820/nutrients",
        "https://fdc.nal.usda.gov/food-details/170026/nutrients",
        "https://fdc.nal.usda.gov/food-details/170393/nutrients",
        "https://fdc.nal.usda.gov/food-details/170000/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/thit-heo-ham-khoai-tay-ca-rot",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222215": {
    "id": "22222222-2222-4222-8222-222222222215",
    "slug": "bo-xao-bong-cai-xanh-nam",
    "name_vi": "Thịt bò xào bông cải xanh nấm",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 10,
    "total_minutes": 18,
    "cover_image_url": "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80",
    "description": "Thịt bò xào mềm cùng bông cải xanh giòn ngọt và nấm tươi giàu dinh dưỡng.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111301",
        "name_vi": "Thịt bò",
        "category": "protein",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "200 g thái mỏng",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111209",
        "name_vi": "Bông cải xanh",
        "category": "vegetable",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "1 bông tách nhánh",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111210",
        "name_vi": "Nấm",
        "category": "vegetable",
        "is_required": true,
        "grams": 100.0,
        "display_quantity": "100 g thái lát",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 tép băm",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 4.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/3 muỗng cà phê",
        "sort_order": 7
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Ướp thịt bò thái mỏng với chút tỏi băm, muối tiêu; chần nhanh bông cải xanh 2 phút giữ màu xanh.",
        "estimated_minutes": 8
      },
      {
        "step_no": 2,
        "instruction": "Xào nhanh thịt bò lửa lớn rồi trút riêng; xào nấm và bông cải xanh chín tới rồi đảo đều cùng bò.",
        "estimated_minutes": 10
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169230/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Tỏi chứa allicin và hợp chất lưu huỳnh có lợi cho miễn dịch."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170379/nutrients",
          "https://fdc.nal.usda.gov/food-details/169251/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Bông cải xanh giàu chất xơ, vitamin C và vitamin K."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/174032/nutrients"
        ],
        "note": "Thịt bò cung cấp đạm động vật, sắt heme và kẽm."
      }
    ],
    "usda_nutrition": {
      "kcal": 650.0,
      "protein_g": 47.57,
      "fat_g": 43.2,
      "carb_g": 21.12,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/174032/nutrients",
        "https://fdc.nal.usda.gov/food-details/170379/nutrients",
        "https://fdc.nal.usda.gov/food-details/169251/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/bo-xao-bong-cai-xanh-nam",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222216": {
    "id": "22222222-2222-4222-8222-222222222216",
    "slug": "bap-cai-xao-nam-toi",
    "name_vi": "Bắp cải xào nấm tỏi",
    "cuisine_code": "VN",
    "prep_minutes": 6,
    "cook_minutes": 8,
    "total_minutes": 14,
    "cover_image_url": "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80",
    "description": "Bắp cải xào giòn ngọt cùng nấm tươi và tỏi phi thanh đạm hoàn tất trong 14 phút.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111208",
        "name_vi": "Bắp cải",
        "category": "vegetable",
        "is_required": true,
        "grams": 250.0,
        "display_quantity": "1/4 bắp thái sợi",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111210",
        "name_vi": "Nấm",
        "category": "vegetable",
        "is_required": true,
        "grams": 100.0,
        "display_quantity": "100 g thái lát",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 tép đập dập",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 muỗng cà phê",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 4.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 5
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Thái sợi bắp cải, rửa sạch nấm và đập dập tỏi.",
        "estimated_minutes": 6
      },
      {
        "step_no": 2,
        "instruction": "Phi thơm tỏi với dầu ăn, cho nấm và bắp cải vào xào nhanh lửa lớn 8 phút, nêm muối vừa ăn.",
        "estimated_minutes": 8
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169230/nutrients"
        ],
        "note": "Tỏi chứa allicin và hợp chất lưu huỳnh có lợi cho miễn dịch."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169975/nutrients",
          "https://fdc.nal.usda.gov/food-details/169251/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Bắp cải giàu chất xơ hòa tan, vitamin C và vitamin K."
      }
    ],
    "usda_nutrition": {
      "kcal": 187.8,
      "protein_g": 6.93,
      "fat_g": 10.64,
      "carb_g": 21.07,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/169975/nutrients",
        "https://fdc.nal.usda.gov/food-details/169251/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/bap-cai-xao-nam-toi",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222217": {
    "id": "22222222-2222-4222-8222-222222222217",
    "slug": "dua-leo-tron-toi-ot",
    "name_vi": "Dưa leo trộn tỏi ớt",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 0,
    "total_minutes": 10,
    "cover_image_url": "https://images.unsplash.com/photo-1495195134817-aeb325a55b65?auto=format&fit=crop&w=800&q=80",
    "description": "Dưa leo đập dập trộn tỏi ớt chua ngọt giòn rụm giải ngấy trong 10 phút.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111207",
        "name_vi": "Dưa leo",
        "category": "vegetable",
        "is_required": true,
        "grams": 250.0,
        "display_quantity": "2 quả đập dập",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 tép băm",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111206",
        "name_vi": "Ớt",
        "category": "spice",
        "is_required": true,
        "grams": 8.0,
        "display_quantity": "1 quả băm",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111311",
        "name_vi": "Chanh tươi",
        "category": "vegetable",
        "is_required": false,
        "grams": 20.0,
        "display_quantity": "1/2 quả vắt nước",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 3.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111109",
        "name_vi": "Đường",
        "category": "pantry",
        "is_required": true,
        "grams": 8.0,
        "display_quantity": "1.5 muỗng cà phê",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Rửa sạch dưa leo, đập dập cắt khúc vừa ăn rồi trộn đều cùng tỏi ớt băm, muối, đường và nước cốt chanh.",
        "estimated_minutes": 10
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169230/nutrients",
          "https://fdc.nal.usda.gov/food-details/170106/nutrients"
        ],
        "note": "Tỏi chứa allicin và hợp chất lưu huỳnh có lợi cho miễn dịch."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169655/nutrients"
        ],
        "note": "Đường cung cấp carbohydrate hấp thu nhanh (nên dùng điều độ)."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/168409/nutrients",
          "https://fdc.nal.usda.gov/food-details/168155/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Dưa leo nhiều nước, ít năng lượng, bổ sung chất xơ và vitamin K."
      }
    ],
    "usda_nutrition": {
      "kcal": 92.56,
      "protein_g": 2.55,
      "fat_g": 0.4,
      "carb_g": 23.19,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/168409/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/170106/nutrients",
        "https://fdc.nal.usda.gov/food-details/168155/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/169655/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/dua-leo-tron-toi-ot",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222218": {
    "id": "22222222-2222-4222-8222-222222222218",
    "slug": "bo-xao-ot-chuong-hanh-tay",
    "name_vi": "Thịt bò xào ớt chuông hành tây kiểu Âu",
    "cuisine_code": "EU",
    "prep_minutes": 8,
    "cook_minutes": 12,
    "total_minutes": 20,
    "cover_image_url": "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80",
    "description": "Thịt bò áp chảo bơ tỏi cùng ớt chuông giòn ngọt và hành tây kiểu Âu.",
    "country_code": "FR",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111301",
        "name_vi": "Thịt bò",
        "category": "protein",
        "is_required": true,
        "grams": 220.0,
        "display_quantity": "220 g cắt khối",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111218",
        "name_vi": "Ớt chuông",
        "category": "vegetable",
        "is_required": true,
        "grams": 160.0,
        "display_quantity": "1 quả cắt miếng vuông",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111204",
        "name_vi": "Hành tây",
        "category": "vegetable",
        "is_required": true,
        "grams": 80.0,
        "display_quantity": "1/2 củ cắt múi",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 tép băm",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111303",
        "name_vi": "Bơ lạt",
        "category": "other",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 4.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 7
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Cắt thịt bò, ớt chuông và hành tây thành miếng vuông đồng đều; ướp thịt bò với muối và tiêu xay.",
        "estimated_minutes": 8
      },
      {
        "step_no": 2,
        "instruction": "Đun chảy bơ lạt với tỏi băm, áp chảo thịt bò săn mặt rồi đảo nhanh cùng ớt chuông và hành tây.",
        "estimated_minutes": 12
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170427/nutrients",
          "https://fdc.nal.usda.gov/food-details/170000/nutrients",
          "https://fdc.nal.usda.gov/food-details/169230/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Ớt chuông rất giàu vitamin C và carotenoid chống oxy hóa."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/173430/nutrients"
        ],
        "note": "Bơ lạt cung cấp năng lượng cô đặc và vitamin A hòa tan chất béo."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Muối ăn cung cấp natri điện giải (khuyến nghị dùng vừa phải)."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/174032/nutrients"
        ],
        "note": "Thịt bò cung cấp đạm động vật, sắt heme và kẽm."
      }
    ],
    "usda_nutrition": {
      "kcal": 678.47,
      "protein_g": 45.24,
      "fat_g": 45.84,
      "carb_g": 21.71,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/174032/nutrients",
        "https://fdc.nal.usda.gov/food-details/170427/nutrients",
        "https://fdc.nal.usda.gov/food-details/170000/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/173430/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/bo-xao-ot-chuong-hanh-tay",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222219": {
    "id": "22222222-2222-4222-8222-222222222219",
    "slug": "bap-ngot-ap-chao-bo-toi-kieu-my",
    "name_vi": "Bắp ngọt áp chảo bơ tỏi kiểu Mỹ",
    "cuisine_code": "US",
    "prep_minutes": 5,
    "cook_minutes": 10,
    "total_minutes": 15,
    "cover_image_url": "https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=800&q=80",
    "description": "Bắp ngọt tách hạt áp chảo thơm ngậy bơ lạt và tỏi phi kiểu Mỹ trong 15 phút.",
    "country_code": "US",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111219",
        "name_vi": "Bắp ngọt",
        "category": "vegetable",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "1 trái tách hạt",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111303",
        "name_vi": "Bơ lạt",
        "category": "other",
        "is_required": true,
        "grams": 20.0,
        "display_quantity": "1.5 muỗng canh",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 8.0,
        "display_quantity": "2 tép băm",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 10.0,
        "display_quantity": "1 nhánh cắt nhỏ",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 3.0,
        "display_quantity": "1/3 muỗng cà phê",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/3 muỗng cà phê",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Tách hạt bắp ngọt, rửa sạch để ráo; băm nhỏ tỏi và cắt nhỏ hành lá.",
        "estimated_minutes": 5
      },
      {
        "step_no": 2,
        "instruction": "Đun chảy bơ lạt, phi thơm tỏi rồi áp chảo bắp ngọt lửa vừa 10 phút với muối tiêu, rắc hành lá.",
        "estimated_minutes": 10
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169230/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Tỏi chứa allicin và hợp chất lưu huỳnh có lợi cho miễn dịch."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169998/nutrients",
          "https://fdc.nal.usda.gov/food-details/173430/nutrients"
        ],
        "note": "Bắp ngọt bổ sung chất xơ và năng lượng tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      }
    ],
    "usda_nutrition": {
      "kcal": 335.54,
      "protein_g": 7.61,
      "fat_g": 19.05,
      "carb_g": 42.07,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/169998/nutrients",
        "https://fdc.nal.usda.gov/food-details/173430/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/bap-ngot-ap-chao-bo-toi-kieu-my",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222220": {
    "id": "22222222-2222-4222-8222-222222222220",
    "slug": "rau-muong-xao-toi",
    "name_vi": "Rau muống xào tỏi",
    "cuisine_code": "VN",
    "prep_minutes": 5,
    "cook_minutes": 7,
    "total_minutes": 12,
    "cover_image_url": "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80",
    "description": "Rau muống xào tỏi xanh giòn chuẩn bữa cơm gia đình Việt trong 12 phút.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111312",
        "name_vi": "Rau muống",
        "category": "vegetable",
        "is_required": true,
        "grams": 300.0,
        "display_quantity": "1 bó nhặt sạch",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "4 tép đập dập",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 3.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 8.0,
        "display_quantity": "1.5 muỗng cà phê",
        "sort_order": 5
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Nhặt sạch rau muống, rửa ráo và đập dập tỏi.",
        "estimated_minutes": 5
      },
      {
        "step_no": 2,
        "instruction": "Phi thơm nửa phần tỏi, xào rau muống trên lửa lớn 7 phút với muối, nước mắm rồi thêm phần tỏi còn lại.",
        "estimated_minutes": 7
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169230/nutrients"
        ],
        "note": "Tỏi chứa allicin và hợp chất lưu huỳnh có lợi cho miễn dịch."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169297/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Rau muống cung cấp chất xơ, vitamin A và sắt thực vật."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Nước mắm truyền thống cung cấp axit amin từ cá lên men."
      }
    ],
    "usda_nutrition": {
      "kcal": 188.23,
      "protein_g": 9.16,
      "fat_g": 12.68,
      "carb_g": 14.67,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/169297/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/rau-muong-xao-toi",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222221": {
    "id": "22222222-2222-4222-8222-222222222221",
    "slug": "ca-chua-nhoi-thit-sot-trung",
    "name_vi": "Cà chua nhồi thịt sốt trứng",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 15,
    "total_minutes": 25,
    "cover_image_url": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
    "description": "Cà chua chín nhồi thịt heo băm quyện sốt trứng sánh mịn đậm đà cơm Việt.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111101",
        "name_vi": "Cà chua",
        "category": "vegetable",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "3 quả vừa",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111213",
        "name_vi": "Thịt heo sống",
        "category": "protein",
        "is_required": true,
        "grams": 150.0,
        "display_quantity": "150 g băm nhuyễn",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111102",
        "name_vi": "Trứng gà",
        "category": "protein",
        "is_required": true,
        "grams": 60.0,
        "display_quantity": "1 quả",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 15.0,
        "display_quantity": "2 nhánh",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 muỗng cà phê",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 7
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Cắt nắp cà chua, khoét ruột giữ lại phần thịt cà; trộn thịt heo băm với tiêu và nước mắm rồi nhồi đều.",
        "estimated_minutes": 10
      },
      {
        "step_no": 2,
        "instruction": "Áp chảo mặt thịt săn chín kỹ, thêm ruột cà chua băm rim lửa nhỏ rồi rưới trứng đánh tan tạo sốt mịn.",
        "estimated_minutes": 15
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170457/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Cà chua cung cấp lycopene và vitamin C tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/167820/nutrients",
          "https://fdc.nal.usda.gov/food-details/171287/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Thịt heo nạc giàu protein và vitamin nhóm B."
      }
    ],
    "usda_nutrition": {
      "kcal": 438.62,
      "protein_g": 42.39,
      "fat_g": 24.69,
      "carb_g": 10.96,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/170457/nutrients",
        "https://fdc.nal.usda.gov/food-details/167820/nutrients",
        "https://fdc.nal.usda.gov/food-details/171287/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/ca-chua-nhoi-thit-sot-trung",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222222": {
    "id": "22222222-2222-4222-8222-222222222222",
    "slug": "canh-cua-rau-day-mong-toi",
    "name_vi": "Canh cua rau đay mồng tơi",
    "cuisine_code": "VN",
    "prep_minutes": 15,
    "cook_minutes": 10,
    "total_minutes": 25,
    "cover_image_url": "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80",
    "description": "Canh cua đồng giã lọc gạch thanh ngọt nấu cùng rau đay, mồng tơi và mướp hương chuẩn vị hè Việt.",
    "country_code": "VN",
    "base_servings": 3,
    "servings": 3,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111316",
        "name_vi": "Cua đồng",
        "category": "seafood",
        "is_required": true,
        "grams": 300.0,
        "display_quantity": "300 g cua đồng xay",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111317",
        "name_vi": "Rau đay",
        "category": "vegetable",
        "is_required": true,
        "grams": 120.0,
        "display_quantity": "1 bó nhỏ",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111318",
        "name_vi": "Rau mồng tơi",
        "category": "vegetable",
        "is_required": true,
        "grams": 120.0,
        "display_quantity": "1 bó nhỏ",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111326",
        "name_vi": "Mướp hương",
        "category": "vegetable",
        "is_required": false,
        "grams": 150.0,
        "display_quantity": "1 quả",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 5.0,
        "display_quantity": "1 muỗng cà phê",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Hòa cua đồng xay với nước sạch, lọc bỏ bã qua rây lấy nước cốt cua; nhặt rửa thái nhỏ rau đay, mồng tơi và mướp hương.",
        "estimated_minutes": 15
      },
      {
        "step_no": 2,
        "instruction": "Đun lửa vừa đến khi riêu cua nổi đóng tảng thì hạ lửa, thả rau đay, mồng tơi, mướp hương vào đun sôi chín kỹ và nêm muối mắm.",
        "estimated_minutes": 10
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169241/nutrients",
          "https://fdc.nal.usda.gov/food-details/168432/nutrients",
          "https://fdc.nal.usda.gov/food-details/169249/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Rau đay giàu chất xơ hòa tan, vitamin A và khoáng chất."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/174208/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Cua đồng giàu đạm động vật dễ hấp thu và canxi tự nhiên."
      }
    ],
    "usda_nutrition": {
      "kcal": 346.1,
      "protein_g": 64.23,
      "fat_g": 3.18,
      "carb_g": 18.05,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/174208/nutrients",
        "https://fdc.nal.usda.gov/food-details/169241/nutrients",
        "https://fdc.nal.usda.gov/food-details/168432/nutrients",
        "https://fdc.nal.usda.gov/food-details/169249/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/canh-cua-rau-day-mong-toi",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222223": {
    "id": "22222222-2222-4222-8222-222222222223",
    "slug": "bun-rieu-cua-dong-dau-hu",
    "name_vi": "Bún riêu cua đồng đậu hũ",
    "cuisine_code": "VN",
    "prep_minutes": 15,
    "cook_minutes": 20,
    "total_minutes": 35,
    "cover_image_url": "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=800&q=80",
    "description": "Bún riêu cua đồng thơm ngọt nước dùng cà chua, đậu hũ chiên vàng và gạch cua béo bùi.",
    "country_code": "VN",
    "base_servings": 3,
    "servings": 3,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111316",
        "name_vi": "Cua đồng",
        "category": "seafood",
        "is_required": true,
        "grams": 350.0,
        "display_quantity": "350 g cua đồng xay",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111101",
        "name_vi": "Cà chua",
        "category": "vegetable",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "3 quả bổ múi",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111103",
        "name_vi": "Đậu hũ",
        "category": "protein",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "2 bìa cắt vuông",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111319",
        "name_vi": "Bún tươi",
        "category": "other",
        "is_required": true,
        "grams": 350.0,
        "display_quantity": "350 g",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111310",
        "name_vi": "Hành tím",
        "category": "spice",
        "is_required": true,
        "grams": 20.0,
        "display_quantity": "2 củ băm",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 15.0,
        "display_quantity": "2 nhánh",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 7
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "1.5 muỗng canh",
        "sort_order": 8
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 5.0,
        "display_quantity": "1 muỗng cà phê",
        "sort_order": 9
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Lọc nước cua đồng qua rây, giữ lại phần gạch; chiên vàng đậu hũ; phi hành tím xào mềm cà chua.",
        "estimated_minutes": 15
      },
      {
        "step_no": 2,
        "instruction": "Đun nước cua nổi riêu rồi cho cà chua xào và đậu hũ vào nấu sôi kỹ 15 phút, nêm mắm muối, chan nóng lên bún tươi và hành lá.",
        "estimated_minutes": 20
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170457/nutrients",
          "https://fdc.nal.usda.gov/food-details/170499/nutrients"
        ],
        "note": "Cà chua cung cấp lycopene và vitamin C tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/168889/nutrients",
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Bún tươi từ gạo cung cấp năng lượng tinh bột không chứa gluten."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/174208/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Cua đồng giàu đạm động vật dễ hấp thu và canxi tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333301",
          "code": "HIGH_PROTEIN_PLANT",
          "name_vi": "Giàu đạm thực vật",
          "description": "Cung cấp protein thực vật lành mạnh từ họ đậu.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/172475/nutrients"
        ],
        "note": "Đậu hũ giàu đạm thực vật và canxi."
      }
    ],
    "usda_nutrition": {
      "kcal": 1017.05,
      "protein_g": 88.96,
      "fat_g": 28.3,
      "carb_g": 103.82,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/174208/nutrients",
        "https://fdc.nal.usda.gov/food-details/170457/nutrients",
        "https://fdc.nal.usda.gov/food-details/172475/nutrients",
        "https://fdc.nal.usda.gov/food-details/168889/nutrients",
        "https://fdc.nal.usda.gov/food-details/170499/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/bun-rieu-cua-dong-dau-hu",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222224": {
    "id": "22222222-2222-4222-8222-222222222224",
    "slug": "cua-dong-rang-me-toi-ot",
    "name_vi": "Cua đồng rang me tỏi ớt",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 12,
    "total_minutes": 22,
    "cover_image_url": "https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=800&q=80",
    "description": "Cua đồng chiên giòn rụm áo sốt me chua ngọt đậm vị tỏi ớt đưa cơm.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111316",
        "name_vi": "Cua đồng",
        "category": "seafood",
        "is_required": true,
        "grams": 300.0,
        "display_quantity": "300 g cua đồng nhỏ",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111320",
        "name_vi": "Me chua",
        "category": "spice",
        "is_required": true,
        "grams": 35.0,
        "display_quantity": "35 g me vắt",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "3 tép băm",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111206",
        "name_vi": "Ớt",
        "category": "spice",
        "is_required": false,
        "grams": 8.0,
        "display_quantity": "1 quả cắt lát",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 20.0,
        "display_quantity": "2 muỗng canh",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111109",
        "name_vi": "Đường",
        "category": "pantry",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 7
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Rửa sạch cua đồng, bỏ yếm và mai cứng, để thật ráo; dầm me chua với nước ấm lọc lấy nước cốt.",
        "estimated_minutes": 10
      },
      {
        "step_no": 2,
        "instruction": "Chiên cua chín vàng giòn kỹ rồi phi tỏi ớt, đổ nước cốt me, đường và nước mắm đun sánh, đảo đều cua thấm sốt.",
        "estimated_minutes": 12
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169918/nutrients",
          "https://fdc.nal.usda.gov/food-details/169230/nutrients",
          "https://fdc.nal.usda.gov/food-details/170106/nutrients"
        ],
        "note": "Me chua giàu polyphenol chống oxy hóa và chất xơ."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients",
          "https://fdc.nal.usda.gov/food-details/169655/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/174208/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Cua đồng giàu đạm động vật dễ hấp thu và canxi tự nhiên."
      }
    ],
    "usda_nutrition": {
      "kcal": 597.25,
      "protein_g": 56.87,
      "fat_g": 22.54,
      "carb_g": 43.09,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/174208/nutrients",
        "https://fdc.nal.usda.gov/food-details/169918/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/170106/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/169655/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/cua-dong-rang-me-toi-ot",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222225": {
    "id": "22222222-2222-4222-8222-222222222225",
    "slug": "dau-hu-chien-sa-ot",
    "name_vi": "Đậu hũ chiên sả ớt",
    "cuisine_code": "VN",
    "prep_minutes": 5,
    "cook_minutes": 10,
    "total_minutes": 15,
    "cover_image_url": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
    "description": "Đậu hũ giòn vỏ mềm trong phủ lớp sả ớt thơm lừng nấu nhanh 15 phút.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111103",
        "name_vi": "Đậu hũ",
        "category": "protein",
        "is_required": true,
        "grams": 250.0,
        "display_quantity": "2 bìa",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111307",
        "name_vi": "Sả",
        "category": "spice",
        "is_required": true,
        "grams": 30.0,
        "display_quantity": "2 củ băm nhuyễn",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111206",
        "name_vi": "Ớt",
        "category": "spice",
        "is_required": true,
        "grams": 8.0,
        "display_quantity": "1 quả băm",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 20.0,
        "display_quantity": "2 muỗng canh",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 4.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 5
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Cắt đậu hũ miếng vuông, khía nhẹ và ướp cùng nửa phần sả ớt băm, muối 5 phút.",
        "estimated_minutes": 5
      },
      {
        "step_no": 2,
        "instruction": "Áp chảo đậu hũ vàng giòn các mặt với dầu ăn rồi phi phần sả ớt còn lại phủ đều.",
        "estimated_minutes": 10
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/168573/nutrients",
          "https://fdc.nal.usda.gov/food-details/170106/nutrients"
        ],
        "note": "Sả chứa tinh dầu citral và hợp chất thực vật thơm tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Muối ăn cung cấp natri điện giải (khuyến nghị dùng vừa phải)."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333301",
          "code": "HIGH_PROTEIN_PLANT",
          "name_vi": "Giàu đạm thực vật",
          "description": "Cung cấp protein thực vật lành mạnh từ họ đậu.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/172475/nutrients"
        ],
        "note": "Đậu hũ giàu đạm thực vật và canxi."
      }
    ],
    "usda_nutrition": {
      "kcal": 399.7,
      "protein_g": 20.9,
      "fat_g": 32.13,
      "carb_g": 12.97,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/172475/nutrients",
        "https://fdc.nal.usda.gov/food-details/168573/nutrients",
        "https://fdc.nal.usda.gov/food-details/170106/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/dau-hu-chien-sa-ot",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222226": {
    "id": "22222222-2222-4222-8222-222222222226",
    "slug": "canh-dau-hu-nam-ca-chua",
    "name_vi": "Canh đậu hũ nấm cà chua",
    "cuisine_code": "VN",
    "prep_minutes": 6,
    "cook_minutes": 10,
    "total_minutes": 16,
    "cover_image_url": "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80",
    "description": "Canh chay thanh mát kết hợp đậu hũ mềm, nấm tươi ngọt nước và cà chua chín.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111103",
        "name_vi": "Đậu hũ",
        "category": "protein",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "2 bìa cắt khối",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111210",
        "name_vi": "Nấm",
        "category": "vegetable",
        "is_required": true,
        "grams": 120.0,
        "display_quantity": "120 g nấm tươi",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111101",
        "name_vi": "Cà chua",
        "category": "vegetable",
        "is_required": true,
        "grams": 150.0,
        "display_quantity": "2 quả bổ múi",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 10.0,
        "display_quantity": "1 nhánh",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 4.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 8.0,
        "display_quantity": "1.5 muỗng cà phê",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Rửa sạch cắt miếng đậu hũ, nấm tươi và cà chua.",
        "estimated_minutes": 6
      },
      {
        "step_no": 2,
        "instruction": "Xào sơ cà chua với dầu ăn, thêm nước đun sôi rồi cho nấm và đậu hũ vào nấu chín 8 phút, nêm muối và rắc hành lá.",
        "estimated_minutes": 10
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170457/nutrients"
        ],
        "note": "Cà chua cung cấp lycopene và vitamin C tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169251/nutrients",
          "https://fdc.nal.usda.gov/food-details/170005/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Nấm giàu chất xơ, vitamin nhóm B và khoáng chất selen."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333301",
          "code": "HIGH_PROTEIN_PLANT",
          "name_vi": "Giàu đạm thực vật",
          "description": "Cung cấp protein thực vật lành mạnh từ họ đậu.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/172475/nutrients"
        ],
        "note": "Đậu hũ giàu đạm thực vật và canxi."
      }
    ],
    "usda_nutrition": {
      "kcal": 279.32,
      "protein_g": 21.37,
      "fat_g": 18.29,
      "carb_g": 14.22,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/172475/nutrients",
        "https://fdc.nal.usda.gov/food-details/169251/nutrients",
        "https://fdc.nal.usda.gov/food-details/170457/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/canh-dau-hu-nam-ca-chua",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222227": {
    "id": "22222222-2222-4222-8222-222222222227",
    "slug": "dau-hu-nhoi-thit-sot-ca",
    "name_vi": "Đậu hũ nhồi thịt sốt cà chua",
    "cuisine_code": "VN",
    "prep_minutes": 12,
    "cook_minutes": 18,
    "total_minutes": 30,
    "cover_image_url": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",
    "description": "Đậu hũ nhồi nhân thịt heo băm đậm vị rim mềm trong nước sốt cà chua.",
    "country_code": "VN",
    "base_servings": 3,
    "servings": 3,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111103",
        "name_vi": "Đậu hũ",
        "category": "protein",
        "is_required": true,
        "grams": 250.0,
        "display_quantity": "3 bìa",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111213",
        "name_vi": "Thịt heo sống",
        "category": "protein",
        "is_required": true,
        "grams": 180.0,
        "display_quantity": "180 g băm",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111101",
        "name_vi": "Cà chua",
        "category": "vegetable",
        "is_required": true,
        "grams": 180.0,
        "display_quantity": "2 quả băm",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111310",
        "name_vi": "Hành tím",
        "category": "spice",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "2 củ băm",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 15.0,
        "display_quantity": "2 nhánh",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 7
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 8
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Khoét nhẹ ruột đậu hũ, trộn thịt heo băm với hành tím, tiêu và nước mắm rồi nhồi vào từng miếng.",
        "estimated_minutes": 12
      },
      {
        "step_no": 2,
        "instruction": "Chiên sơ mặt thịt săn vàng, thêm cà chua băm và chút nước rim lửa nhỏ 15 phút cho thịt chín kỹ.",
        "estimated_minutes": 18
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170457/nutrients",
          "https://fdc.nal.usda.gov/food-details/170499/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Cà chua cung cấp lycopene và vitamin C tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/167820/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Thịt heo nạc giàu protein và vitamin nhóm B."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333301",
          "code": "HIGH_PROTEIN_PLANT",
          "name_vi": "Giàu đạm thực vật",
          "description": "Cung cấp protein thực vật lành mạnh từ họ đậu.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/172475/nutrients"
        ],
        "note": "Đậu hũ giàu đạm thực vật và canxi."
      }
    ],
    "usda_nutrition": {
      "kcal": 637.22,
      "protein_g": 61.77,
      "fat_g": 37.61,
      "carb_g": 17.01,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/172475/nutrients",
        "https://fdc.nal.usda.gov/food-details/167820/nutrients",
        "https://fdc.nal.usda.gov/food-details/170457/nutrients",
        "https://fdc.nal.usda.gov/food-details/170499/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/dau-hu-nhoi-thit-sot-ca",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222228": {
    "id": "22222222-2222-4222-8222-222222222228",
    "slug": "canh-bi-dao-nau-tom",
    "name_vi": "Canh bí đao nấu tôm tươi",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 10,
    "total_minutes": 18,
    "cover_image_url": "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80",
    "description": "Canh bí đao thanh mát nấu cùng tôm tươi băm ngọt nước, giải nhiệt trong 18 phút.",
    "country_code": "VN",
    "base_servings": 3,
    "servings": 3,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111214",
        "name_vi": "Tôm tươi",
        "category": "seafood",
        "is_required": true,
        "grams": 180.0,
        "display_quantity": "180 g tôm bóc vỏ",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111323",
        "name_vi": "Bí đao",
        "category": "vegetable",
        "is_required": true,
        "grams": 350.0,
        "display_quantity": "1 khúc gọt vỏ cắt lát",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111310",
        "name_vi": "Hành tím",
        "category": "spice",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "1 củ băm",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 10.0,
        "display_quantity": "1 nhánh",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 5.0,
        "display_quantity": "1 muỗng cà phê",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 8.0,
        "display_quantity": "1.5 muỗng cà phê",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Bóc vỏ tôm băm dập ướp nhẹ với hành tím và chút tiêu; gọt vỏ cắt lát bí đao.",
        "estimated_minutes": 8
      },
      {
        "step_no": 2,
        "instruction": "Xào sơ tôm dậy mùi, thêm nước đun sôi rồi thả bí đao nấu mềm trong 8 phút, nêm muối mắm.",
        "estimated_minutes": 10
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170499/nutrients"
        ],
        "note": "Hành tím giàu flavonoid và hợp chất chống oxy hóa."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169395/nutrients",
          "https://fdc.nal.usda.gov/food-details/170005/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Bí đao thanh mát, nhiều nước, ít năng lượng và giàu chất xơ."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/175180/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Tôm tươi giàu đạm biển, selen và ít chất béo."
      }
    ],
    "usda_nutrition": {
      "kcal": 213.14,
      "protein_g": 38.47,
      "fat_g": 1.65,
      "carb_g": 13.54,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/175180/nutrients",
        "https://fdc.nal.usda.gov/food-details/169395/nutrients",
        "https://fdc.nal.usda.gov/food-details/170499/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/canh-bi-dao-nau-tom",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222229": {
    "id": "22222222-2222-4222-8222-222222222229",
    "slug": "tom-xao-bong-cai-xanh-ca-rot",
    "name_vi": "Tôm xào bông cải xanh cà rốt",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 8,
    "total_minutes": 16,
    "cover_image_url": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80",
    "description": "Tôm tươi giòn ngọt xào nhanh cùng bông cải xanh và cà rốt giàu vitamin.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111214",
        "name_vi": "Tôm tươi",
        "category": "seafood",
        "is_required": true,
        "grams": 220.0,
        "display_quantity": "220 g bóc vỏ",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111209",
        "name_vi": "Bông cải xanh",
        "category": "vegetable",
        "is_required": true,
        "grams": 180.0,
        "display_quantity": "1/2 bông",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111203",
        "name_vi": "Cà rốt",
        "category": "vegetable",
        "is_required": true,
        "grams": 80.0,
        "display_quantity": "1/2 củ thái lát",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 tép băm",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 4.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/3 muỗng cà phê",
        "sort_order": 7
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Làm sạch tôm; chần nhanh bông cải xanh và cà rốt 2 phút cho giữ màu tươi.",
        "estimated_minutes": 8
      },
      {
        "step_no": 2,
        "instruction": "Phi thơm tỏi, đảo tôm săn đỏ rồi trút bông cải và cà rốt vào xào lửa lớn 5 phút, nêm muối tiêu.",
        "estimated_minutes": 8
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170393/nutrients",
          "https://fdc.nal.usda.gov/food-details/169230/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Cà rốt giàu beta-carotene hỗ trợ thị lực và chống oxy hóa."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170379/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Bông cải xanh giàu chất xơ, vitamin C và vitamin K."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/175180/nutrients"
        ],
        "note": "Tôm tươi giàu đạm biển, selen và ít chất béo."
      }
    ],
    "usda_nutrition": {
      "kcal": 407.0,
      "protein_g": 50.88,
      "fat_g": 14.1,
      "carb_g": 24.2,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/175180/nutrients",
        "https://fdc.nal.usda.gov/food-details/170379/nutrients",
        "https://fdc.nal.usda.gov/food-details/170393/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/tom-xao-bong-cai-xanh-ca-rot",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222230": {
    "id": "22222222-2222-4222-8222-222222222230",
    "slug": "tom-hap-sa-gung",
    "name_vi": "Tôm hấp sả gừng",
    "cuisine_code": "VN",
    "prep_minutes": 6,
    "cook_minutes": 8,
    "total_minutes": 14,
    "cover_image_url": "https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=800&q=80",
    "description": "Tôm tươi hấp cách thủy cùng sả gừng thơm nồng giữ trọn độ ngọt tự nhiên.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111214",
        "name_vi": "Tôm tươi",
        "category": "seafood",
        "is_required": true,
        "grams": 300.0,
        "display_quantity": "300 g tôm nguyên vỏ",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111307",
        "name_vi": "Sả",
        "category": "spice",
        "is_required": true,
        "grams": 30.0,
        "display_quantity": "2 củ đập dập",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111216",
        "name_vi": "Gừng",
        "category": "spice",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "1 nhánh thái lát",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111311",
        "name_vi": "Chanh tươi",
        "category": "vegetable",
        "is_required": false,
        "grams": 20.0,
        "display_quantity": "1/2 quả làm muối chấm",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 4.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/3 muỗng cà phê",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Rửa sạch tôm cắt râu; đập dập sả và thái lát gừng lót đáy xửng hấp.",
        "estimated_minutes": 6
      },
      {
        "step_no": 2,
        "instruction": "Xếp tôm lên trên lớp sả gừng, hấp lửa lớn 7–8 phút cho tôm chín đỏ đều, dùng kèm muối tiêu chanh.",
        "estimated_minutes": 8
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/168573/nutrients",
          "https://fdc.nal.usda.gov/food-details/169231/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Sả chứa tinh dầu citral và hợp chất thực vật thơm tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/168155/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Chanh tươi giàu vitamin C và axit hữu cơ tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/175180/nutrients"
        ],
        "note": "Tôm tươi giàu đạm biển, selen và ít chất béo."
      }
    ],
    "usda_nutrition": {
      "kcal": 307.72,
      "protein_g": 61.47,
      "fat_g": 1.89,
      "carb_g": 13.65,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/175180/nutrients",
        "https://fdc.nal.usda.gov/food-details/168573/nutrients",
        "https://fdc.nal.usda.gov/food-details/169231/nutrients",
        "https://fdc.nal.usda.gov/food-details/168155/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/tom-hap-sa-gung",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222231": {
    "id": "22222222-2222-4222-8222-222222222231",
    "slug": "canh-chua-ca-ca-chua",
    "name_vi": "Canh chua cá nấu me cà chua",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 15,
    "total_minutes": 25,
    "cover_image_url": "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80",
    "description": "Canh chua cá nguyên con thanh vị me chua, cà chua chín và giá đỗ.",
    "country_code": "VN",
    "base_servings": 3,
    "servings": 3,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111215",
        "name_vi": "Cá nguyên con",
        "category": "seafood",
        "is_required": true,
        "grams": 400.0,
        "display_quantity": "1 con cắt khúc",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111101",
        "name_vi": "Cà chua",
        "category": "vegetable",
        "is_required": true,
        "grams": 160.0,
        "display_quantity": "2 quả bổ múi",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111320",
        "name_vi": "Me chua",
        "category": "spice",
        "is_required": true,
        "grams": 30.0,
        "display_quantity": "30 g me vắt",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111325",
        "name_vi": "Giá đỗ",
        "category": "vegetable",
        "is_required": false,
        "grams": 100.0,
        "display_quantity": "100 g",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111206",
        "name_vi": "Ớt",
        "category": "spice",
        "is_required": false,
        "grams": 5.0,
        "display_quantity": "1/2 quả",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 18.0,
        "display_quantity": "1.5 muỗng canh",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111109",
        "name_vi": "Đường",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 muỗng cà phê",
        "sort_order": 7
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 4.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 8
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Làm sạch cá cắt khúc; lọc nước cốt me chua; bổ múi cà chua và rửa giá đỗ.",
        "estimated_minutes": 10
      },
      {
        "step_no": 2,
        "instruction": "Đun sôi nước dùng với cốt me và cà chua, thả cá vào nấu chín 12 phút, nêm mắm đường muối rồi thêm giá đỗ và ớt.",
        "estimated_minutes": 15
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170457/nutrients",
          "https://fdc.nal.usda.gov/food-details/169918/nutrients",
          "https://fdc.nal.usda.gov/food-details/170106/nutrients"
        ],
        "note": "Cà chua cung cấp lycopene và vitamin C tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169655/nutrients"
        ],
        "note": "Đường cung cấp carbohydrate hấp thu nhanh (nên dùng điều độ)."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169211/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Giá đỗ giàu vitamin C, enzym thực vật và chất xơ."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/175159/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Cá nguyên con cung cấp đạm chất lượng cao và omega-3."
      }
    ],
    "usda_nutrition": {
      "kcal": 561.5,
      "protein_g": 86.61,
      "fat_g": 7.5,
      "carb_g": 42.01,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/175159/nutrients",
        "https://fdc.nal.usda.gov/food-details/170457/nutrients",
        "https://fdc.nal.usda.gov/food-details/169918/nutrients",
        "https://fdc.nal.usda.gov/food-details/169211/nutrients",
        "https://fdc.nal.usda.gov/food-details/170106/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients",
        "https://fdc.nal.usda.gov/food-details/169655/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/canh-chua-ca-ca-chua",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222232": {
    "id": "22222222-2222-4222-8222-222222222232",
    "slug": "ca-hap-gung-hanh-la",
    "name_vi": "Cá hấp gừng hành lá",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 18,
    "total_minutes": 28,
    "cover_image_url": "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80",
    "description": "Cá nguyên con hấp cách thủy với gừng sợi và hành lá khử tanh, giữ thịt mềm ngọt.",
    "country_code": "VN",
    "base_servings": 3,
    "servings": 3,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111215",
        "name_vi": "Cá nguyên con",
        "category": "seafood",
        "is_required": true,
        "grams": 450.0,
        "display_quantity": "1 con làm sạch khứa thân",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111216",
        "name_vi": "Gừng",
        "category": "spice",
        "is_required": true,
        "grams": 25.0,
        "display_quantity": "1 củ thái sợi",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": true,
        "grams": 25.0,
        "display_quantity": "3 nhánh cắt khúc",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111206",
        "name_vi": "Ớt",
        "category": "spice",
        "is_required": false,
        "grams": 6.0,
        "display_quantity": "1 quả thái sợi",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Khứa hai bên thân cá, ướp nước mắm, tiêu và nửa phần gừng sợi trong 10 phút.",
        "estimated_minutes": 10
      },
      {
        "step_no": 2,
        "instruction": "Hấp cách thủy 15 phút cho cá chín kỹ rồi rải hành lá, phần gừng còn lại và ớt lên hấp thêm 3 phút.",
        "estimated_minutes": 18
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169231/nutrients",
          "https://fdc.nal.usda.gov/food-details/170106/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Gừng tươi giàu gingerol hỗ trợ tiêu hóa và chống oxy hóa."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/175159/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Cá nguyên con cung cấp đạm chất lượng cao và omega-3."
      }
    ],
    "usda_nutrition": {
      "kcal": 472.67,
      "protein_g": 92.35,
      "fat_g": 7.98,
      "carb_g": 8.63,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/175159/nutrients",
        "https://fdc.nal.usda.gov/food-details/169231/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/170106/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/ca-hap-gung-hanh-la",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222233": {
    "id": "22222222-2222-4222-8222-222222222233",
    "slug": "ca-chien-sot-ca-chua",
    "name_vi": "Cá chiên sốt cà chua",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 18,
    "total_minutes": 28,
    "cover_image_url": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
    "description": "Cá chiên vàng giòn rưới sốt cà chua hành tỏi sánh đậm đưa cơm.",
    "country_code": "VN",
    "base_servings": 3,
    "servings": 3,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111215",
        "name_vi": "Cá nguyên con",
        "category": "seafood",
        "is_required": true,
        "grams": 400.0,
        "display_quantity": "1 con làm sạch",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111101",
        "name_vi": "Cà chua",
        "category": "vegetable",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "3 quả băm nhỏ",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 tép băm",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 15.0,
        "display_quantity": "2 nhánh",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 25.0,
        "display_quantity": "2.5 muỗng canh",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111109",
        "name_vi": "Đường",
        "category": "pantry",
        "is_required": true,
        "grams": 8.0,
        "display_quantity": "1.5 muỗng cà phê",
        "sort_order": 7
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Thấm khô cá rồi chiên vàng đều hai mặt trên chảo dầu nóng.",
        "estimated_minutes": 12
      },
      {
        "step_no": 2,
        "instruction": "Phi tỏi xào nhừ cà chua với nước mắm và đường, cho cá vào rim thấm sốt 6 phút rồi rắc hành lá.",
        "estimated_minutes": 16
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170457/nutrients",
          "https://fdc.nal.usda.gov/food-details/169230/nutrients"
        ],
        "note": "Cà chua cung cấp lycopene và vitamin C tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients",
          "https://fdc.nal.usda.gov/food-details/169655/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/175159/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Cá nguyên con cung cấp đạm chất lượng cao và omega-3."
      }
    ],
    "usda_nutrition": {
      "kcal": 696.91,
      "protein_g": 83.75,
      "fat_g": 32.28,
      "carb_g": 20.73,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/175159/nutrients",
        "https://fdc.nal.usda.gov/food-details/170457/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients",
        "https://fdc.nal.usda.gov/food-details/169655/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/ca-chien-sot-ca-chua",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222234": {
    "id": "22222222-2222-4222-8222-222222222234",
    "slug": "salad-dua-leo-ca-chua-kieu-au",
    "name_vi": "Salad dưa leo cà chua kiểu Âu",
    "cuisine_code": "EU",
    "prep_minutes": 10,
    "cook_minutes": 0,
    "total_minutes": 10,
    "cover_image_url": "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80",
    "description": "Salad tươi mát kiểu Địa Trung Hải gồm dưa leo, cà chua, xà lách và hành tây trộn dầu chanh trong 10 phút.",
    "country_code": "GR",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111207",
        "name_vi": "Dưa leo",
        "category": "vegetable",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "2 quả cắt lát",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111101",
        "name_vi": "Cà chua",
        "category": "vegetable",
        "is_required": true,
        "grams": 150.0,
        "display_quantity": "2 quả bổ múi",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111306",
        "name_vi": "Rau xà lách",
        "category": "vegetable",
        "is_required": true,
        "grams": 100.0,
        "display_quantity": "1 cây nhỏ",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111204",
        "name_vi": "Hành tây",
        "category": "vegetable",
        "is_required": false,
        "grams": 40.0,
        "display_quantity": "1/4 củ thái mỏng",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111311",
        "name_vi": "Chanh tươi",
        "category": "vegetable",
        "is_required": true,
        "grams": 20.0,
        "display_quantity": "1/2 quả vắt nước",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 3.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 7
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/3 muỗng cà phê",
        "sort_order": 8
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Rửa sạch để ráo dưa leo, cà chua, xà lách và hành tây; cắt miếng vừa ăn rồi trộn đều cùng nước cốt chanh, dầu ăn, muối tiêu.",
        "estimated_minutes": 10
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170457/nutrients",
          "https://fdc.nal.usda.gov/food-details/170000/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Cà chua cung cấp lycopene và vitamin C tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/168409/nutrients",
          "https://fdc.nal.usda.gov/food-details/169248/nutrients",
          "https://fdc.nal.usda.gov/food-details/168155/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Dưa leo nhiều nước, ít năng lượng, bổ sung chất xơ và vitamin K."
      }
    ],
    "usda_nutrition": {
      "kcal": 205.1,
      "protein_g": 4.77,
      "fat_g": 12.82,
      "carb_g": 23.09,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/168409/nutrients",
        "https://fdc.nal.usda.gov/food-details/170457/nutrients",
        "https://fdc.nal.usda.gov/food-details/169248/nutrients",
        "https://fdc.nal.usda.gov/food-details/170000/nutrients",
        "https://fdc.nal.usda.gov/food-details/168155/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/salad-dua-leo-ca-chua-kieu-au",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222235": {
    "id": "22222222-2222-4222-8222-222222222235",
    "slug": "tom-xao-dua-leo-hanh-tay",
    "name_vi": "Tôm xào dưa leo hành tây",
    "cuisine_code": "VN",
    "prep_minutes": 7,
    "cook_minutes": 7,
    "total_minutes": 14,
    "cover_image_url": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80",
    "description": "Tôm tươi săn ngọt xào giòn với dưa leo bỏ ruột và hành tây trong 14 phút.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111207",
        "name_vi": "Dưa leo",
        "category": "vegetable",
        "is_required": true,
        "grams": 220.0,
        "display_quantity": "2 quả bỏ ruột cắt lát",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111214",
        "name_vi": "Tôm tươi",
        "category": "seafood",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "200 g bóc vỏ",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111204",
        "name_vi": "Hành tây",
        "category": "vegetable",
        "is_required": true,
        "grams": 60.0,
        "display_quantity": "1/2 củ",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 tép băm",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Bỏ ruột dưa leo cắt lát dày để xào giòn; làm sạch tôm và cắt múi hành tây.",
        "estimated_minutes": 7
      },
      {
        "step_no": 2,
        "instruction": "Phi tỏi đảo tôm chín săn rồi cho dưa leo, hành tây vào xào lửa lớn 5 phút, nêm nước mắm.",
        "estimated_minutes": 7
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170000/nutrients",
          "https://fdc.nal.usda.gov/food-details/169230/nutrients"
        ],
        "note": "Hành tây giàu quercetin và hợp chất chống oxy hóa tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/168409/nutrients"
        ],
        "note": "Dưa leo nhiều nước, ít năng lượng, bổ sung chất xơ và vitamin K."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/175180/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Tôm tươi giàu đạm biển, selen và ít chất béo."
      }
    ],
    "usda_nutrition": {
      "kcal": 351.48,
      "protein_g": 43.43,
      "fat_g": 13.37,
      "carb_g": 17.26,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/168409/nutrients",
        "https://fdc.nal.usda.gov/food-details/175180/nutrients",
        "https://fdc.nal.usda.gov/food-details/170000/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/tom-xao-dua-leo-hanh-tay",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222236": {
    "id": "22222222-2222-4222-8222-222222222236",
    "slug": "canh-bap-cai-thit-heo-gung",
    "name_vi": "Canh bắp cải thịt heo gừng",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 12,
    "total_minutes": 20,
    "cover_image_url": "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80",
    "description": "Canh bắp cải ngọt mềm nấu thịt heo băm và gừng thái sợi ấm bụng.",
    "country_code": "VN",
    "base_servings": 3,
    "servings": 3,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111208",
        "name_vi": "Bắp cải",
        "category": "vegetable",
        "is_required": true,
        "grams": 300.0,
        "display_quantity": "1/4 bắp cắt khúc",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111213",
        "name_vi": "Thịt heo sống",
        "category": "protein",
        "is_required": true,
        "grams": 150.0,
        "display_quantity": "150 g băm",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111216",
        "name_vi": "Gừng",
        "category": "spice",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "1 nhánh thái sợi",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 10.0,
        "display_quantity": "1 nhánh",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 5.0,
        "display_quantity": "1 muỗng cà phê",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Rửa cắt khúc bắp cải; ướp thịt heo băm với chút nước mắm và gừng sợi.",
        "estimated_minutes": 8
      },
      {
        "step_no": 2,
        "instruction": "Đun sôi nước, thả thịt viên chín tới rồi cho bắp cải vào nấu mềm 8 phút, nêm muối và rắc hành lá.",
        "estimated_minutes": 12
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169231/nutrients"
        ],
        "note": "Gừng tươi giàu gingerol hỗ trợ tiêu hóa và chống oxy hóa."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169975/nutrients",
          "https://fdc.nal.usda.gov/food-details/170005/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Bắp cải giàu chất xơ hòa tan, vitamin C và vitamin K."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/167820/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Thịt heo nạc giàu protein và vitamin nhóm B."
      }
    ],
    "usda_nutrition": {
      "kcal": 305.8,
      "protein_g": 36.85,
      "fat_g": 8.9,
      "carb_g": 20.63,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/169975/nutrients",
        "https://fdc.nal.usda.gov/food-details/167820/nutrients",
        "https://fdc.nal.usda.gov/food-details/169231/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/canh-bap-cai-thit-heo-gung",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222237": {
    "id": "22222222-2222-4222-8222-222222222237",
    "slug": "bap-cai-cuon-thit-hap",
    "name_vi": "Bắp cải cuộn thịt hấp",
    "cuisine_code": "VN",
    "prep_minutes": 15,
    "cook_minutes": 15,
    "total_minutes": 30,
    "cover_image_url": "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80",
    "description": "Lá bắp cải chần mềm cuộn nhân thịt heo nấm băm hấp thanh đạm ít dầu mỡ.",
    "country_code": "VN",
    "base_servings": 3,
    "servings": 3,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111208",
        "name_vi": "Bắp cải",
        "category": "vegetable",
        "is_required": true,
        "grams": 280.0,
        "display_quantity": "8 lá bắp cải lớn",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111213",
        "name_vi": "Thịt heo sống",
        "category": "protein",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "200 g băm",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111210",
        "name_vi": "Nấm",
        "category": "vegetable",
        "is_required": true,
        "grams": 80.0,
        "display_quantity": "80 g băm nhỏ",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111203",
        "name_vi": "Cà rốt",
        "category": "vegetable",
        "is_required": false,
        "grams": 50.0,
        "display_quantity": "1/3 củ băm nhỏ",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "3 nhánh chần buộc cuộn",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 7
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Chần mềm lá bắp cải và hành lá; trộn nhân thịt heo, nấm, cà rốt, nước mắm, tiêu rồi cuộn chặt.",
        "estimated_minutes": 15
      },
      {
        "step_no": 2,
        "instruction": "Hấp cách thủy lửa vừa 15 phút đến khi nhân thịt chín kỹ.",
        "estimated_minutes": 15
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170393/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Cà rốt giàu beta-carotene hỗ trợ thị lực và chống oxy hóa."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169975/nutrients",
          "https://fdc.nal.usda.gov/food-details/169251/nutrients",
          "https://fdc.nal.usda.gov/food-details/170005/nutrients"
        ],
        "note": "Bắp cải giàu chất xơ hòa tan, vitamin C và vitamin K."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/167820/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Thịt heo nạc giàu protein và vitamin nhóm B."
      }
    ],
    "usda_nutrition": {
      "kcal": 407.42,
      "protein_g": 50.31,
      "fat_g": 12.09,
      "carb_g": 26.38,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/169975/nutrients",
        "https://fdc.nal.usda.gov/food-details/167820/nutrients",
        "https://fdc.nal.usda.gov/food-details/169251/nutrients",
        "https://fdc.nal.usda.gov/food-details/170393/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/bap-cai-cuon-thit-hap",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222238": {
    "id": "22222222-2222-4222-8222-222222222238",
    "slug": "ga-xao-ot-chuong-hanh-tay",
    "name_vi": "Gà xào ớt chuông hành tây",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 10,
    "total_minutes": 18,
    "cover_image_url": "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&w=800&q=80",
    "description": "Thịt gà xào mềm cùng ớt chuông giòn ngọt và hành tây đậm đà trong 18 phút.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111212",
        "name_vi": "Thịt gà sống",
        "category": "protein",
        "is_required": true,
        "grams": 250.0,
        "display_quantity": "250 g cắt miếng",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111218",
        "name_vi": "Ớt chuông",
        "category": "vegetable",
        "is_required": true,
        "grams": 160.0,
        "display_quantity": "1 quả cắt miếng",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111204",
        "name_vi": "Hành tây",
        "category": "vegetable",
        "is_required": true,
        "grams": 80.0,
        "display_quantity": "1/2 củ bổ múi",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 tép băm",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/3 muỗng cà phê",
        "sort_order": 7
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Cắt miếng thịt gà ướp nhẹ nước mắm tiêu; cắt vuông ớt chuông và hành tây.",
        "estimated_minutes": 8
      },
      {
        "step_no": 2,
        "instruction": "Phi thơm tỏi, xào gà săn chín rồi đảo nhanh ớt chuông và hành tây 4 phút giữ độ giòn.",
        "estimated_minutes": 10
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170427/nutrients",
          "https://fdc.nal.usda.gov/food-details/170000/nutrients",
          "https://fdc.nal.usda.gov/food-details/169230/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Ớt chuông rất giàu vitamin C và carotenoid chống oxy hóa."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171077/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Thịt gà sống giàu protein nạc, ít chất béo bão hòa."
      }
    ],
    "usda_nutrition": {
      "kcal": 503.8,
      "protein_g": 60.17,
      "fat_g": 19.23,
      "carb_g": 22.14,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/171077/nutrients",
        "https://fdc.nal.usda.gov/food-details/170427/nutrients",
        "https://fdc.nal.usda.gov/food-details/170000/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/ga-xao-ot-chuong-hanh-tay",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222239": {
    "id": "22222222-2222-4222-8222-222222222239",
    "slug": "trung-chien-ot-chuong-kieu-my",
    "name_vi": "Trứng chiên ớt chuông hành tây kiểu Mỹ",
    "cuisine_code": "US",
    "prep_minutes": 5,
    "cook_minutes": 7,
    "total_minutes": 12,
    "cover_image_url": "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80",
    "description": "Món Omelette bữa sáng kiểu Mỹ nhanh gọn 12 phút với trứng gà, ớt chuông và bơ lạt.",
    "country_code": "US",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111102",
        "name_vi": "Trứng gà",
        "category": "protein",
        "is_required": true,
        "grams": 180.0,
        "display_quantity": "3 quả",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111218",
        "name_vi": "Ớt chuông",
        "category": "vegetable",
        "is_required": true,
        "grams": 100.0,
        "display_quantity": "1/2 quả thái hạt lựu",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111204",
        "name_vi": "Hành tây",
        "category": "vegetable",
        "is_required": true,
        "grams": 50.0,
        "display_quantity": "1/4 củ thái nhỏ",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111303",
        "name_vi": "Bơ lạt",
        "category": "other",
        "is_required": true,
        "grams": 15.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 3.0,
        "display_quantity": "1/3 muỗng cà phê",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/3 muỗng cà phê",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Đánh tan trứng gà với muối và tiêu xay; thái hạt lựu ớt chuông và hành tây.",
        "estimated_minutes": 5
      },
      {
        "step_no": 2,
        "instruction": "Đun chảy bơ lạt xào mềm ớt chuông hành tây rồi đổ trứng tráng chín vàng đều hai mặt.",
        "estimated_minutes": 7
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170427/nutrients",
          "https://fdc.nal.usda.gov/food-details/170000/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Ớt chuông rất giàu vitamin C và carotenoid chống oxy hóa."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/173430/nutrients"
        ],
        "note": "Bơ lạt cung cấp năng lượng cô đặc và vitamin A hòa tan chất béo."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Muối ăn cung cấp natri điện giải (khuyến nghị dùng vừa phải)."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171287/nutrients"
        ],
        "note": "Trứng gà cung cấp protein hoàn chỉnh và choline."
      }
    ],
    "usda_nutrition": {
      "kcal": 417.77,
      "protein_g": 24.48,
      "fat_g": 29.7,
      "carb_g": 13.28,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/171287/nutrients",
        "https://fdc.nal.usda.gov/food-details/170427/nutrients",
        "https://fdc.nal.usda.gov/food-details/170000/nutrients",
        "https://fdc.nal.usda.gov/food-details/173430/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/trung-chien-ot-chuong-kieu-my",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222240": {
    "id": "22222222-2222-4222-8222-222222222240",
    "slug": "canh-suon-heo-bi-do-ca-rot",
    "name_vi": "Canh sườn heo bí đỏ cà rốt",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 35,
    "total_minutes": 45,
    "cover_image_url": "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80",
    "description": "Canh hầm bổ dưỡng từ sườn heo ninh mềm với bí đỏ bùi ngọt và cà rốt.",
    "country_code": "VN",
    "base_servings": 4,
    "servings": 4,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111321",
        "name_vi": "Sườn heo",
        "category": "protein",
        "is_required": true,
        "grams": 350.0,
        "display_quantity": "350 g chặt khúc",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111314",
        "name_vi": "Bí đỏ",
        "category": "vegetable",
        "is_required": true,
        "grams": 250.0,
        "display_quantity": "250 g cắt khối",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111203",
        "name_vi": "Cà rốt",
        "category": "vegetable",
        "is_required": true,
        "grams": 120.0,
        "display_quantity": "1 củ cắt khoanh",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 15.0,
        "display_quantity": "2 nhánh",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 6.0,
        "display_quantity": "1 muỗng cà phê",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Chần sơ sườn heo rửa sạch; gọt vỏ cắt miếng vừa ăn bí đỏ và cà rốt.",
        "estimated_minutes": 10
      },
      {
        "step_no": 2,
        "instruction": "Ninh sườn 20 phút cho mềm rồi thêm cà rốt và bí đỏ hầm thêm 15 phút, nêm muối mắm và hành lá.",
        "estimated_minutes": 35
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/168448/nutrients",
          "https://fdc.nal.usda.gov/food-details/170393/nutrients"
        ],
        "note": "Bí đỏ giàu beta-carotene, chất xơ và kali."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/167847/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Sườn heo giàu đạm động vật, sắt và kẽm."
      }
    ],
    "usda_nutrition": {
      "kcal": 1092.0,
      "protein_g": 73.0,
      "fat_g": 75.47,
      "carb_g": 29.21,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/167847/nutrients",
        "https://fdc.nal.usda.gov/food-details/168448/nutrients",
        "https://fdc.nal.usda.gov/food-details/170393/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/canh-suon-heo-bi-do-ca-rot",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222241": {
    "id": "22222222-2222-4222-8222-222222222241",
    "slug": "ca-rot-xao-dau-que-thit-heo",
    "name_vi": "Cà rốt xào đậu que thịt heo",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 10,
    "total_minutes": 18,
    "cover_image_url": "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80",
    "description": "Đậu que và cà rốt xào giòn ngọt cùng thịt heo thái mỏng giàu chất xơ.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111322",
        "name_vi": "Đậu que",
        "category": "vegetable",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "200 g tước xơ cắt khúc",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111203",
        "name_vi": "Cà rốt",
        "category": "vegetable",
        "is_required": true,
        "grams": 100.0,
        "display_quantity": "1 củ thái sợi dày",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111213",
        "name_vi": "Thịt heo sống",
        "category": "protein",
        "is_required": true,
        "grams": 150.0,
        "display_quantity": "150 g thái mỏng",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 tép băm",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 3.0,
        "display_quantity": "1/2 muỗng cà phê",
        "sort_order": 7
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Sơ chế cắt khúc đậu que, cà rốt và thái mỏng thịt heo ướp chút nước mắm.",
        "estimated_minutes": 8
      },
      {
        "step_no": 2,
        "instruction": "Phi thơm tỏi, đảo săn thịt heo rồi cho cà rốt và đậu que vào xào chín giòn 8 phút.",
        "estimated_minutes": 10
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170393/nutrients",
          "https://fdc.nal.usda.gov/food-details/169230/nutrients"
        ],
        "note": "Cà rốt giàu beta-carotene hỗ trợ thị lực và chống oxy hóa."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169961/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Đậu que giàu chất xơ, vitamin C và folate."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/167820/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Thịt heo nạc giàu protein và vitamin nhóm B."
      }
    ],
    "usda_nutrition": {
      "kcal": 441.98,
      "protein_g": 37.83,
      "fat_g": 21.22,
      "carb_g": 27.19,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/169961/nutrients",
        "https://fdc.nal.usda.gov/food-details/170393/nutrients",
        "https://fdc.nal.usda.gov/food-details/167820/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/ca-rot-xao-dau-que-thit-heo",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222242": {
    "id": "22222222-2222-4222-8222-222222222242",
    "slug": "canh-khoai-tay-ca-rot-thit-bam",
    "name_vi": "Canh khoai tây cà rốt thịt băm",
    "cuisine_code": "VN",
    "prep_minutes": 10,
    "cook_minutes": 15,
    "total_minutes": 25,
    "cover_image_url": "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80",
    "description": "Canh khoai tây cà rốt ninh mềm cùng thịt heo băm ngọt nước trong 25 phút.",
    "country_code": "VN",
    "base_servings": 3,
    "servings": 3,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111202",
        "name_vi": "Khoai tây",
        "category": "vegetable",
        "is_required": true,
        "grams": 250.0,
        "display_quantity": "2 củ cắt khối",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111203",
        "name_vi": "Cà rốt",
        "category": "vegetable",
        "is_required": true,
        "grams": 120.0,
        "display_quantity": "1 củ cắt khoanh",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111213",
        "name_vi": "Thịt heo sống",
        "category": "protein",
        "is_required": true,
        "grams": 150.0,
        "display_quantity": "150 g băm",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 15.0,
        "display_quantity": "2 nhánh",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 5.0,
        "display_quantity": "1 muỗng cà phê",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 6
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Gọt vỏ cắt khối khoai tây và cà rốt; ướp thịt băm với chút nước mắm.",
        "estimated_minutes": 10
      },
      {
        "step_no": 2,
        "instruction": "Xào sơ thịt băm, thêm nước đun sôi rồi cho khoai tây và cà rốt vào nấu mềm 15 phút, nêm muối và rắc hành lá.",
        "estimated_minutes": 15
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170393/nutrients"
        ],
        "note": "Cà rốt giàu beta-carotene hỗ trợ thị lực và chống oxy hóa."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170026/nutrients"
        ],
        "note": "Khoai tây cung cấp tinh bột phức và kali."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/167820/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Thịt heo nạc giàu protein và vitamin nhóm B."
      }
    ],
    "usda_nutrition": {
      "kcal": 464.5,
      "protein_g": 39.12,
      "fat_g": 9.03,
      "carb_g": 56.69,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/170026/nutrients",
        "https://fdc.nal.usda.gov/food-details/170393/nutrients",
        "https://fdc.nal.usda.gov/food-details/167820/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/canh-khoai-tay-ca-rot-thit-bam",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222243": {
    "id": "22222222-2222-4222-8222-222222222243",
    "slug": "sup-bap-ngot-thit-ga-trung",
    "name_vi": "Súp bắp ngọt thịt gà trứng",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 12,
    "total_minutes": 20,
    "cover_image_url": "https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=800&q=80",
    "description": "Súp gà xé bắp ngọt và trứng vân mây ấm nóng giàu đạm trong 20 phút.",
    "country_code": "VN",
    "base_servings": 3,
    "servings": 3,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111219",
        "name_vi": "Bắp ngọt",
        "category": "vegetable",
        "is_required": true,
        "grams": 200.0,
        "display_quantity": "1 trái tách hạt",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111212",
        "name_vi": "Thịt gà sống",
        "category": "protein",
        "is_required": true,
        "grams": 180.0,
        "display_quantity": "180 g luộc xé sợi",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111102",
        "name_vi": "Trứng gà",
        "category": "protein",
        "is_required": true,
        "grams": 60.0,
        "display_quantity": "1 quả đánh tan",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111203",
        "name_vi": "Cà rốt",
        "category": "vegetable",
        "is_required": false,
        "grams": 60.0,
        "display_quantity": "1/2 củ thái hạt lựu",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": false,
        "grams": 10.0,
        "display_quantity": "1 nhánh",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111106",
        "name_vi": "Muối",
        "category": "pantry",
        "is_required": true,
        "grams": 5.0,
        "display_quantity": "1 muỗng cà phê",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111110",
        "name_vi": "Tiêu xay",
        "category": "pantry",
        "is_required": true,
        "grams": 2.0,
        "display_quantity": "1/3 muỗng cà phê",
        "sort_order": 7
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Luộc chín thịt gà rồi xé sợi nhỏ, giữ lại nước luộc; tách hạt bắp ngọt và thái hạt lựu cà rốt.",
        "estimated_minutes": 8
      },
      {
        "step_no": 2,
        "instruction": "Đun sôi nước dùng với bắp ngọt và cà rốt 8 phút, cho thịt gà vào rồi rót trứng đánh tan khuấy đều tạo vân, nêm muối tiêu.",
        "estimated_minutes": 12
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170393/nutrients",
          "https://fdc.nal.usda.gov/food-details/170931/nutrients"
        ],
        "note": "Cà rốt giàu beta-carotene hỗ trợ thị lực và chống oxy hóa."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169998/nutrients"
        ],
        "note": "Bắp ngọt bổ sung chất xơ và năng lượng tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients",
          "https://fdc.nal.usda.gov/food-details/173468/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171077/nutrients",
          "https://fdc.nal.usda.gov/food-details/171287/nutrients"
        ],
        "note": "Thịt gà sống giàu protein nạc, ít chất béo bão hòa."
      }
    ],
    "usda_nutrition": {
      "kcal": 507.22,
      "protein_g": 55.52,
      "fat_g": 13.35,
      "carb_g": 45.59,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/169998/nutrients",
        "https://fdc.nal.usda.gov/food-details/171077/nutrients",
        "https://fdc.nal.usda.gov/food-details/171287/nutrients",
        "https://fdc.nal.usda.gov/food-details/170393/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/173468/nutrients",
        "https://fdc.nal.usda.gov/food-details/170931/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/sup-bap-ngot-thit-ga-trung",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222244": {
    "id": "22222222-2222-4222-8222-222222222244",
    "slug": "muc-xao-ot-chuong-hanh-tay",
    "name_vi": "Mực tươi xào ớt chuông hành tây",
    "cuisine_code": "VN",
    "prep_minutes": 7,
    "cook_minutes": 8,
    "total_minutes": 15,
    "cover_image_url": "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80",
    "description": "Mực tươi giòn sần sật xào lửa lớn cùng ớt chuông, hành tây và gừng thơm trong 15 phút.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111315",
        "name_vi": "Mực tươi",
        "category": "seafood",
        "is_required": true,
        "grams": 280.0,
        "display_quantity": "280 g làm sạch khứa vảy",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111218",
        "name_vi": "Ớt chuông",
        "category": "vegetable",
        "is_required": true,
        "grams": 140.0,
        "display_quantity": "1 quả cắt miếng",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111204",
        "name_vi": "Hành tây",
        "category": "vegetable",
        "is_required": true,
        "grams": 80.0,
        "display_quantity": "1/2 củ bổ múi",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111216",
        "name_vi": "Gừng",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "3 lát thái sợi",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 tép băm",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 7
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Làm sạch mực khứa vảy rồng, trụng nhanh nước sôi có gừng cho giòn; cắt miếng ớt chuông và hành tây.",
        "estimated_minutes": 7
      },
      {
        "step_no": 2,
        "instruction": "Phi thơm tỏi, xào nhanh mực cùng ớt chuông và hành tây lửa lớn 5 phút, nêm nước mắm vừa ăn.",
        "estimated_minutes": 8
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170427/nutrients",
          "https://fdc.nal.usda.gov/food-details/170000/nutrients",
          "https://fdc.nal.usda.gov/food-details/169231/nutrients",
          "https://fdc.nal.usda.gov/food-details/169230/nutrients"
        ],
        "note": "Ớt chuông rất giàu vitamin C và carotenoid chống oxy hóa."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/174222/nutrients",
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Mực tươi giàu đạm biển nạc, vitamin B12 và khoáng chất."
      }
    ],
    "usda_nutrition": {
      "kcal": 458.48,
      "protein_g": 47.22,
      "fat_g": 16.49,
      "carb_g": 29.99,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/174222/nutrients",
        "https://fdc.nal.usda.gov/food-details/170427/nutrients",
        "https://fdc.nal.usda.gov/food-details/170000/nutrients",
        "https://fdc.nal.usda.gov/food-details/169231/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/muc-xao-ot-chuong-hanh-tay",
    "content_license": "CC-BY-4.0"
  },
  "22222222-2222-4222-8222-222222222245": {
    "id": "22222222-2222-4222-8222-222222222245",
    "slug": "ca-tim-nuong-mo-hanh-dau-phong",
    "name_vi": "Cà tím nướng mỡ hành đậu phộng",
    "cuisine_code": "VN",
    "prep_minutes": 8,
    "cook_minutes": 20,
    "total_minutes": 28,
    "cover_image_url": "https://images.unsplash.com/photo-1495195134817-aeb325a55b65?auto=format&fit=crop&w=800&q=80",
    "description": "Cà tím nướng mềm thơm phủ mỡ hành xanh mướt, đậu phộng rang giòn và nước mắm tỏi ớt.",
    "country_code": "VN",
    "base_servings": 2,
    "servings": 2,
    "ingredients": [
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111324",
        "name_vi": "Cà tím",
        "category": "vegetable",
        "is_required": true,
        "grams": 350.0,
        "display_quantity": "2 quả lớn",
        "sort_order": 1
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111105",
        "name_vi": "Hành lá",
        "category": "spice",
        "is_required": true,
        "grams": 30.0,
        "display_quantity": "4 nhánh cắt nhỏ",
        "sort_order": 2
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111327",
        "name_vi": "Đậu phộng",
        "category": "protein",
        "is_required": false,
        "grams": 25.0,
        "display_quantity": "25 g rang giã dập",
        "sort_order": 3
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111205",
        "name_vi": "Tỏi",
        "category": "spice",
        "is_required": true,
        "grams": 10.0,
        "display_quantity": "2 tép băm",
        "sort_order": 4
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111206",
        "name_vi": "Ớt",
        "category": "spice",
        "is_required": false,
        "grams": 6.0,
        "display_quantity": "1 quả băm",
        "sort_order": 5
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111108",
        "name_vi": "Dầu ăn",
        "category": "pantry",
        "is_required": true,
        "grams": 20.0,
        "display_quantity": "2 muỗng canh",
        "sort_order": 6
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111107",
        "name_vi": "Nước mắm",
        "category": "pantry",
        "is_required": true,
        "grams": 12.0,
        "display_quantity": "1 muỗng canh",
        "sort_order": 7
      },
      {
        "ingredient_id": "11111111-1111-4111-8111-111111111109",
        "name_vi": "Đường",
        "category": "pantry",
        "is_required": true,
        "grams": 8.0,
        "display_quantity": "1.5 muỗng cà phê",
        "sort_order": 8
      }
    ],
    "steps": [
      {
        "step_no": 1,
        "instruction": "Rửa sạch cà tím, xiên vài lỗ nhỏ rồi nướng ở 200 độ C trong 20 phút đến khi mềm thơm.",
        "estimated_minutes": 20
      },
      {
        "step_no": 2,
        "instruction": "Làm nóng dầu ăn rưới vào hành lá tạo mỡ hành; xẻ đôi cà tím, chan mỡ hành, nước mắm pha tỏi ớt đường và rắc đậu phộng.",
        "estimated_minutes": 8
      }
    ],
    "nutrition_evidence": [
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333304",
          "code": "ANTIOXIDANT_LYCOPENE",
          "name_vi": "Giàu chất chống oxy hóa",
          "description": "Chứa hợp chất thực vật như lycopene và beta-carotene.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/169228/nutrients",
          "https://fdc.nal.usda.gov/food-details/169230/nutrients",
          "https://fdc.nal.usda.gov/food-details/170106/nutrients"
        ],
        "note": "Cà tím giàu chất xơ và anthocyanin chống oxy hóa ở vỏ."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333305",
          "code": "COMPLEX_CARB_ENERGY",
          "name_vi": "Nguồn tinh bột cung cấp năng lượng",
          "description": "Cung cấp carbohydrate phục vụ hoạt động thể chất hằng ngày.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/171028/nutrients",
          "https://fdc.nal.usda.gov/food-details/169655/nutrients"
        ],
        "note": "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333303",
          "code": "HIGH_FIBER_VITAMIN",
          "name_vi": "Giàu chất xơ và vitamin",
          "description": "Hỗ trợ tiêu hóa và bổ sung vi chất tự nhiên từ rau củ tươi.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/170005/nutrients"
        ],
        "note": "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333302",
          "code": "HIGH_PROTEIN_ANIMAL",
          "name_vi": "Giàu đạm động vật",
          "description": "Cung cấp axit amin thiết yếu từ thịt, cá, trứng và hải sản.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/172235/nutrients"
        ],
        "note": "Nước mắm truyền thống cung cấp axit amin từ cá lên men."
      },
      {
        "tag": {
          "id": "33333333-3333-4333-8333-333333333301",
          "code": "HIGH_PROTEIN_PLANT",
          "name_vi": "Giàu đạm thực vật",
          "description": "Cung cấp protein thực vật lành mạnh từ họ đậu.",
          "is_active": true
        },
        "source_urls": [
          "https://fdc.nal.usda.gov/food-details/172430/nutrients"
        ],
        "note": "Đậu phộng giàu đạm thực vật và chất béo không bão hòa."
      }
    ],
    "usda_nutrition": {
      "kcal": 468.11,
      "protein_g": 11.79,
      "fat_g": 33.07,
      "carb_g": 39.08,
      "source_urls": [
        "https://fdc.nal.usda.gov/food-details/169228/nutrients",
        "https://fdc.nal.usda.gov/food-details/170005/nutrients",
        "https://fdc.nal.usda.gov/food-details/172430/nutrients",
        "https://fdc.nal.usda.gov/food-details/169230/nutrients",
        "https://fdc.nal.usda.gov/food-details/170106/nutrients",
        "https://fdc.nal.usda.gov/food-details/171028/nutrients",
        "https://fdc.nal.usda.gov/food-details/172235/nutrients",
        "https://fdc.nal.usda.gov/food-details/169655/nutrients"
      ],
      "scaling_factor": 1.0,
      "scaling_warning_vi": null
    },
    "nutrition_disclaimer_vi": "Thông tin dinh dưỡng chỉ mang tính tham khảo ở mức nguyên liệu/công thức chuẩn, kết quả thực tế phụ thuộc khối lượng và cách chế biến. Hệ thống không thay thế tư vấn y tế, dinh dưỡng lâm sàng và không cam kết miễn trừ dị ứng tuyệt đối.",
    "source_name": "FoodVision Editorial",
    "source_url": "https://foodvision.local/recipes/ca-tim-nuong-mo-hanh-dau-phong",
    "content_license": "CC-BY-4.0"
  }
};

const FALLBACK_ING_BY_ID = new Map(
  MOCK_ALL_INGREDIENTS.map((item) => [item.id, item.name_vi] as const)
);

export function getIngredientNameById(
  ingredientId: string,
  knownIngredients?: Ingredient[]
): string {
  if (knownIngredients && knownIngredients.length > 0) {
    const found = knownIngredients.find((item) => item.id === ingredientId);
    if (found) return found.name_vi;
  }
  return (
    FALLBACK_ING_BY_ID.get(ingredientId) ??
    `Nguyên liệu (${ingredientId.slice(0, 6)})`
  );
}
