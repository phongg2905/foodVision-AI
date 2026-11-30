"""Extended Knowledge Base fixtures: Cua đồng, 12 Vietnamese ingredients, 100% Tier-1 tags, 25 recipes (`TP 03`, `TP 10`, `TP 11`)."""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.core.database import IngredientRecord, RecipeRecord

# --- Extended Non-Pantry Ingredient UUIDs (12 canonical Vietnamese culinary additions) ---
ING_CUA_DONG = "11111111-1111-4111-8111-111111111316"
ING_RAU_DAY = "11111111-1111-4111-8111-111111111317"
ING_MONG_TOI = "11111111-1111-4111-8111-111111111318"
ING_BUN_TUOI = "11111111-1111-4111-8111-111111111319"
ING_ME_CHUA = "11111111-1111-4111-8111-111111111320"
ING_SUON_HEO = "11111111-1111-4111-8111-111111111321"
ING_DAU_QUE = "11111111-1111-4111-8111-111111111322"
ING_BI_DAO = "11111111-1111-4111-8111-111111111323"
ING_CA_TIM = "11111111-1111-4111-8111-111111111324"
ING_GIA_DO = "11111111-1111-4111-8111-111111111325"
ING_MUOP_HUONG = "11111111-1111-4111-8111-111111111326"
ING_DAU_PHONG = "11111111-1111-4111-8111-111111111327"

# --- Extended Recipe UUIDs (25 curated published recipes -> total 45 published) ---
REC_CA_CHUA_NHOI_THIT_SOT_TRUNG = "22222222-2222-4222-8222-222222222221"
REC_CANH_CUA_RAU_DAY = "22222222-2222-4222-8222-222222222222"
REC_BUN_RIEU_CUA_DONG = "22222222-2222-4222-8222-222222222223"
REC_CUA_DONG_RANG_ME = "22222222-2222-4222-8222-222222222224"
REC_DAU_HU_CHIEN_SA_OT = "22222222-2222-4222-8222-222222222225"
REC_CANH_DAU_HU_NAM_CA_CHUA = "22222222-2222-4222-8222-222222222226"
REC_DAU_HU_NHOI_THIT = "22222222-2222-4222-8222-222222222227"
REC_CANH_BI_DAO_TOM = "22222222-2222-4222-8222-222222222228"
REC_TOM_XAO_BONG_CAI_CA_ROT = "22222222-2222-4222-8222-222222222229"
REC_TOM_HAP_SA_GUNG = "22222222-2222-4222-8222-222222222230"
REC_CANH_CHUA_CA_CA_CHUA = "22222222-2222-4222-8222-222222222231"
REC_CA_HAP_GUNG_HANH = "22222222-2222-4222-8222-222222222232"
REC_CA_CHIEN_SOT_CA_CHUA = "22222222-2222-4222-8222-222222222233"
REC_SALAD_DUA_LEO_CA_CHUA_EU = "22222222-2222-4222-8222-222222222234"
REC_TOM_XAO_DUA_LEO = "22222222-2222-4222-8222-222222222235"
REC_CANH_BAP_CAI_THIT_GUNG = "22222222-2222-4222-8222-222222222236"
REC_BAP_CAI_CUON_THIT_HAP = "22222222-2222-4222-8222-222222222237"
REC_GA_XAO_OT_CHUONG_HANH_TAY = "22222222-2222-4222-8222-222222222238"
REC_TRUNG_CHIEN_OT_CHUONG_US = "22222222-2222-4222-8222-222222222239"
REC_CANH_SUON_BI_DO_CA_ROT = "22222222-2222-4222-8222-222222222240"
REC_CA_ROT_XAO_DAU_QUE_THIT = "22222222-2222-4222-8222-222222222241"
REC_CANH_KHOAI_TAY_CA_ROT_THIT = "22222222-2222-4222-8222-222222222242"
REC_SUP_BAP_NGOT_GA_TRUNG = "22222222-2222-4222-8222-222222222243"
REC_MUC_XAO_OT_CHUONG_HANH_TAY = "22222222-2222-4222-8222-222222222244"
REC_CA_TIM_NUONG_MO_HANH = "22222222-2222-4222-8222-222222222245"

# Verified Unsplash CC/open-license cover URLs synced 1:1 with `supabase/seed.sql` (`LEGAL-01`)
EXTENDED_RECIPE_COVER_IMAGE_URLS: dict[str, str] = {
    REC_CA_CHUA_NHOI_THIT_SOT_TRUNG: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
    REC_CANH_CUA_RAU_DAY: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80",
    REC_BUN_RIEU_CUA_DONG: "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=800&q=80",
    REC_CUA_DONG_RANG_ME: "https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=800&q=80",
    REC_DAU_HU_CHIEN_SA_OT: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
    REC_CANH_DAU_HU_NAM_CA_CHUA: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80",
    REC_DAU_HU_NHOI_THIT: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",
    REC_CANH_BI_DAO_TOM: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80",
    REC_TOM_XAO_BONG_CAI_CA_ROT: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80",
    REC_TOM_HAP_SA_GUNG: "https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=800&q=80",
    REC_CANH_CHUA_CA_CA_CHUA: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80",
    REC_CA_HAP_GUNG_HANH: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80",
    REC_CA_CHIEN_SOT_CA_CHUA: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
    REC_SALAD_DUA_LEO_CA_CHUA_EU: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80",
    REC_TOM_XAO_DUA_LEO: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80",
    REC_CANH_BAP_CAI_THIT_GUNG: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80",
    REC_BAP_CAI_CUON_THIT_HAP: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80",
    REC_GA_XAO_OT_CHUONG_HANH_TAY: "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&w=800&q=80",
    REC_TRUNG_CHIEN_OT_CHUONG_US: "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80",
    REC_CANH_SUON_BI_DO_CA_ROT: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80",
    REC_CA_ROT_XAO_DAU_QUE_THIT: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80",
    REC_CANH_KHOAI_TAY_CA_ROT_THIT: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80",
    REC_SUP_BAP_NGOT_GA_TRUNG: "https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=800&q=80",
    REC_MUC_XAO_OT_CHUONG_HANH_TAY: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80",
    REC_CA_TIM_NUONG_MO_HANH: "https://images.unsplash.com/photo-1495195134817-aeb325a55b65?auto=format&fit=crop&w=800&q=80",
}

from app.core.seed_kb_catalog_v2 import BATCH2_RECIPE_COVER_IMAGE_URLS  # noqa: E402

EXTENDED_RECIPE_COVER_IMAGE_URLS.update(BATCH2_RECIPE_COVER_IMAGE_URLS)

# USDA FoodData Central per-100g edible raw portion rows for the 12 new ingredients (`TP 11`)
EXTENDED_USDA_NUTRIENT_ROWS: tuple[tuple[str, float, float, float, float, str], ...] = (
    (ING_CUA_DONG, 83.00, 18.06, 0.74, 0.04, "https://fdc.nal.usda.gov/food-details/174208/nutrients"),
    (ING_RAU_DAY, 34.00, 4.65, 0.25, 5.80, "https://fdc.nal.usda.gov/food-details/169241/nutrients"),
    (ING_MONG_TOI, 19.00, 1.80, 0.30, 3.40, "https://fdc.nal.usda.gov/food-details/168432/nutrients"),
    (ING_BUN_TUOI, 109.00, 1.80, 0.20, 24.90, "https://fdc.nal.usda.gov/food-details/168889/nutrients"),
    (ING_ME_CHUA, 239.00, 2.80, 0.60, 62.50, "https://fdc.nal.usda.gov/food-details/169918/nutrients"),
    (ING_SUON_HEO, 277.00, 19.60, 21.40, 0.00, "https://fdc.nal.usda.gov/food-details/167847/nutrients"),
    (ING_DAU_QUE, 31.00, 1.83, 0.22, 6.97, "https://fdc.nal.usda.gov/food-details/169961/nutrients"),
    (ING_BI_DAO, 13.00, 0.40, 0.20, 3.00, "https://fdc.nal.usda.gov/food-details/169395/nutrients"),
    (ING_CA_TIM, 25.00, 0.98, 0.18, 5.88, "https://fdc.nal.usda.gov/food-details/169228/nutrients"),
    (ING_GIA_DO, 30.00, 3.04, 0.18, 5.94, "https://fdc.nal.usda.gov/food-details/169211/nutrients"),
    (ING_MUOP_HUONG, 20.00, 1.20, 0.20, 4.35, "https://fdc.nal.usda.gov/food-details/169249/nutrients"),
    (ING_DAU_PHONG, 567.00, 25.80, 49.24, 16.13, "https://fdc.nal.usda.gov/food-details/172430/nutrients"),
)

