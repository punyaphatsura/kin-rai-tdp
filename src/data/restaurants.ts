export type Category =
  | "Thai" | "Japanese" | "Korean" | "Chinese" | "Western"
  | "Coffee & Cafe" | "Desserts & Bakery" | "Other";

export const CATEGORIES: Category[] = [
  "Thai", "Japanese", "Korean", "Chinese", "Western", "Coffee & Cafe", "Desserts & Bakery", "Other",
];

// Price per person: 1 = under 100฿ (budget), 2 = 100–200฿, 3 = 200–400฿, 4 = 400฿+.
// Estimates: the official directory lists no prices.
export type Tier = 1 | 2 | 3 | 4;
export const TIERS: Tier[] = [1, 2, 3, 4];

// Meal = a proper meal; sweet = desserts, bakery, snacks and drinks.
// Defaults from category (see kindOf); `kind` on a shop overrides it.
export type Kind = "meal" | "sweet";
export const KINDS: Kind[] = ["meal", "sweet"];

export interface Restaurant {
  id: number; // True Digital Park shop id; saved "already ate" lists key on it, keep it stable
  name: string;
  nameTh?: string;
  cuisine?: string;
  category: Category;
  tier: Tier;
  zone: "East" | "West";
  floor: string;
  hours?: string;
  kind?: Kind;
}

export const kindOf = (r: Restaurant): Kind =>
  r.kind ?? (r.category === "Coffee & Cafe" || r.category === "Desserts & Bakery" ? "sweet" : "meal");

export const DATA_UPDATED = "9 Dec 2026";
export const SOURCE_URL = "https://www.truedigitalpark.com/shop";

