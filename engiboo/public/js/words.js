// Engiboo vocabulary. Each topic: Polish name, icon, free (playable without a plan), words.
// Word: en (what Boo says), pl (Polish), e (emoji picture) or c (colour) or n (number).
window.ENGIBOO_TOPICS = [
  { id: "animals", pl: "Zwierzęta", en: "Animals", icon: "🐶", color: "#2f6fe0", free: true, words: [
    { en: "cat", pl: "kot", e: "🐱" }, { en: "dog", pl: "pies", e: "🐶" }, { en: "cow", pl: "krowa", e: "🐮" },
    { en: "pig", pl: "świnka", e: "🐷" }, { en: "duck", pl: "kaczka", e: "🦆" }, { en: "fish", pl: "ryba", e: "🐟" },
    { en: "horse", pl: "koń", e: "🐴" }, { en: "frog", pl: "żaba", e: "🐸" }, { en: "lion", pl: "lew", e: "🦁" },
    { en: "monkey", pl: "małpka", e: "🐵" }, { en: "bird", pl: "ptak", e: "🐦" }, { en: "rabbit", pl: "królik", e: "🐰" },
  ]},
  { id: "colors", pl: "Kolory", en: "Colours", icon: "🎨", color: "#e0457b", free: true, words: [
    { en: "red", pl: "czerwony", c: "#e53935" }, { en: "blue", pl: "niebieski", c: "#1e66f5" },
    { en: "green", pl: "zielony", c: "#2e9d43" }, { en: "yellow", pl: "żółty", c: "#fdd835" },
    { en: "orange", pl: "pomarańczowy", c: "#fb8c00" }, { en: "purple", pl: "fioletowy", c: "#8e44ad" },
    { en: "pink", pl: "różowy", c: "#f48fb1" }, { en: "black", pl: "czarny", c: "#212121" },
    { en: "white", pl: "biały", c: "#ffffff" }, { en: "brown", pl: "brązowy", c: "#795548" },
  ]},
  { id: "food", pl: "Jedzenie", en: "Food", icon: "🍎", color: "#e53935", words: [
    { en: "apple", pl: "jabłko", e: "🍎" }, { en: "banana", pl: "banan", e: "🍌" }, { en: "orange", pl: "pomarańcza", e: "🍊" },
    { en: "grapes", pl: "winogrona", e: "🍇" }, { en: "bread", pl: "chleb", e: "🍞" }, { en: "milk", pl: "mleko", e: "🥛" },
    { en: "egg", pl: "jajko", e: "🥚" }, { en: "cheese", pl: "ser", e: "🧀" }, { en: "carrot", pl: "marchewka", e: "🥕" },
    { en: "pizza", pl: "pizza", e: "🍕" }, { en: "cake", pl: "ciasto", e: "🍰" }, { en: "strawberry", pl: "truskawka", e: "🍓" },
  ]},
  { id: "numbers", pl: "Liczby", en: "Numbers", icon: "🔢", color: "#f59e0b", words: [
    { en: "one", pl: "jeden", n: 1 }, { en: "two", pl: "dwa", n: 2 }, { en: "three", pl: "trzy", n: 3 },
    { en: "four", pl: "cztery", n: 4 }, { en: "five", pl: "pięć", n: 5 }, { en: "six", pl: "sześć", n: 6 },
    { en: "seven", pl: "siedem", n: 7 }, { en: "eight", pl: "osiem", n: 8 }, { en: "nine", pl: "dziewięć", n: 9 },
    { en: "ten", pl: "dziesięć", n: 10 },
  ]},
  { id: "toys", pl: "Zabawki i szkoła", en: "Toys", icon: "🧸", color: "#14b8a6", words: [
    { en: "ball", pl: "piłka", e: "⚽" }, { en: "teddy", pl: "miś", e: "🧸" }, { en: "car", pl: "samochód", e: "🚗" },
    { en: "book", pl: "książka", e: "📖" }, { en: "pencil", pl: "ołówek", e: "✏️" }, { en: "bag", pl: "plecak", e: "🎒" },
    { en: "kite", pl: "latawiec", e: "🪁" }, { en: "robot", pl: "robot", e: "🤖" }, { en: "train", pl: "pociąg", e: "🚂" },
    { en: "drum", pl: "bęben", e: "🥁" }, { en: "boat", pl: "łódka", e: "⛵" }, { en: "doll", pl: "lalka", e: "🪆" },
  ]},
  { id: "body", pl: "Ciało", en: "My body", icon: "👂", color: "#8e44ad", words: [
    { en: "eye", pl: "oko", e: "👁️" }, { en: "ear", pl: "ucho", e: "👂" }, { en: "nose", pl: "nos", e: "👃" },
    { en: "mouth", pl: "usta", e: "👄" }, { en: "hand", pl: "ręka", e: "✋" }, { en: "foot", pl: "stopa", e: "🦶" },
    { en: "leg", pl: "noga", e: "🦵" }, { en: "tooth", pl: "ząb", e: "🦷" }, { en: "head", pl: "głowa", e: "🙂" },
  ]},
  { id: "clothes", pl: "Ubrania", en: "Clothes", icon: "👕", color: "#1f4fae", words: [
    { en: "hat", pl: "kapelusz", e: "👒" }, { en: "shoes", pl: "buty", e: "👟" }, { en: "dress", pl: "sukienka", e: "👗" },
    { en: "T-shirt", pl: "koszulka", e: "👕" }, { en: "socks", pl: "skarpetki", e: "🧦" }, { en: "coat", pl: "płaszcz", e: "🧥" },
    { en: "scarf", pl: "szalik", e: "🧣" }, { en: "gloves", pl: "rękawiczki", e: "🧤" }, { en: "cap", pl: "czapka z daszkiem", e: "🧢" },
  ]},
  { id: "nature", pl: "Pogoda i przyroda", en: "Nature", icon: "☀️", color: "#0d7f73", words: [
    { en: "sun", pl: "słońce", e: "☀️" }, { en: "rain", pl: "deszcz", e: "🌧️" }, { en: "snow", pl: "śnieg", e: "❄️" },
    { en: "tree", pl: "drzewo", e: "🌳" }, { en: "flower", pl: "kwiatek", e: "🌸" }, { en: "cloud", pl: "chmura", e: "☁️" },
    { en: "star", pl: "gwiazda", e: "⭐" }, { en: "moon", pl: "księżyc", e: "🌙" }, { en: "rainbow", pl: "tęcza", e: "🌈" },
  ]},
];