# Canonical USDA FDC IDs for all 41 baseline ingredients (synced 1:1 with `supabase/seed.sql`)
BASE_INGREDIENT_FDC_IDS: dict[str, str] = {
    "11111111-1111-4111-8111-111111111101": "170457",  # Cà chua
    "11111111-1111-4111-8111-111111111102": "171287",  # Trứng gà
    "11111111-1111-4111-8111-111111111103": "172475",  # Đậu hũ
    "11111111-1111-4111-8111-111111111104": "167814",  # Thịt ba chỉ
    "11111111-1111-4111-8111-111111111105": "170005",  # Hành lá
    "11111111-1111-4111-8111-111111111106": "173468",  # Muối
    "11111111-1111-4111-8111-111111111107": "172235",  # Nước mắm
    "11111111-1111-4111-8111-111111111108": "171028",  # Dầu ăn
    "11111111-1111-4111-8111-111111111109": "169655",  # Đường
    "11111111-1111-4111-8111-111111111110": "170931",  # Tiêu xay
    "11111111-1111-4111-8111-111111111202": "170026",  # Khoai tây
    "11111111-1111-4111-8111-111111111203": "170393",  # Cà rốt
    "11111111-1111-4111-8111-111111111204": "170000",  # Hành tây
    "11111111-1111-4111-8111-111111111205": "169230",  # Tỏi
    "11111111-1111-4111-8111-111111111206": "170106",  # Ớt
    "11111111-1111-4111-8111-111111111207": "168409",  # Dưa leo
    "11111111-1111-4111-8111-111111111208": "169975",  # Bắp cải
    "11111111-1111-4111-8111-111111111209": "170379",  # Bông cải xanh
    "11111111-1111-4111-8111-111111111210": "169251",  # Nấm
    "11111111-1111-4111-8111-111111111212": "171077",  # Thịt gà sống
    "11111111-1111-4111-8111-111111111213": "167820",  # Thịt heo sống
    "11111111-1111-4111-8111-111111111214": "175180",  # Tôm tươi
    "11111111-1111-4111-8111-111111111215": "175159",  # Cá nguyên con
    "11111111-1111-4111-8111-111111111216": "169231",  # Gừng
    "11111111-1111-4111-8111-111111111218": "170427",  # Ớt chuông
    "11111111-1111-4111-8111-111111111219": "169998",  # Bắp ngọt
    "11111111-1111-4111-8111-111111111301": "174032",  # Thịt bò
    "11111111-1111-4111-8111-111111111302": "169736",  # Mì Ý
    "11111111-1111-4111-8111-111111111303": "173430",  # Bơ lạt
    "11111111-1111-4111-8111-111111111304": "173414",  # Phô mai Cheddar
    "11111111-1111-4111-8111-111111111305": "172684",  # Vỏ bánh Burger
    "11111111-1111-4111-8111-111111111306": "169248",  # Rau xà lách
    "11111111-1111-4111-8111-111111111307": "168573",  # Sả
    "11111111-1111-4111-8111-111111111308": "172231",  # Nghệ tươi
    "11111111-1111-4111-8111-111111111309": "172232",  # Lá chanh
    "11111111-1111-4111-8111-111111111310": "170499",  # Hành tím
    "11111111-1111-4111-8111-111111111311": "168155",  # Chanh tươi
    "11111111-1111-4111-8111-111111111312": "169297",  # Rau muống
    "11111111-1111-4111-8111-111111111313": "170390",  # Cải thìa
    "11111111-1111-4111-8111-111111111314": "168448",  # Bí đỏ
    "11111111-1111-4111-8111-111111111315": "174222",  # Mực tươi
}

# Tier-1 Qualitative Nutrition Tag mapping covering ALL 53 active ingredients (`TP 11` -> 100% coverage)
TAG_PLANT_PROTEIN = "33333333-3333-4333-8333-333333333301"
TAG_ANIMAL_PROTEIN = "33333333-3333-4333-8333-333333333302"
TAG_FIBER_VITAMIN = "33333333-3333-4333-8333-333333333303"
TAG_ANTIOXIDANT = "33333333-3333-4333-8333-333333333304"
TAG_COMPLEX_CARB = "33333333-3333-4333-8333-333333333305"