// From the True Digital Park shop directory (Dining), 9 Dec 2026. "The Barrel" left out: wine retail.
export const restaurants: Restaurant[] = [
  { id: 172, name: "% Arabica", category: "Coffee & Cafe", tier: 3, zone: "East", floor: "3F", hours: "07:00-20:00" },
  { id: 77, name: "101 & Co. Coffee Station", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "2F", hours: "08:00-17:30" },
  { id: 98, name: "1:2 Coffee", category: "Coffee & Cafe", tier: 1, zone: "West", floor: "1F", hours: "08:00-18:00" },
  { id: 153, name: "1:2 Coffee", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "1F", hours: "08:00-18:00" },
  { id: 168, name: "Albatross Coffee Roasters", category: "Coffee & Cafe", tier: 3, zone: "West", floor: "2F", hours: "10:00-21:00" },
  { id: 190, name: "Allday Fresh", nameTh: "ออลล์เดย์เฟรช", cuisine: "Cold-pressed juice", category: "Coffee & Cafe", tier: 1, zone: "West", floor: "1F", hours: "07:00-20:00" },
  { id: 166, name: "At Coco", cuisine: "Coconut drinks/products", category: "Desserts & Bakery", tier: 1, zone: "West", floor: "1F", hours: "10:00-21:00" },
  { id: 95, name: "Au Bon Pain", cuisine: "Bakery cafe", category: "Desserts & Bakery", tier: 3, zone: "West", floor: "1F", hours: "07:00-18:00", kind: "meal" },
  { id: 201, name: "Auntie Anne's", nameTh: "อานตี้ แอนส์", category: "Desserts & Bakery", tier: 1, zone: "East", floor: "1F", hours: "10:00-21:00" },
  { id: 91, name: "BAAN YING ORIGINAL SIAM KITCHEN RESTAURANT", nameTh: "บ้านหญิง", category: "Thai", tier: 3, zone: "West", floor: "1F", hours: "10:00-22:00" },
  { id: 40, name: "Bar B Q Plaza", nameTh: "บาร์บีคิวพลาซ่า", cuisine: "Thai grill/BBQ chain", category: "Other", tier: 3, zone: "East", floor: "2F", hours: "10:00-22:00" },
  { id: 181, name: "Baron’s Bar by The Cheese Baron", nameTh: "บารอนส์ บาร์ บาย เดอะ ชีส บารอน", cuisine: "Greek yogurt bar", category: "Desserts & Bakery", tier: 3, zone: "East", floor: "1F", hours: "10:00-22:00" },
  { id: 180, name: "BARTELS - Sourdough Sandwiches, Coffee & Juicery", cuisine: "Sourdough sandwiches", category: "Western", tier: 3, zone: "East", floor: "1F", hours: "07:00-18:00" },
  { id: 32, name: "Bonchon", category: "Korean", tier: 3, zone: "East", floor: "1F", hours: "10:00-21:00" },
  { id: 155, name: "boost juice", nameTh: "บูสท์จูซบาร์", cuisine: "Juice & smoothie bar", category: "Coffee & Cafe", tier: 2, zone: "East", floor: "2F", hours: "10:00-21:00" },
  { id: 148, name: "Bowlito", cuisine: "Brunch/salad cafe", category: "Western", tier: 3, zone: "East", floor: "2F", hours: "10:00-22:00" },
  { id: 78, name: "Café Amazon", nameTh: "คาเฟ่ อเมซอน", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "B2", hours: "07:30-19:00" },
  { id: 103, name: "Captain Squid Croissant", nameTh: "กัปตันสควิด ครัวซองค์", category: "Desserts & Bakery", tier: 2, zone: "West", floor: "1F", hours: "08:00-18:00" },
  { id: 228, name: "Chalong", cuisine: "Thai tea shop", category: "Coffee & Cafe", tier: 1, zone: "West", floor: "1F", hours: "08:00-19:00" },
  { id: 33, name: "ChaTraMue", nameTh: "ชาตรามือ", cuisine: "Thai tea", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "1F", hours: "08:00-20:00" },
  { id: 41, name: "Chen", nameTh: "เฉิน", cuisine: "Chinese izakaya / Eastern-Thai food", category: "Chinese", tier: 3, zone: "East", floor: "2F", hours: "10:00-00:00" },
  { id: 42, name: "Chester’s", nameTh: "เชสเตอร์", cuisine: "Thai fast-food chain (grilled chicken)", category: "Thai", tier: 2, zone: "East", floor: "2F", hours: "10:00-21:00" },
  { id: 170, name: "Chongdee Teahouse - โรงชาชงดี", cuisine: "Southern Thai tea shop", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "2F", hours: "10:00-21:00" },
  { id: 43, name: "Choongman Chicken", nameTh: "ชุงมัน ชิคเค่น", category: "Korean", tier: 3, zone: "East", floor: "2F", hours: "10:00-22:00" },
  { id: 207, name: "Chum Chum", nameTh: "Chum Chum ฉ่ำ ฉ่ำ", cuisine: "Herbal tea bar", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "2F", hours: "10:00-22:00" },
  { id: 205, name: "CQK MALA Hotpot", category: "Chinese", tier: 3, zone: "East", floor: "2F", hours: "10:30-22:00" },
  { id: 217, name: "CTM", nameTh: "ซีทีเอ็ม", cuisine: "Tea bar", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "2F", hours: "08:00-21:00" },
  { id: 76, name: "Dairy Queen", nameTh: "แดรี่ ควีน", category: "Desserts & Bakery", tier: 1, zone: "East", floor: "1F", hours: "10:00-21:00" },
  { id: 99, name: "DOU", nameTh: "DOU' 荳 - โต้ว", cuisine: "Soy milk", category: "Chinese", tier: 1, zone: "West", floor: "1F", hours: "10:00-20:00", kind: "sweet" },
  { id: 94, name: "Fantuan", nameTh: "ฟ่านถวน", cuisine: "Taiwanese rice balls (Thai-Taiwanese)", category: "Chinese", tier: 1, zone: "West", floor: "1F", hours: "09:00-19:00" },
  { id: 105, name: "FATT CHICKEN RICE", cuisine: "Singapore-style chicken rice", category: "Other", tier: 3, zone: "West", floor: "1F", hours: "10:00-22:00" },
  { id: 200, name: "Fuku Matcha", nameTh: "ฟุกุมัทฉะ", category: "Coffee & Cafe", tier: 3, zone: "East", floor: "B2", hours: "10:00-21:00" },
  { id: 93, name: "GAGA", nameTh: "กาก้า", cuisine: "Tea & mousse drinks", category: "Coffee & Cafe", tier: 1, zone: "West", floor: "1F", hours: "10:00-19:00" },
  { id: 45, name: "getfresh", nameTh: "เก็ตเฟรช", cuisine: "Healthy fast-casual", category: "Western", tier: 3, zone: "East", floor: "2F", hours: "08:00-22:00" },
  { id: 46, name: "GINGER FARM kitchen", nameTh: "จินเจอร์ ฟาร์ม คิทเช่น", cuisine: "Northern Thai", category: "Thai", tier: 3, zone: "East", floor: "3F", hours: "10:00-22:00" },
  { id: 223, name: "Go-Ang Pratunam Chicken Rice", nameTh: "โกอ่างข้าวมันไก่ประตูน้ำ", cuisine: "Hainanese-style chicken rice", category: "Thai", tier: 2, zone: "East", floor: "2F", hours: "10:00-22:00" },
  { id: 14, name: "GONGJIN", cuisine: "Korean fishing-village style bar/restaurant", category: "Korean", tier: 3, zone: "East", floor: "1F", hours: "10:00-00:00" },
  { id: 79, name: "Guss Damn Good", nameTh: "กัสส์แดมน์กู๊ด", cuisine: "Craft ice cream", category: "Desserts & Bakery", tier: 3, zone: "East", floor: "1F", hours: "10:00-21:00" },
  { id: 47, name: "Hachiban Ramen", nameTh: "ฮะจิบัง ราเมน", cuisine: "Ramen", category: "Japanese", tier: 2, zone: "East", floor: "2F", hours: "10:00-22:00" },
  { id: 191, name: "Hiyori Matcha", nameTh: "ฮิโยริมัทฉะ", cuisine: "Matcha", category: "Coffee & Cafe", tier: 3, zone: "West", floor: "1F", hours: "07:00-18:00" },
  { id: 72, name: "IRONPAN", cuisine: "Premium Thai street food", category: "Thai", tier: 3, zone: "East", floor: "2F", hours: "10:00-21:00" },
  { id: 167, name: "JIAN CHA Tea", cuisine: "Chinese tea drinks", category: "Coffee & Cafe", tier: 1, zone: "West", floor: "2F", hours: "10:00-21:00" },
  { id: 216, name: "Jones' Salad", category: "Western", tier: 3, zone: "East", floor: "2F", hours: "10:00-22:00" },
  { id: 81, name: "KAMU TEA", nameTh: "คามุ ที", cuisine: "Tea/matcha drinks", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "1F", hours: "10:00-21:00" },
  { id: 97, name: "Karun Thai Tea", nameTh: "ชาไทยการัน", cuisine: "Thai tea", category: "Coffee & Cafe", tier: 1, zone: "West", floor: "1F", hours: "09:00-19:30" },
  { id: 174, name: "katsuya", nameTh: "คัตสึยะ", cuisine: "Tonkatsu", category: "Japanese", tier: 3, zone: "East", floor: "2F", hours: "10:00-21:00" },
  { id: 160, name: "kawna", nameTh: "ข้าวหน้า", cuisine: "Creative rice-bowl concept", category: "Other", tier: 2, zone: "East", floor: "2F", hours: "10:00-21:00" },
  { id: 92, name: "Keaw Kai Krob", nameTh: "แก้วไก่กรอบ", cuisine: "Isaan", category: "Thai", tier: 2, zone: "West", floor: "1F", hours: "10:00-21:00" },
  { id: 50, name: "KFC", nameTh: "เคเอฟซี", category: "Western", tier: 2, zone: "East", floor: "1F", hours: "09:00-02:00" },
  { id: 89, name: "Kirie", nameTh: "คีรี", category: "Other", tier: 3, zone: "East", floor: "1F", hours: "10:00-21:00" },
  { id: 37, name: "KOI Thé", cuisine: "Taiwanese tea", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "1F", hours: "10:00-21:00" },
  { id: 82, name: "Krispy Kreme", nameTh: "คริสปี้ ครีม", cuisine: "Doughnuts", category: "Desserts & Bakery", tier: 1, zone: "East", floor: "1F", hours: "09:00-21:00" },
  { id: 184, name: "Krua Bangna To go", nameTh: "ครัวบางนา ทูโก", cuisine: "Thai grab-and-go", category: "Thai", tier: 1, zone: "East", floor: "1F", hours: "10:00-22:00" },
  { id: 51, name: "Kubkao’ Kubpla", nameTh: "กับข้าว’ กับปลา", category: "Thai", tier: 3, zone: "East", floor: "1F", hours: "09:00-22:00" },
  { id: 104, name: "LINESEN BEEF NOODLE", nameTh: "ก๋วยเตี๋ยวเรือลายเส้น", cuisine: "Boat noodles", category: "Thai", tier: 3, zone: "West", floor: "1F", hours: "10:00-22:00" },
  { id: 74, name: "Lotus's Eatery", cuisine: "Food court", category: "Other", tier: 1, zone: "East", floor: "2F", hours: "10:00-21:00" },
  { id: 218, name: "LT FISH", category: "Other", tier: 3, zone: "East", floor: "2F", hours: "10:00-22:00" },
  { id: 83, name: "MARU WAFFLE", nameTh: "มารุวาฟเฟิล", cuisine: "Hong Kong waffles", category: "Desserts & Bakery", tier: 1, zone: "East", floor: "1F", hours: "08:30-21:00" },
  { id: 54, name: "McDonald’s", nameTh: "แมคโดนัลด์", category: "Western", tier: 2, zone: "East", floor: "2F", hours: "08:00-22:00" },
  { id: 101, name: "Mikka", nameTh: "มิกก้า", category: "Desserts & Bakery", tier: 1, zone: "West", floor: "1F", hours: "08:30-19:00" },
  { id: 192, name: "Mini ミニ oriental speedbar", nameTh: "มินิ โอเรียนทอล สปีดบาร์", cuisine: "Tea speed bar", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "1F", hours: "10:00-21:00" },
  { id: 56, name: "MK Restaurants", nameTh: "เอ็มเค เรสโตรองต์", cuisine: "Thai-style sukiyaki", category: "Thai", tier: 3, zone: "East", floor: "2F", hours: "10:00-22:00" },
  { id: 182, name: "Mr.Shake", nameTh: "มิสเตอร์เชค", cuisine: "Bubble milk tea", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "1F", hours: "10:00-20:00" },
  { id: 197, name: "Namtaohuu Pu Pla", nameTh: "น้ำเต้าหู้ปูปลา", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "1F", hours: "10:00-21:00" },
  { id: 57, name: "Nittaya Kai Yang", nameTh: "นิตยาไก่ย่าง", cuisine: "Isaan grilled chicken", category: "Thai", tier: 3, zone: "East", floor: "1F", hours: "10:00-22:00" },
  { id: 224, name: "Nori Nomad", nameTh: "โนริ โนแมด", cuisine: "Halal Japanese", category: "Japanese", tier: 3, zone: "West", floor: "1F", hours: "10:00-21:00" },
  { id: 154, name: "nose tea", nameTh: "โนส ที", cuisine: "Fruit tea with cheese foam", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "2F", hours: "10:00-21:00" },
  { id: 212, name: "Olino Crepe & Tea", cuisine: "Crepes & tea", category: "Desserts & Bakery", tier: 1, zone: "East", floor: "2F", hours: "10:00-22:00" },
  { id: 194, name: "ootoya", nameTh: "โอโตยะ", category: "Japanese", tier: 3, zone: "East", floor: "2F", hours: "10:00-21:00" },
  { id: 59, name: "OysterBay", cuisine: "Thai-Japanese izakaya", category: "Japanese", tier: 3, zone: "East", floor: "2F", hours: "10:00-00:00" },
  { id: 60, name: "Panda Mala", category: "Chinese", tier: 3, zone: "East", floor: "2F", hours: "10:30-20:30" },
  { id: 198, name: "Potato Corner", nameTh: "โปเตโต้ คอร์เนอร์", category: "Other", tier: 1, zone: "East", floor: "1F", hours: "10:00-21:00", kind: "sweet" },
  { id: 219, name: "Ringer Hut", nameTh: "ริงเกอร์ฮัท", cuisine: "Nagasaki champon noodles", category: "Japanese", tier: 2, zone: "East", floor: "2F", hours: "10:00-21:30" },
  { id: 90, name: "S&P", nameTh: "เอส แอนด์ พี", cuisine: "S&P bakery shop", category: "Desserts & Bakery", tier: 1, zone: "East", floor: "1F", hours: "08:00-21:00" },
  { id: 195, name: "Self. Smoothie", nameTh: "เซส สมูทตี้", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "1F", hours: "10:00-21:00" },
  { id: 227, name: "Sizzler Sun & Moon", nameTh: "ซิซซ์เล่อร์ ซัน แอนด์ มูน", cuisine: "Buffet (breakfast/dinner) + salad bar", category: "Western", tier: 4, zone: "East", floor: "2F", hours: "10:00-00:00" },
  { id: 186, name: "Smizzle Burger", nameTh: "สมิซเซิล เบอร์เกอร์", cuisine: "Smash burgers", category: "Western", tier: 3, zone: "East", floor: "1F", hours: "10:00-22:00" },
  { id: 215, name: "SOL EATERY", cuisine: "Cafe/eatery", category: "Coffee & Cafe", tier: 3, zone: "East", floor: "1F", hours: "07:00-20:00", kind: "meal" },
  { id: 63, name: "Starbucks", category: "Coffee & Cafe", tier: 3, zone: "East", floor: "1F", hours: "06:30-22:00" },
  { id: 178, name: "stof.coffee", nameTh: "สต๊อฟ คอฟฟี่", category: "Coffee & Cafe", tier: 3, zone: "East", floor: "1F", hours: "07:00-19:00" },
  { id: 189, name: "SUBWAY", category: "Western", tier: 2, zone: "East", floor: "1F", hours: "10:00-21:00" },
  { id: 231, name: "SUKILOGY", nameTh: "สุกี้โลจี้", cuisine: "DIY suki", category: "Thai", tier: 3, zone: "East", floor: "2F", hours: "10:00-21:00" },
  { id: 203, name: "SUSHIRO", nameTh: "ซูชิโร่", cuisine: "Conveyor-belt sushi", category: "Japanese", tier: 3, zone: "East", floor: "3F", hours: "10:00-22:00" },
  { id: 64, name: "Swensen’s", nameTh: "สเวนเซ่นส์", cuisine: "Ice cream", category: "Desserts & Bakery", tier: 3, zone: "East", floor: "2F", hours: "10:00-22:00" },
  { id: 165, name: "The Steak & More", cuisine: "Steak", category: "Western", tier: 3, zone: "East", floor: "2F", hours: "10:00-22:00" },
  { id: 193, name: "ThongSmith", nameTh: "ทองสมิทธ์", category: "Thai", tier: 3, zone: "East", floor: "1F", hours: "10:00-21:00" },
  { id: 230, name: "Tora Ramen", nameTh: "โทระ ราเมน", cuisine: "Tonkotsu ramen", category: "Japanese", tier: 2, zone: "East", floor: "1F", hours: "10:00-22:00" },
  { id: 151, name: "True Coffee", nameTh: "ทรูคอฟฟี่", category: "Coffee & Cafe", tier: 1, zone: "West", floor: "3F", hours: "07:00-22:00" },
  { id: 66, name: "True Coffee", nameTh: "ทรูคอฟฟี่", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "1F", hours: "07:00-22:00" },
  { id: 67, name: "Vie Ha Long", nameTh: "เวีย ฮา ลอง", cuisine: "Vietnamese", category: "Other", tier: 3, zone: "East", floor: "3F", hours: "10:00-21:00" },
  { id: 86, name: "White Story", nameTh: "ไวท์สตอรี", cuisine: "Bakery", category: "Desserts & Bakery", tier: 2, zone: "East", floor: "1F", hours: "08:30-21:00" },
  { id: 68, name: "Wine Connection", nameTh: "ไวน์ คอนเน็คชั่น", cuisine: "Wine bistro", category: "Western", tier: 4, zone: "East", floor: "3F", hours: "11:00-22:00" },
  { id: 69, name: "Wuagyu", nameTh: "วัวกิว", cuisine: "Premium boat noodles", category: "Thai", tier: 3, zone: "East", floor: "2F", hours: "11:00-21:00" },
  { id: 208, name: "Xanzo Handmade by Ah Ma Shou Zuo", cuisine: "Chinese handmade tea brand", category: "Coffee & Cafe", tier: 3, zone: "West", floor: "1F", hours: "09:00-20:00" },
  { id: 161, name: "Yakiniku Like", cuisine: "Japanese yakiniku", category: "Japanese", tier: 3, zone: "East", floor: "2F", hours: "10:00-21:00" },
  { id: 213, name: "Yoguruto", nameTh: "โยกุรุโตะ", cuisine: "Yogurt smoothies from 49 THB", category: "Coffee & Cafe", tier: 1, zone: "East", floor: "2F", hours: "09:00-19:00" },
  { id: 199, name: "yume pan", nameTh: "ยูเมะปัง", category: "Desserts & Bakery", tier: 1, zone: "East", floor: "1F", hours: "10:00-21:00" },
  { id: 88, name: "YumYumm", nameTh: "ยำยำ", cuisine: "Thai spicy salads (yum)", category: "Thai", tier: 2, zone: "East", floor: "1F", hours: "10:00-21:00" },
  { id: 71, name: "Zaabeli", nameTh: "แซ่บอีลี่", cuisine: "Isaan/spicy Thai", category: "Thai", tier: 2, zone: "East", floor: "1F", hours: "10:00-21:00" },
  { id: 163, name: "เจริญรุ่งเรือง", cuisine: "International buffet (Japanese/Thai/Chinese/European)", category: "Other", tier: 3, zone: "East", floor: "3F", hours: "10:00-21:00" },
];