// Extra, harder words only for the Odkrywca level (7–10 years).
(() => {
  const ADV = {
    animals: [["elephant","słoń","🐘"],["giraffe","żyrafa","🦒"],["tiger","tygrys","🐯"],["penguin","pingwin","🐧"],["crocodile","krokodyl","🐊"],["kangaroo","kangur","🦘"],["owl","sowa","🦉"],["butterfly","motyl","🦋"],["snake","wąż","🐍"],["bear","niedźwiedź","🐻"]],
    colors: [["grey","szary","#9e9e9e"],["gold","złoty","#d4a017"],["dark blue","ciemnoniebieski","#0d2c6b"],["light green","jasnozielony","#9be37a"]],
    food: [["sandwich","kanapka","🥪"],["soup","zupa","🍲"],["rice","ryż","🍚"],["chicken","kurczak","🍗"],["ice cream","lody","🍦"],["potato","ziemniak","🥔"],["tomato","pomidor","🍅"],["watermelon","arbuz","🍉"],["juice","sok","🧃"],["chocolate","czekolada","🍫"]],
    numbers: [["eleven","jedenaście",11],["twelve","dwanaście",12],["thirteen","trzynaście",13],["fifteen","piętnaście",15],["twenty","dwadzieścia",20],["fifty","pięćdziesiąt",50],["one hundred","sto",100]],
    toys: [["scissors","nożyczki","✂️"],["ruler","linijka","📏"],["computer","komputer","💻"],["puzzle","puzzle","🧩"],["crayon","kredka","🖍️"],["guitar","gitara","🎸"],["skateboard","deskorolka","🛹"],["balloon","balon","🎈"]],
    body: [["arm","ramię","💪"],["finger","palec","☝️"],["brain","mózg","🧠"],["bone","kość","🦴"],["tongue","język","👅"]],
    clothes: [["jeans","dżinsy","👖"],["glasses","okulary","👓"],["boots","kozaki","🥾"],["swimsuit","strój kąpielowy","🩱"],["crown","korona","👑"],["sunglasses","okulary przeciwsłoneczne","🕶️"]],
    nature: [["wind","wiatr","🌬️"],["storm","burza","⛈️"],["mountain","góra","⛰️"],["sea","morze","🌊"],["leaf","liść","🍃"],["mushroom","grzyb","🍄"],["volcano","wulkan","🌋"],["planet","planeta","🪐"]],
  };
  for (const t of window.ENGIBOO_TOPICS) {
    for (const [en, pl, x] of ADV[t.id] || []) {
      const w = { en, pl, adv: true };
      if (typeof x === "number") w.n = x; else if (x.startsWith("#")) w.c = x; else w.e = x;
      t.words.push(w);
    }
  }
})();

// Starter phrases for chatting with Boo, by level.
window.ENGIBOO_CHAT_IDEAS = {
  1: ["Hello Boo!", "I am happy.", "I like cats.", "Red!", "Bye bye!"],
  2: ["Hello Boo! How are you?", "My favourite colour is blue.", "I have a dog.", "What do you like?", "Can we play a game?"],
};