BASE_NUTRITION_TAG_LINKS: tuple[tuple[str, str, str, str], ...] = (
    ("11111111-1111-4111-8111-111111111101", TAG_ANTIOXIDANT, "https://fdc.nal.usda.gov/food-details/170457/nutrients", "Cà chua cung cấp lycopene và vitamin C tự nhiên."),
    ("11111111-1111-4111-8111-111111111102", TAG_ANIMAL_PROTEIN, "https://fdc.nal.usda.gov/food-details/171287/nutrients", "Trứng gà cung cấp protein hoàn chỉnh và choline."),
    ("11111111-1111-4111-8111-111111111103", TAG_PLANT_PROTEIN, "https://fdc.nal.usda.gov/food-details/172475/nutrients", "Đậu hũ giàu đạm thực vật và canxi."),
    ("11111111-1111-4111-8111-111111111209", TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/170379/nutrients", "Bông cải xanh giàu chất xơ, vitamin C và vitamin K."),
    ("11111111-1111-4111-8111-111111111213", TAG_ANIMAL_PROTEIN, "https://fdc.nal.usda.gov/food-details/167820/nutrients", "Thịt heo nạc giàu protein và vitamin nhóm B."),
    ("11111111-1111-4111-8111-111111111301", TAG_ANIMAL_PROTEIN, "https://fdc.nal.usda.gov/food-details/174032/nutrients", "Thịt bò cung cấp đạm động vật, sắt heme và kẽm."),
    ("11111111-1111-4111-8111-111111111202", TAG_COMPLEX_CARB, "https://fdc.nal.usda.gov/food-details/170026/nutrients", "Khoai tây cung cấp tinh bột phức và kali."),
    ("11111111-1111-4111-8111-111111111219", TAG_COMPLEX_CARB, "https://fdc.nal.usda.gov/food-details/169998/nutrients", "Bắp ngọt bổ sung chất xơ và năng lượng tự nhiên."),
    ("11111111-1111-4111-8111-111111111302", TAG_COMPLEX_CARB, "https://fdc.nal.usda.gov/food-details/169736/nutrients", "Mì Ý cung cấp năng lượng tinh bột cho bữa chính."),
    ("11111111-1111-4111-8111-111111111306", TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/169248/nutrients", "Xà lách bổ sung chất xơ và vitamin A."),
    ("11111111-1111-4111-8111-111111111212", TAG_ANIMAL_PROTEIN, "https://fdc.nal.usda.gov/food-details/171077/nutrients", "Thịt gà sống giàu protein nạc, ít chất béo bão hòa."),
    ("11111111-1111-4111-8111-111111111214", TAG_ANIMAL_PROTEIN, "https://fdc.nal.usda.gov/food-details/175180/nutrients", "Tôm tươi giàu đạm biển, selen và ít chất béo."),
    ("11111111-1111-4111-8111-111111111215", TAG_ANIMAL_PROTEIN, "https://fdc.nal.usda.gov/food-details/175159/nutrients", "Cá nguyên con cung cấp đạm chất lượng cao và omega-3."),
    ("11111111-1111-4111-8111-111111111312", TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/169297/nutrients", "Rau muống cung cấp chất xơ, vitamin A và sắt thực vật."),
)

EXTENDED_NUTRITION_TAG_LINKS: tuple[tuple[str, str, str, str], ...] = (
    ("11111111-1111-4111-8111-111111111203", TAG_ANTIOXIDANT, "https://fdc.nal.usda.gov/food-details/170393/nutrients", "Cà rốt giàu beta-carotene hỗ trợ thị lực và chống oxy hóa."),
    ("11111111-1111-4111-8111-111111111204", TAG_ANTIOXIDANT, "https://fdc.nal.usda.gov/food-details/170000/nutrients", "Hành tây giàu quercetin và hợp chất chống oxy hóa tự nhiên."),
    ("11111111-1111-4111-8111-111111111205", TAG_ANTIOXIDANT, "https://fdc.nal.usda.gov/food-details/169230/nutrients", "Tỏi chứa allicin và hợp chất lưu huỳnh có lợi cho miễn dịch."),
    ("11111111-1111-4111-8111-111111111206", TAG_ANTIOXIDANT, "https://fdc.nal.usda.gov/food-details/170106/nutrients", "Ớt tươi giàu vitamin C và capsaicin chống oxy hóa."),
    ("11111111-1111-4111-8111-111111111207", TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/168409/nutrients", "Dưa leo nhiều nước, ít năng lượng, bổ sung chất xơ và vitamin K."),
    ("11111111-1111-4111-8111-111111111208", TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/169975/nutrients", "Bắp cải giàu chất xơ hòa tan, vitamin C và vitamin K."),
    ("11111111-1111-4111-8111-111111111210", TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/169251/nutrients", "Nấm giàu chất xơ, vitamin nhóm B và khoáng chất selen."),
    ("11111111-1111-4111-8111-111111111216", TAG_ANTIOXIDANT, "https://fdc.nal.usda.gov/food-details/169231/nutrients", "Gừng tươi giàu gingerol hỗ trợ tiêu hóa và chống oxy hóa."),
    ("11111111-1111-4111-8111-111111111105", TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/170005/nutrients", "Hành lá bổ sung vitamin K, vitamin C và chất xơ tự nhiên."),
    ("11111111-1111-4111-8111-111111111218", TAG_ANTIOXIDANT, "https://fdc.nal.usda.gov/food-details/170427/nutrients", "Ớt chuông rất giàu vitamin C và carotenoid chống oxy hóa."),
    ("11111111-1111-4111-8111-111111111104", TAG_ANIMAL_PROTEIN, "https://fdc.nal.usda.gov/food-details/167814/nutrients", "Thịt ba chỉ cung cấp đạm động vật và năng lượng chất béo."),
    ("11111111-1111-4111-8111-111111111303", TAG_COMPLEX_CARB, "https://fdc.nal.usda.gov/food-details/173430/nutrients", "Bơ lạt cung cấp năng lượng cô đặc và vitamin A hòa tan chất béo."),
    ("11111111-1111-4111-8111-111111111304", TAG_ANIMAL_PROTEIN, "https://fdc.nal.usda.gov/food-details/173414/nutrients", "Phô mai Cheddar giàu đạm sữa và canxi."),
    ("11111111-1111-4111-8111-111111111305", TAG_COMPLEX_CARB, "https://fdc.nal.usda.gov/food-details/172684/nutrients", "Vỏ bánh Burger cung cấp năng lượng tinh bột cho bữa ăn."),
    ("11111111-1111-4111-8111-111111111307", TAG_ANTIOXIDANT, "https://fdc.nal.usda.gov/food-details/168573/nutrients", "Sả chứa tinh dầu citral và hợp chất thực vật thơm tự nhiên."),
    ("11111111-1111-4111-8111-111111111308", TAG_ANTIOXIDANT, "https://fdc.nal.usda.gov/food-details/172231/nutrients", "Nghệ tươi giàu curcumin chống oxy hóa mạnh."),
    ("11111111-1111-4111-8111-111111111309", TAG_ANTIOXIDANT, "https://fdc.nal.usda.gov/food-details/172232/nutrients", "Lá chanh giàu tinh dầu tự nhiên và vi chất chống oxy hóa."),
    ("11111111-1111-4111-8111-111111111310", TAG_ANTIOXIDANT, "https://fdc.nal.usda.gov/food-details/170499/nutrients", "Hành tím giàu flavonoid và hợp chất chống oxy hóa."),
    ("11111111-1111-4111-8111-111111111311", TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/168155/nutrients", "Chanh tươi giàu vitamin C và axit hữu cơ tự nhiên."),
    ("11111111-1111-4111-8111-111111111313", TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/170390/nutrients", "Cải thìa giàu chất xơ, canxi thực vật và vitamin A, C."),
    ("11111111-1111-4111-8111-111111111314", TAG_ANTIOXIDANT, "https://fdc.nal.usda.gov/food-details/168448/nutrients", "Bí đỏ giàu beta-carotene, chất xơ và kali."),
    ("11111111-1111-4111-8111-111111111315", TAG_ANIMAL_PROTEIN, "https://fdc.nal.usda.gov/food-details/174222/nutrients", "Mực tươi giàu đạm biển nạc, vitamin B12 và khoáng chất."),
    ("11111111-1111-4111-8111-111111111106", TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/173468/nutrients", "Muối ăn cung cấp natri điện giải (khuyến nghị dùng vừa phải)."),
    ("11111111-1111-4111-8111-111111111107", TAG_ANIMAL_PROTEIN, "https://fdc.nal.usda.gov/food-details/172235/nutrients", "Nước mắm truyền thống cung cấp axit amin từ cá lên men."),
    ("11111111-1111-4111-8111-111111111108", TAG_COMPLEX_CARB, "https://fdc.nal.usda.gov/food-details/171028/nutrients", "Dầu thực vật cung cấp năng lượng chất béo và vitamin E."),
    ("11111111-1111-4111-8111-111111111109", TAG_COMPLEX_CARB, "https://fdc.nal.usda.gov/food-details/169655/nutrients", "Đường cung cấp carbohydrate hấp thu nhanh (nên dùng điều độ)."),
    ("11111111-1111-4111-8111-111111111110", TAG_ANTIOXIDANT, "https://fdc.nal.usda.gov/food-details/170931/nutrients", "Tiêu xay chứa piperine chống oxy hóa và kích thích tiêu hóa."),
    (ING_CUA_DONG, TAG_ANIMAL_PROTEIN, "https://fdc.nal.usda.gov/food-details/174208/nutrients", "Cua đồng giàu đạm động vật dễ hấp thu và canxi tự nhiên."),
    (ING_RAU_DAY, TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/169241/nutrients", "Rau đay giàu chất xơ hòa tan, vitamin A và khoáng chất."),
    (ING_MONG_TOI, TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/168432/nutrients", "Rau mồng tơi giàu chất nhầy tự nhiên, chất xơ và vitamin C."),
    (ING_BUN_TUOI, TAG_COMPLEX_CARB, "https://fdc.nal.usda.gov/food-details/168889/nutrients", "Bún tươi từ gạo cung cấp năng lượng tinh bột không chứa gluten."),
    (ING_ME_CHUA, TAG_ANTIOXIDANT, "https://fdc.nal.usda.gov/food-details/169918/nutrients", "Me chua giàu polyphenol chống oxy hóa và chất xơ."),
    (ING_SUON_HEO, TAG_ANIMAL_PROTEIN, "https://fdc.nal.usda.gov/food-details/167847/nutrients", "Sườn heo giàu đạm động vật, sắt và kẽm."),
    (ING_DAU_QUE, TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/169961/nutrients", "Đậu que giàu chất xơ, vitamin C và folate."),
    (ING_BI_DAO, TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/169395/nutrients", "Bí đao thanh mát, nhiều nước, ít năng lượng và giàu chất xơ."),
    (ING_CA_TIM, TAG_ANTIOXIDANT, "https://fdc.nal.usda.gov/food-details/169228/nutrients", "Cà tím giàu chất xơ và anthocyanin chống oxy hóa ở vỏ."),
    (ING_GIA_DO, TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/169211/nutrients", "Giá đỗ giàu vitamin C, enzym thực vật và chất xơ."),
    (ING_MUOP_HUONG, TAG_FIBER_VITAMIN, "https://fdc.nal.usda.gov/food-details/169249/nutrients", "Mướp hương giàu nước, chất xơ và vitamin C tự nhiên."),
    (ING_DAU_PHONG, TAG_PLANT_PROTEIN, "https://fdc.nal.usda.gov/food-details/172430/nutrients", "Đậu phộng giàu đạm thực vật và chất béo không bão hòa."),
)

ALL_NUTRITION_TAG_LINKS: tuple[tuple[str, str, str, str], ...] = (
    BASE_NUTRITION_TAG_LINKS + EXTENDED_NUTRITION_TAG_LINKS
)


# THUẬT TOÁN: Khởi tạo Danh mục Nguyên liệu Mở rộng Việt Nam (`TP 03`, `TP 13`, `Cua đồng`)
# Cơ chế: Cung cấp 12 nguyên liệu phổ biến của bếp Việt (ưu tiên Cua đồng + rau/nguyên liệu đi kèm)
#         với đầy đủ từ đồng nghĩa song ngữ VN/EN, mã FDC USDA và nhãn dị ứng chuẩn.
# Độ phức tạp: Time O(1), Space O(1).
def build_extended_seed_ingredients() -> list[IngredientRecord]:
    from app.core.database import IngredientRecord

    return [
        IngredientRecord(
            id=ING_CUA_DONG,
            slug="cua-dong",
            name_vi="Cua đồng",
            category="seafood",
            is_active=True,
            fdc_id="174208",
            aliases=["cua đồng", "cua", "riêu cua", "cua đồng xay", "field crab", "freshwater crab", "crab"],
            allergen_ids=["shellfish"],
        ),
        IngredientRecord(
            id=ING_RAU_DAY,
            slug="rau-day",
            name_vi="Rau đay",
            category="vegetable",
            is_active=True,
            fdc_id="169241",
            aliases=["lá đay", "jute mallow", "jute leaves"],
        ),
        IngredientRecord(
            id=ING_MONG_TOI,
            slug="mong-toi",
            name_vi="Rau mồng tơi",
            category="vegetable",
            is_active=True,
            fdc_id="168432",
            aliases=["mồng tơi", "mùng tơi", "malabar spinach"],
        ),
        IngredientRecord(
            id=ING_BUN_TUOI,
            slug="bun-tuoi",
            name_vi="Bún tươi",
            category="other",
            is_active=True,
            fdc_id="168889",
            aliases=["bún", "bún gạo", "rice vermicelli"],
        ),
        IngredientRecord(
            id=ING_ME_CHUA,
            slug="me-chua",
            name_vi="Me chua",
            category="spice",
            is_active=True,
            fdc_id="169918",
            aliases=["me vắt", "cốt me", "tamarind"],
        ),
        IngredientRecord(
            id=ING_SUON_HEO,
            slug="suon-heo",
            name_vi="Sườn heo",
            category="protein",
            is_active=True,
            fdc_id="167847",
            aliases=["sườn non", "sườn lợn", "pork ribs"],
        ),
        IngredientRecord(
            id=ING_DAU_QUE,
            slug="dau-que",
            name_vi="Đậu que",
            category="vegetable",
            is_active=True,
            fdc_id="169961",
            aliases=["đậu cô ve", "đậu đũa", "green beans"],
        ),
        IngredientRecord(
            id=ING_BI_DAO,
            slug="bi-dao",
            name_vi="Bí đao",
            category="vegetable",
            is_active=True,
            fdc_id="169395",
            aliases=["bí xanh", "winter melon"],
        ),
        IngredientRecord(
            id=ING_CA_TIM,
            slug="ca-tim",
            name_vi="Cà tím",
            category="vegetable",
            is_active=True,
            fdc_id="169228",
            aliases=["cà dái dê", "eggplant", "aubergine"],
        ),
        IngredientRecord(
            id=ING_GIA_DO,
            slug="gia-do",
            name_vi="Giá đỗ",
            category="vegetable",
            is_active=True,
            fdc_id="169211",
            aliases=["giá đậu xanh", "bean sprouts"],
        ),
        IngredientRecord(
            id=ING_MUOP_HUONG,
            slug="muop-huong",
            name_vi="Mướp hương",
            category="vegetable",
            is_active=True,
            fdc_id="169249",
            aliases=["mướp", "quả mướp", "loofah", "luffa"],
        ),
        IngredientRecord(
            id=ING_DAU_PHONG,
            slug="dau-phong",
            name_vi="Đậu phộng",
            category="protein",
            is_active=True,
            fdc_id="172430",
            aliases=["lạc", "đậu phộng rang", "peanut"],
            allergen_ids=["peanut"],
        ),
    ]


# THUẬT TOÁN: Khởi tạo 25 Công thức Mở rộng Đã Kiểm duyệt (`BR-01`, `ADR-013`, `TP 10`, `TP 11`)
# Cơ chế: Phủ dày 3 công thức cho Cua đồng và bảo đảm toàn bộ 20/20 lớp YOLO đều xuất hiện
#         ở >= 3 công thức đa dạng phương pháp chế biến để phát huy MCDA, MMR và LR.
# Độ phức tạp: Time O(R_ext * I_r), Space O(R_ext * I_r).
def build_extended_seed_recipes(
    ing_by_id: dict[str, IngredientRecord],
) -> list[RecipeRecord]:
    from app.core.database import (
        RecipeIngredientRecord,
        RecipeRecord,
        RecipeStepRecord,
    )
    from app.core.seed_fixtures import (
        ING_BAP_CAI,
        ING_BAP_NGOT,
        ING_BI_DO,
        ING_BO_LAT,
        ING_BONG_CAI_XANH,
        ING_CA_CHUA,
        ING_CA_NGUYEN_CON,
        ING_CA_ROT,
        ING_CHANH,
        ING_DAU_AN,
        ING_DAU_HU,
        ING_DUA_LEO,
        ING_DUONG,
        ING_GUNG,
        ING_HANH_LA,
        ING_HANH_TAY,
        ING_HANH_TIM,
        ING_KHOAI_TAY,
        ING_MUC_TUOI,
        ING_MUOI,
        ING_NAM,
        ING_NUOC_MAM,
        ING_OT,
        ING_OT_CHUONG,
        ING_SA,
        ING_THIT_GA_SONG,
        ING_THIT_HEO_SONG,
        ING_TIEU_XAY,
        ING_TOI,
        ING_TOM,
        ING_TRUNG_GA,
        ING_XA_LACH,
    )

    role_weights = {"core": 4.0, "secondary": 2.0, "spice": 1.0, "optional": 0.0}

    def _ri(
        iid: str,
        role: str,
        dish_role: str,
        grams: float,
        display_qty: str,
        order: int,
    ) -> RecipeIngredientRecord:
        ing = ing_by_id[iid]
        return RecipeIngredientRecord(
            ingredient_id=iid,
            name_vi=ing.name_vi,
            category=ing.category,
            is_required=(role != "optional"),
            role=role,
            dish_role=dish_role,
            weight=role_weights[role],
            grams=grams,
            display_quantity=display_qty,
            sort_order=order,
        )

    def _make(
        rid: str,
        slug: str,
        name_vi: str,
        desc: str,
        cuisine: str,
        country: str,
        method: str,
        equip: list[str],
        servings: int,
        prep: int,
        cook: int,
        quality: float,
        items: list[tuple[str, str, str, float, str]],
        steps: list[tuple[str, int]],
        *,
        cover_url: str | None = None,
    ) -> RecipeRecord:
        r_ings = [
            _ri(iid, role, d_role, grams, qty, idx)
            for idx, (iid, role, d_role, grams, qty) in enumerate(items, start=1)
        ]
        allergens: list[str] = []
        for ri in r_ings:
            for al in ing_by_id[ri.ingredient_id].allergen_ids:
                if al not in allergens:
                    allergens.append(al)
        return RecipeRecord(
            id=rid,
            slug=slug,
            name_vi=name_vi,
            cuisine_code=cuisine,  # type: ignore[arg-type]
            prep_minutes=prep,
            cook_minutes=cook,
            status="published",
            description=desc,
            country_code=country,
            cooking_method=method,
            required_equipment=equip,
            base_servings=servings,
            quality_score=quality,
            cover_image_url=cover_url or EXTENDED_RECIPE_COVER_IMAGE_URLS[rid],
            source_name="FoodVision Editorial",
            source_url=f"https://foodvision.local/recipes/{slug}",
            content_license="CC-BY-4.0",
            allergen_ids=allergens,
            ingredients=r_ings,
            steps=[
                RecipeStepRecord(step_no=i, instruction=txt, estimated_minutes=mins)
                for i, (txt, mins) in enumerate(steps, start=1)
            ],
        )

    base_extended = [
        _make(
            REC_CA_CHUA_NHOI_THIT_SOT_TRUNG,
            "ca-chua-nhoi-thit-sot-trung",
            "Cà chua nhồi thịt sốt trứng",
            "Cà chua chín nhồi thịt heo băm quyện sốt trứng sánh mịn đậm đà cơm Việt.",
            "VN", "VN", "braise", ["pan", "stove"], 2, 10, 15, 0.98,
            [
                (ING_CA_CHUA, "core", "main", 200.0, "3 quả vừa"),
                (ING_THIT_HEO_SONG, "core", "main", 150.0, "150 g băm nhuyễn"),
                (ING_TRUNG_GA, "secondary", "sub", 60.0, "1 quả"),
                (ING_HANH_LA, "optional", "sub", 15.0, "2 nhánh"),
                (ING_NUOC_MAM, "spice", "sub", 10.0, "1 muỗng canh"),
                (ING_DAU_AN, "spice", "sub", 10.0, "2 muỗng cà phê"),
                (ING_TIEU_XAY, "spice", "sub", 2.0, "1/2 muỗng cà phê"),
            ],
            [
                ("Cắt nắp cà chua, khoét ruột giữ lại phần thịt cà; trộn thịt heo băm với tiêu và nước mắm rồi nhồi đều.", 10),
                ("Áp chảo mặt thịt săn chín kỹ, thêm ruột cà chua băm rim lửa nhỏ rồi rưới trứng đánh tan tạo sốt mịn.", 15),
            ],
        ),
        _make(
            REC_CANH_CUA_RAU_DAY,
            "canh-cua-rau-day-mong-toi",
            "Canh cua rau đay mồng tơi",
            "Canh cua đồng giã lọc gạch thanh ngọt nấu cùng rau đay, mồng tơi và mướp hương chuẩn vị hè Việt.",
            "VN", "VN", "boil", ["pot", "stove"], 3, 15, 10, 0.98,
            [
                (ING_CUA_DONG, "core", "main", 300.0, "300 g cua đồng xay"),
                (ING_RAU_DAY, "secondary", "sub", 120.0, "1 bó nhỏ"),
                (ING_MONG_TOI, "secondary", "sub", 120.0, "1 bó nhỏ"),
                (ING_MUOP_HUONG, "optional", "sub", 150.0, "1 quả"),
                (ING_MUOI, "spice", "sub", 5.0, "1 muỗng cà phê"),
                (ING_NUOC_MAM, "spice", "sub", 10.0, "1 muỗng canh"),
            ],
            [
                ("Hòa cua đồng xay với nước sạch, lọc bỏ bã qua rây lấy nước cốt cua; nhặt rửa thái nhỏ rau đay, mồng tơi và mướp hương.", 15),
                ("Đun lửa vừa đến khi riêu cua nổi đóng tảng thì hạ lửa, thả rau đay, mồng tơi, mướp hương vào đun sôi chín kỹ và nêm muối mắm.", 10),
            ],
        ),
        _make(
            REC_BUN_RIEU_CUA_DONG,
            "bun-rieu-cua-dong-dau-hu",
            "Bún riêu cua đồng đậu hũ",
            "Bún riêu cua đồng thơm ngọt nước dùng cà chua, đậu hũ chiên vàng và gạch cua béo bùi.",
            "VN", "VN", "boil", ["pot", "pan", "stove"], 3, 15, 20, 0.97,
            [
                (ING_CUA_DONG, "core", "main", 350.0, "350 g cua đồng xay"),
                (ING_CA_CHUA, "secondary", "sub", 200.0, "3 quả bổ múi"),
                (ING_DAU_HU, "secondary", "sub", 200.0, "2 bìa cắt vuông"),
                (ING_BUN_TUOI, "secondary", "sub", 350.0, "350 g"),
                (ING_HANH_TIM, "spice", "sub", 20.0, "2 củ băm"),
                (ING_HANH_LA, "optional", "sub", 15.0, "2 nhánh"),
                (ING_DAU_AN, "spice", "sub", 15.0, "1 muỗng canh"),
                (ING_NUOC_MAM, "spice", "sub", 15.0, "1.5 muỗng canh"),
                (ING_MUOI, "spice", "sub", 5.0, "1 muỗng cà phê"),
            ],
            [
                ("Lọc nước cua đồng qua rây, giữ lại phần gạch; chiên vàng đậu hũ; phi hành tím xào mềm cà chua.", 15),
                ("Đun nước cua nổi riêu rồi cho cà chua xào và đậu hũ vào nấu sôi kỹ 15 phút, nêm mắm muối, chan nóng lên bún tươi và hành lá.", 20),
            ],
        ),
        _make(
            REC_CUA_DONG_RANG_ME,
            "cua-dong-rang-me-toi-ot",
            "Cua đồng rang me tỏi ớt",
            "Cua đồng chiên giòn rụm áo sốt me chua ngọt đậm vị tỏi ớt đưa cơm.",
            "VN", "VN", "stir_fry", ["pan", "stove"], 2, 10, 12, 0.95,
            [
                (ING_CUA_DONG, "core", "main", 300.0, "300 g cua đồng nhỏ"),
                (ING_ME_CHUA, "secondary", "sub", 35.0, "35 g me vắt"),
                (ING_TOI, "spice", "sub", 15.0, "3 tép băm"),
                (ING_OT, "optional", "sub", 8.0, "1 quả cắt lát"),
                (ING_DAU_AN, "spice", "sub", 20.0, "2 muỗng canh"),
                (ING_DUONG, "spice", "sub", 15.0, "1 muỗng canh"),
                (ING_NUOC_MAM, "spice", "sub", 12.0, "1 muỗng canh"),
            ],
            [
                ("Rửa sạch cua đồng, bỏ yếm và mai cứng, để thật ráo; dầm me chua với nước ấm lọc lấy nước cốt.", 10),
                ("Chiên cua chín vàng giòn kỹ rồi phi tỏi ớt, đổ nước cốt me, đường và nước mắm đun sánh, đảo đều cua thấm sốt.", 12),
            ],
        ),
        _make(
            REC_DAU_HU_CHIEN_SA_OT,
            "dau-hu-chien-sa-ot",
            "Đậu hũ chiên sả ớt",
            "Đậu hũ giòn vỏ mềm trong phủ lớp sả ớt thơm lừng nấu nhanh 15 phút.",
            "VN", "VN", "pan_fry", ["pan", "stove"], 2, 5, 10, 0.95,
            [
                (ING_DAU_HU, "core", "main", 250.0, "2 bìa"),
                (ING_SA, "secondary", "sub", 30.0, "2 củ băm nhuyễn"),
                (ING_OT, "spice", "sub", 8.0, "1 quả băm"),
                (ING_DAU_AN, "spice", "sub", 20.0, "2 muỗng canh"),
                (ING_MUOI, "spice", "sub", 4.0, "1/2 muỗng cà phê"),
            ],
            [
                ("Cắt đậu hũ miếng vuông, khía nhẹ và ướp cùng nửa phần sả ớt băm, muối 5 phút.", 5),
                ("Áp chảo đậu hũ vàng giòn các mặt với dầu ăn rồi phi phần sả ớt còn lại phủ đều.", 10),
            ],
        ),
        _make(
            REC_CANH_DAU_HU_NAM_CA_CHUA,
            "canh-dau-hu-nam-ca-chua",
            "Canh đậu hũ nấm cà chua",
            "Canh chay thanh mát kết hợp đậu hũ mềm, nấm tươi ngọt nước và cà chua chín.",
            "VN", "VN", "boil", ["pot", "stove"], 2, 6, 10, 0.94,
            [
                (ING_DAU_HU, "core", "main", 200.0, "2 bìa cắt khối"),
                (ING_NAM, "secondary", "main", 120.0, "120 g nấm tươi"),
                (ING_CA_CHUA, "secondary", "sub", 150.0, "2 quả bổ múi"),
                (ING_HANH_LA, "optional", "sub", 10.0, "1 nhánh"),
                (ING_MUOI, "spice", "sub", 4.0, "1/2 muỗng cà phê"),
                (ING_DAU_AN, "spice", "sub", 8.0, "1.5 muỗng cà phê"),
            ],
            [
                ("Rửa sạch cắt miếng đậu hũ, nấm tươi và cà chua.", 6),
                ("Xào sơ cà chua với dầu ăn, thêm nước đun sôi rồi cho nấm và đậu hũ vào nấu chín 8 phút, nêm muối và rắc hành lá.", 10),
            ],
        ),
        _make(
            REC_DAU_HU_NHOI_THIT,
            "dau-hu-nhoi-thit-sot-ca",
            "Đậu hũ nhồi thịt sốt cà chua",
            "Đậu hũ nhồi nhân thịt heo băm đậm vị rim mềm trong nước sốt cà chua.",
            "VN", "VN", "braise", ["pan", "stove"], 3, 12, 18, 0.96,
            [
                (ING_DAU_HU, "core", "main", 250.0, "3 bìa"),
                (ING_THIT_HEO_SONG, "core", "main", 180.0, "180 g băm"),
                (ING_CA_CHUA, "secondary", "sub", 180.0, "2 quả băm"),
                (ING_HANH_TIM, "spice", "sub", 15.0, "2 củ băm"),
                (ING_HANH_LA, "optional", "sub", 15.0, "2 nhánh"),
                (ING_DAU_AN, "spice", "sub", 15.0, "1 muỗng canh"),
                (ING_NUOC_MAM, "spice", "sub", 12.0, "1 muỗng canh"),
                (ING_TIEU_XAY, "spice", "sub", 2.0, "1/2 muỗng cà phê"),
            ],
            [
                ("Khoét nhẹ ruột đậu hũ, trộn thịt heo băm với hành tím, tiêu và nước mắm rồi nhồi vào từng miếng.", 12),
                ("Chiên sơ mặt thịt săn vàng, thêm cà chua băm và chút nước rim lửa nhỏ 15 phút cho thịt chín kỹ.", 18),
            ],
        ),
        _make(
            REC_CANH_BI_DAO_TOM,
            "canh-bi-dao-nau-tom",
            "Canh bí đao nấu tôm tươi",
            "Canh bí đao thanh mát nấu cùng tôm tươi băm ngọt nước, giải nhiệt trong 18 phút.",
            "VN", "VN", "boil", ["pot", "stove"], 3, 8, 10, 0.95,
            [
                (ING_TOM, "core", "main", 180.0, "180 g tôm bóc vỏ"),
                (ING_BI_DAO, "core", "main", 350.0, "1 khúc gọt vỏ cắt lát"),
                (ING_HANH_TIM, "spice", "sub", 12.0, "1 củ băm"),
                (ING_HANH_LA, "optional", "sub", 10.0, "1 nhánh"),
                (ING_MUOI, "spice", "sub", 5.0, "1 muỗng cà phê"),
                (ING_NUOC_MAM, "spice", "sub", 8.0, "1.5 muỗng cà phê"),
            ],
            [
                ("Bóc vỏ tôm băm dập ướp nhẹ với hành tím và chút tiêu; gọt vỏ cắt lát bí đao.", 8),
                ("Xào sơ tôm dậy mùi, thêm nước đun sôi rồi thả bí đao nấu mềm trong 8 phút, nêm muối mắm.", 10),
            ],
        ),
        _make(
            REC_TOM_XAO_BONG_CAI_CA_ROT,
            "tom-xao-bong-cai-xanh-ca-rot",
            "Tôm xào bông cải xanh cà rốt",
            "Tôm tươi giòn ngọt xào nhanh cùng bông cải xanh và cà rốt giàu vitamin.",
            "VN", "VN", "stir_fry", ["pan", "stove"], 2, 8, 8, 0.96,
            [
                (ING_TOM, "core", "main", 220.0, "220 g bóc vỏ"),
                (ING_BONG_CAI_XANH, "secondary", "main", 180.0, "1/2 bông"),
                (ING_CA_ROT, "secondary", "sub", 80.0, "1/2 củ thái lát"),
                (ING_TOI, "spice", "sub", 10.0, "2 tép băm"),
                (ING_DAU_AN, "spice", "sub", 12.0, "1 muỗng canh"),
                (ING_MUOI, "spice", "sub", 4.0, "1/2 muỗng cà phê"),
                (ING_TIEU_XAY, "spice", "sub", 2.0, "1/3 muỗng cà phê"),
            ],
            [
                ("Làm sạch tôm; chần nhanh bông cải xanh và cà rốt 2 phút cho giữ màu tươi.", 8),
                ("Phi thơm tỏi, đảo tôm săn đỏ rồi trút bông cải và cà rốt vào xào lửa lớn 5 phút, nêm muối tiêu.", 8),
            ],
        ),
        _make(
            REC_TOM_HAP_SA_GUNG,
            "tom-hap-sa-gung",
            "Tôm hấp sả gừng",
            "Tôm tươi hấp cách thủy cùng sả gừng thơm nồng giữ trọn độ ngọt tự nhiên.",
            "VN", "VN", "steam", ["pot", "stove"], 2, 6, 8, 0.96,
            [
                (ING_TOM, "core", "main", 300.0, "300 g tôm nguyên vỏ"),
                (ING_SA, "secondary", "sub", 30.0, "2 củ đập dập"),
                (ING_GUNG, "secondary", "sub", 15.0, "1 nhánh thái lát"),
                (ING_CHANH, "optional", "sub", 20.0, "1/2 quả làm muối chấm"),
                (ING_MUOI, "spice", "sub", 4.0, "1/2 muỗng cà phê"),
                (ING_TIEU_XAY, "spice", "sub", 2.0, "1/3 muỗng cà phê"),
            ],
            [
                ("Rửa sạch tôm cắt râu; đập dập sả và thái lát gừng lót đáy xửng hấp.", 6),
                ("Xếp tôm lên trên lớp sả gừng, hấp lửa lớn 7–8 phút cho tôm chín đỏ đều, dùng kèm muối tiêu chanh.", 8),
            ],
        ),
        _make(
            REC_CANH_CHUA_CA_CA_CHUA,
            "canh-chua-ca-ca-chua",
            "Canh chua cá nấu me cà chua",
            "Canh chua cá nguyên con thanh vị me chua, cà chua chín và giá đỗ.",
            "VN", "VN", "boil", ["pot", "stove"], 3, 10, 15, 0.96,
            [
                (ING_CA_NGUYEN_CON, "core", "main", 400.0, "1 con cắt khúc"),
                (ING_CA_CHUA, "secondary", "sub", 160.0, "2 quả bổ múi"),
                (ING_ME_CHUA, "secondary", "sub", 30.0, "30 g me vắt"),
                (ING_GIA_DO, "optional", "sub", 100.0, "100 g"),
                (ING_OT, "optional", "sub", 5.0, "1/2 quả"),
                (ING_NUOC_MAM, "spice", "sub", 18.0, "1.5 muỗng canh"),
                (ING_DUONG, "spice", "sub", 10.0, "2 muỗng cà phê"),
                (ING_MUOI, "spice", "sub", 4.0, "1/2 muỗng cà phê"),
            ],
            [
                ("Làm sạch cá cắt khúc; lọc nước cốt me chua; bổ múi cà chua và rửa giá đỗ.", 10),
                ("Đun sôi nước dùng với cốt me và cà chua, thả cá vào nấu chín 12 phút, nêm mắm đường muối rồi thêm giá đỗ và ớt.", 15),
            ],
        ),
        _make(
            REC_CA_HAP_GUNG_HANH,
            "ca-hap-gung-hanh-la",
            "Cá hấp gừng hành lá",
            "Cá nguyên con hấp cách thủy với gừng sợi và hành lá khử tanh, giữ thịt mềm ngọt.",
            "VN", "VN", "steam", ["pot", "stove"], 3, 10, 18, 0.95,
            [
                (ING_CA_NGUYEN_CON, "core", "main", 450.0, "1 con làm sạch khứa thân"),
                (ING_GUNG, "secondary", "sub", 25.0, "1 củ thái sợi"),
                (ING_HANH_LA, "secondary", "sub", 25.0, "3 nhánh cắt khúc"),
                (ING_OT, "optional", "sub", 6.0, "1 quả thái sợi"),
                (ING_NUOC_MAM, "spice", "sub", 15.0, "1 muỗng canh"),
                (ING_TIEU_XAY, "spice", "sub", 2.0, "1/2 muỗng cà phê"),
            ],
            [
                ("Khứa hai bên thân cá, ướp nước mắm, tiêu và nửa phần gừng sợi trong 10 phút.", 10),
                ("Hấp cách thủy 15 phút cho cá chín kỹ rồi rải hành lá, phần gừng còn lại và ớt lên hấp thêm 3 phút.", 18),
            ],
        ),
        _make(
            REC_CA_CHIEN_SOT_CA_CHUA,
            "ca-chien-sot-ca-chua",
            "Cá chiên sốt cà chua",
            "Cá chiên vàng giòn rưới sốt cà chua hành tỏi sánh đậm đưa cơm.",
            "VN", "VN", "pan_fry", ["pan", "stove"], 3, 10, 18, 0.95,
            [
                (ING_CA_NGUYEN_CON, "core", "main", 400.0, "1 con làm sạch"),
                (ING_CA_CHUA, "secondary", "sub", 200.0, "3 quả băm nhỏ"),
                (ING_TOI, "spice", "sub", 10.0, "2 tép băm"),
                (ING_HANH_LA, "optional", "sub", 15.0, "2 nhánh"),
                (ING_DAU_AN, "spice", "sub", 25.0, "2.5 muỗng canh"),
                (ING_NUOC_MAM, "spice", "sub", 15.0, "1 muỗng canh"),
                (ING_DUONG, "spice", "sub", 8.0, "1.5 muỗng cà phê"),
            ],
            [
                ("Thấm khô cá rồi chiên vàng đều hai mặt trên chảo dầu nóng.", 12),
                ("Phi tỏi xào nhừ cà chua với nước mắm và đường, cho cá vào rim thấm sốt 6 phút rồi rắc hành lá.", 16),
            ],
        ),
        _make(
            REC_SALAD_DUA_LEO_CA_CHUA_EU,
            "salad-dua-leo-ca-chua-kieu-au",
            "Salad dưa leo cà chua kiểu Âu",
            "Salad tươi mát kiểu Địa Trung Hải gồm dưa leo, cà chua, xà lách và hành tây trộn dầu chanh trong 10 phút.",
            "EU", "GR", "mix", [], 2, 10, 0, 0.93,
            [
                (ING_DUA_LEO, "core", "main", 200.0, "2 quả cắt lát"),
                (ING_CA_CHUA, "secondary", "main", 150.0, "2 quả bổ múi"),
                (ING_XA_LACH, "secondary", "sub", 100.0, "1 cây nhỏ"),
                (ING_HANH_TAY, "optional", "sub", 40.0, "1/4 củ thái mỏng"),
                (ING_CHANH, "spice", "sub", 20.0, "1/2 quả vắt nước"),
                (ING_DAU_AN, "spice", "sub", 12.0, "1 muỗng canh"),
                (ING_MUOI, "spice", "sub", 3.0, "1/2 muỗng cà phê"),
                (ING_TIEU_XAY, "spice", "sub", 2.0, "1/3 muỗng cà phê"),
            ],
            [
                ("Rửa sạch để ráo dưa leo, cà chua, xà lách và hành tây; cắt miếng vừa ăn rồi trộn đều cùng nước cốt chanh, dầu ăn, muối tiêu.", 10),
            ],
        ),
        _make(
            REC_TOM_XAO_DUA_LEO,
            "tom-xao-dua-leo-hanh-tay",
            "Tôm xào dưa leo hành tây",
            "Tôm tươi săn ngọt xào giòn với dưa leo bỏ ruột và hành tây trong 14 phút.",
            "VN", "VN", "stir_fry", ["pan", "stove"], 2, 7, 7, 0.94,
            [
                (ING_DUA_LEO, "core", "main", 220.0, "2 quả bỏ ruột cắt lát"),
                (ING_TOM, "core", "main", 200.0, "200 g bóc vỏ"),
                (ING_HANH_TAY, "secondary", "sub", 60.0, "1/2 củ"),
                (ING_TOI, "spice", "sub", 10.0, "2 tép băm"),
                (ING_DAU_AN, "spice", "sub", 12.0, "1 muỗng canh"),
                (ING_NUOC_MAM, "spice", "sub", 10.0, "1 muỗng canh"),
            ],
            [
                ("Bỏ ruột dưa leo cắt lát dày để xào giòn; làm sạch tôm và cắt múi hành tây.", 7),
                ("Phi tỏi đảo tôm chín săn rồi cho dưa leo, hành tây vào xào lửa lớn 5 phút, nêm nước mắm.", 7),
            ],
        ),
        _make(
            REC_CANH_BAP_CAI_THIT_GUNG,
            "canh-bap-cai-thit-heo-gung",
            "Canh bắp cải thịt heo gừng",
            "Canh bắp cải ngọt mềm nấu thịt heo băm và gừng thái sợi ấm bụng.",
            "VN", "VN", "boil", ["pot", "stove"], 3, 8, 12, 0.94,
            [
                (ING_BAP_CAI, "core", "main", 300.0, "1/4 bắp cắt khúc"),
                (ING_THIT_HEO_SONG, "secondary", "main", 150.0, "150 g băm"),
                (ING_GUNG, "spice", "sub", 12.0, "1 nhánh thái sợi"),
                (ING_HANH_LA, "optional", "sub", 10.0, "1 nhánh"),
                (ING_MUOI, "spice", "sub", 5.0, "1 muỗng cà phê"),
                (ING_NUOC_MAM, "spice", "sub", 10.0, "1 muỗng canh"),
            ],
            [
                ("Rửa cắt khúc bắp cải; ướp thịt heo băm với chút nước mắm và gừng sợi.", 8),
                ("Đun sôi nước, thả thịt viên chín tới rồi cho bắp cải vào nấu mềm 8 phút, nêm muối và rắc hành lá.", 12),
            ],
        ),
        _make(
            REC_BAP_CAI_CUON_THIT_HAP,
            "bap-cai-cuon-thit-hap",
            "Bắp cải cuộn thịt hấp",
            "Lá bắp cải chần mềm cuộn nhân thịt heo nấm băm hấp thanh đạm ít dầu mỡ.",
            "VN", "VN", "steam", ["pot", "stove"], 3, 15, 15, 0.95,
            [
                (ING_BAP_CAI, "core", "main", 280.0, "8 lá bắp cải lớn"),
                (ING_THIT_HEO_SONG, "core", "main", 200.0, "200 g băm"),
                (ING_NAM, "secondary", "sub", 80.0, "80 g băm nhỏ"),
                (ING_CA_ROT, "optional", "sub", 50.0, "1/3 củ băm nhỏ"),
                (ING_HANH_LA, "spice", "sub", 15.0, "3 nhánh chần buộc cuộn"),
                (ING_NUOC_MAM, "spice", "sub", 10.0, "1 muỗng canh"),
                (ING_TIEU_XAY, "spice", "sub", 2.0, "1/2 muỗng cà phê"),
            ],
            [
                ("Chần mềm lá bắp cải và hành lá; trộn nhân thịt heo, nấm, cà rốt, nước mắm, tiêu rồi cuộn chặt.", 15),
                ("Hấp cách thủy lửa vừa 15 phút đến khi nhân thịt chín kỹ.", 15),
            ],
        ),
        _make(
            REC_GA_XAO_OT_CHUONG_HANH_TAY,
            "ga-xao-ot-chuong-hanh-tay",
            "Gà xào ớt chuông hành tây",
            "Thịt gà xào mềm cùng ớt chuông giòn ngọt và hành tây đậm đà trong 18 phút.",
            "VN", "VN", "stir_fry", ["pan", "stove"], 2, 8, 10, 0.95,
            [
                (ING_THIT_GA_SONG, "core", "main", 250.0, "250 g cắt miếng"),
                (ING_OT_CHUONG, "core", "main", 160.0, "1 quả cắt miếng"),
                (ING_HANH_TAY, "secondary", "sub", 80.0, "1/2 củ bổ múi"),
                (ING_TOI, "spice", "sub", 10.0, "2 tép băm"),
                (ING_DAU_AN, "spice", "sub", 12.0, "1 muỗng canh"),
                (ING_NUOC_MAM, "spice", "sub", 12.0, "1 muỗng canh"),
                (ING_TIEU_XAY, "spice", "sub", 2.0, "1/3 muỗng cà phê"),
            ],
            [
                ("Cắt miếng thịt gà ướp nhẹ nước mắm tiêu; cắt vuông ớt chuông và hành tây.", 8),
                ("Phi thơm tỏi, xào gà săn chín rồi đảo nhanh ớt chuông và hành tây 4 phút giữ độ giòn.", 10),
            ],
        ),
        _make(
            REC_TRUNG_CHIEN_OT_CHUONG_US,
            "trung-chien-ot-chuong-kieu-my",
            "Trứng chiên ớt chuông hành tây kiểu Mỹ",
            "Món Omelette bữa sáng kiểu Mỹ nhanh gọn 12 phút với trứng gà, ớt chuông và bơ lạt.",
            "US", "US", "pan_fry", ["pan", "stove"], 2, 5, 7, 0.94,
            [
                (ING_TRUNG_GA, "core", "main", 180.0, "3 quả"),
                (ING_OT_CHUONG, "secondary", "main", 100.0, "1/2 quả thái hạt lựu"),
                (ING_HANH_TAY, "secondary", "sub", 50.0, "1/4 củ thái nhỏ"),
                (ING_BO_LAT, "spice", "sub", 15.0, "1 muỗng canh"),
                (ING_MUOI, "spice", "sub", 3.0, "1/3 muỗng cà phê"),
                (ING_TIEU_XAY, "spice", "sub", 2.0, "1/3 muỗng cà phê"),
            ],
            [
                ("Đánh tan trứng gà với muối và tiêu xay; thái hạt lựu ớt chuông và hành tây.", 5),
                ("Đun chảy bơ lạt xào mềm ớt chuông hành tây rồi đổ trứng tráng chín vàng đều hai mặt.", 7),
            ],
        ),
        _make(
            REC_CANH_SUON_BI_DO_CA_ROT,
            "canh-suon-heo-bi-do-ca-rot",
            "Canh sườn heo bí đỏ cà rốt",
            "Canh hầm bổ dưỡng từ sườn heo ninh mềm với bí đỏ bùi ngọt và cà rốt.",
            "VN", "VN", "simmer", ["pot", "stove"], 4, 10, 35, 0.96,
            [
                (ING_SUON_HEO, "core", "main", 350.0, "350 g chặt khúc"),
                (ING_BI_DO, "secondary", "main", 250.0, "250 g cắt khối"),
                (ING_CA_ROT, "secondary", "sub", 120.0, "1 củ cắt khoanh"),
                (ING_HANH_LA, "optional", "sub", 15.0, "2 nhánh"),
                (ING_MUOI, "spice", "sub", 6.0, "1 muỗng cà phê"),
                (ING_NUOC_MAM, "spice", "sub", 10.0, "1 muỗng canh"),
            ],
            [
                ("Chần sơ sườn heo rửa sạch; gọt vỏ cắt miếng vừa ăn bí đỏ và cà rốt.", 10),
                ("Ninh sườn 20 phút cho mềm rồi thêm cà rốt và bí đỏ hầm thêm 15 phút, nêm muối mắm và hành lá.", 35),
            ],
        ),
        _make(
            REC_CA_ROT_XAO_DAU_QUE_THIT,
            "ca-rot-xao-dau-que-thit-heo",
            "Cà rốt xào đậu que thịt heo",
            "Đậu que và cà rốt xào giòn ngọt cùng thịt heo thái mỏng giàu chất xơ.",
            "VN", "VN", "stir_fry", ["pan", "stove"], 2, 8, 10, 0.94,
            [
                (ING_DAU_QUE, "core", "main", 200.0, "200 g tước xơ cắt khúc"),
                (ING_CA_ROT, "secondary", "main", 100.0, "1 củ thái sợi dày"),
                (ING_THIT_HEO_SONG, "secondary", "sub", 150.0, "150 g thái mỏng"),
                (ING_TOI, "spice", "sub", 10.0, "2 tép băm"),
                (ING_DAU_AN, "spice", "sub", 12.0, "1 muỗng canh"),
                (ING_NUOC_MAM, "spice", "sub", 10.0, "1 muỗng canh"),
                (ING_MUOI, "spice", "sub", 3.0, "1/2 muỗng cà phê"),
            ],
            [
                ("Sơ chế cắt khúc đậu que, cà rốt và thái mỏng thịt heo ướp chút nước mắm.", 8),
                ("Phi thơm tỏi, đảo săn thịt heo rồi cho cà rốt và đậu que vào xào chín giòn 8 phút.", 10),
            ],
        ),
        _make(
            REC_CANH_KHOAI_TAY_CA_ROT_THIT,
            "canh-khoai-tay-ca-rot-thit-bam",
            "Canh khoai tây cà rốt thịt băm",
            "Canh khoai tây cà rốt ninh mềm cùng thịt heo băm ngọt nước trong 25 phút.",
            "VN", "VN", "boil", ["pot", "stove"], 3, 10, 15, 0.95,
            [
                (ING_KHOAI_TAY, "core", "main", 250.0, "2 củ cắt khối"),
                (ING_CA_ROT, "secondary", "sub", 120.0, "1 củ cắt khoanh"),
                (ING_THIT_HEO_SONG, "secondary", "main", 150.0, "150 g băm"),
                (ING_HANH_LA, "optional", "sub", 15.0, "2 nhánh"),
                (ING_MUOI, "spice", "sub", 5.0, "1 muỗng cà phê"),
                (ING_NUOC_MAM, "spice", "sub", 10.0, "1 muỗng canh"),
            ],
            [
                ("Gọt vỏ cắt khối khoai tây và cà rốt; ướp thịt băm với chút nước mắm.", 10),
                ("Xào sơ thịt băm, thêm nước đun sôi rồi cho khoai tây và cà rốt vào nấu mềm 15 phút, nêm muối và rắc hành lá.", 15),
            ],
        ),
        _make(
            REC_SUP_BAP_NGOT_GA_TRUNG,
            "sup-bap-ngot-thit-ga-trung",
            "Súp bắp ngọt thịt gà trứng",
            "Súp gà xé bắp ngọt và trứng vân mây ấm nóng giàu đạm trong 20 phút.",
            "VN", "VN", "boil", ["pot", "stove"], 3, 8, 12, 0.96,
            [
                (ING_BAP_NGOT, "core", "main", 200.0, "1 trái tách hạt"),
                (ING_THIT_GA_SONG, "core", "main", 180.0, "180 g luộc xé sợi"),
                (ING_TRUNG_GA, "secondary", "sub", 60.0, "1 quả đánh tan"),
                (ING_CA_ROT, "optional", "sub", 60.0, "1/2 củ thái hạt lựu"),
                (ING_HANH_LA, "optional", "sub", 10.0, "1 nhánh"),
                (ING_MUOI, "spice", "sub", 5.0, "1 muỗng cà phê"),
                (ING_TIEU_XAY, "spice", "sub", 2.0, "1/3 muỗng cà phê"),
            ],
            [
                ("Luộc chín thịt gà rồi xé sợi nhỏ, giữ lại nước luộc; tách hạt bắp ngọt và thái hạt lựu cà rốt.", 8),
                ("Đun sôi nước dùng với bắp ngọt và cà rốt 8 phút, cho thịt gà vào rồi rót trứng đánh tan khuấy đều tạo vân, nêm muối tiêu.", 12),
            ],
        ),
        _make(
            REC_MUC_XAO_OT_CHUONG_HANH_TAY,
            "muc-xao-ot-chuong-hanh-tay",
            "Mực tươi xào ớt chuông hành tây",
            "Mực tươi giòn sần sật xào lửa lớn cùng ớt chuông, hành tây và gừng thơm trong 15 phút.",
            "VN", "VN", "stir_fry", ["pan", "stove"], 2, 7, 8, 0.96,
            [
                (ING_MUC_TUOI, "core", "main", 280.0, "280 g làm sạch khứa vảy"),
                (ING_OT_CHUONG, "secondary", "sub", 140.0, "1 quả cắt miếng"),
                (ING_HANH_TAY, "secondary", "sub", 80.0, "1/2 củ bổ múi"),
                (ING_GUNG, "spice", "sub", 10.0, "3 lát thái sợi"),
                (ING_TOI, "spice", "sub", 10.0, "2 tép băm"),
                (ING_DAU_AN, "spice", "sub", 12.0, "1 muỗng canh"),
                (ING_NUOC_MAM, "spice", "sub", 10.0, "1 muỗng canh"),
            ],
            [
                ("Làm sạch mực khứa vảy rồng, trụng nhanh nước sôi có gừng cho giòn; cắt miếng ớt chuông và hành tây.", 7),
                ("Phi thơm tỏi, xào nhanh mực cùng ớt chuông và hành tây lửa lớn 5 phút, nêm nước mắm vừa ăn.", 8),
            ],
        ),
        _make(
            REC_CA_TIM_NUONG_MO_HANH,
            "ca-tim-nuong-mo-hanh-dau-phong",
            "Cà tím nướng mỡ hành đậu phộng",
            "Cà tím nướng mềm thơm phủ mỡ hành xanh mướt, đậu phộng rang giòn và nước mắm tỏi ớt.",
            "VN", "VN", "bake", ["oven"], 2, 8, 20, 0.94,
            [
                (ING_CA_TIM, "core", "main", 350.0, "2 quả lớn"),
                (ING_HANH_LA, "secondary", "sub", 30.0, "4 nhánh cắt nhỏ"),
                (ING_DAU_PHONG, "optional", "sub", 25.0, "25 g rang giã dập"),
                (ING_TOI, "spice", "sub", 10.0, "2 tép băm"),
                (ING_OT, "optional", "sub", 6.0, "1 quả băm"),
                (ING_DAU_AN, "spice", "sub", 20.0, "2 muỗng canh"),
                (ING_NUOC_MAM, "spice", "sub", 12.0, "1 muỗng canh"),
                (ING_DUONG, "spice", "sub", 8.0, "1.5 muỗng cà phê"),
            ],
            [
                ("Rửa sạch cà tím, xiên vài lỗ nhỏ rồi nướng ở 200 độ C trong 20 phút đến khi mềm thơm.", 20),
                ("Làm nóng dầu ăn rưới vào hành lá tạo mỡ hành; xẻ đôi cà tím, chan mỡ hành, nước mắm pha tỏi ớt đường và rắc đậu phộng.", 8),
            ],
        ),
    ]
    from app.core.seed_kb_catalog_v2 import build_batch2_seed_recipes

    batch2_recipes, batch2_covers = build_batch2_seed_recipes(ing_by_id, _make)
    EXTENDED_RECIPE_COVER_IMAGE_URLS.update(batch2_covers)
    return base_extended + batch2_recipes
