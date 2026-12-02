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

// Odkrywca (7–10): sentences at A1/A2 level. {word} marks the gap; x = wrong options.
window.ENGIBOO_SENTENCES = {
  animals: [
    { s: "The elephant {is} very big.", pl: "Słoń jest bardzo duży.", x: ["are", "am"], e: "🐘" },
    { s: "Giraffes {have} long necks.", pl: "Żyrafy mają długie szyje.", x: ["has", "is"], e: "🦒" },
    { s: "A fish {can} swim, but it can't walk.", pl: "Ryba umie pływać, ale nie umie chodzić.", x: ["can't", "does"], e: "🐟" },
    { s: "The cat is {under} the table.", pl: "Kot jest pod stołem.", x: ["on", "in"], e: "🐱" },
    { s: "My dog {likes} playing with a ball.", pl: "Mój pies lubi bawić się piłką.", x: ["like", "liking"], e: "🐶" },
    { s: "There {are} three ducks on the lake.", pl: "Na jeziorze są trzy kaczki.", x: ["is", "am"], e: "🦆" },
    { s: "Monkeys love {eating} bananas.", pl: "Małpy uwielbiają jeść banany.", x: ["eat", "eats"], e: "🐵" },
    { s: "A lion is {bigger} than a cat.", pl: "Lew jest większy niż kot.", x: ["big", "biggest"], e: "🦁" },
    { s: "Penguins {can't} fly, but they can swim.", pl: "Pingwiny nie umieją latać, ale umieją pływać.", x: ["can", "are"], e: "🐧" },
    { s: "{Do} you have a pet?", pl: "Czy masz zwierzątko?", x: ["Does", "Are"], e: "🐰" },
  ],
  colors: [
    { s: "The sky {is} blue today.", pl: "Niebo jest dziś niebieskie.", x: ["are", "be"], e: "🌤️" },
    { s: "Bananas {are} yellow.", pl: "Banany są żółte.", x: ["is", "am"], e: "🍌" },
    { s: "My favourite colour {is} green.", pl: "Mój ulubiony kolor to zielony.", x: ["are", "has"], e: "💚" },
    { s: "If you mix red and white, you get {pink}.", pl: "Gdy zmieszasz czerwony i biały, otrzymasz różowy.", x: ["blue", "black"], e: "🎨" },
    { s: "If you mix blue and yellow, you get {green}.", pl: "Gdy zmieszasz niebieski i żółty, otrzymasz zielony.", x: ["orange", "purple"], e: "🎨" },
    { s: "She {is} wearing a red dress.", pl: "Ona ma na sobie czerwoną sukienkę.", x: ["are", "have"], e: "👗" },
    { s: "What colour {is} your bike?", pl: "Jakiego koloru jest twój rower?", x: ["are", "do"], e: "🚲" },
    { s: "Snow is white and coal is {black}.", pl: "Śnieg jest biały, a węgiel jest czarny.", x: ["yellow", "pink"], e: "❄️" },
    { s: "I {don't} like brown, I like purple.", pl: "Nie lubię brązowego, lubię fioletowy.", x: ["doesn't", "not"], e: "💜" },
    { s: "The grass is {greener} after the rain.", pl: "Po deszczu trawa jest bardziej zielona.", x: ["green", "greenest"], e: "🌱" },
  ],
  food: [
    { s: "I {eat} breakfast at seven o'clock.", pl: "Jem śniadanie o siódmej.", x: ["eats", "eating"], e: "🍳" },
    { s: "She {drinks} milk every morning.", pl: "Ona pije mleko każdego ranka.", x: ["drink", "drinking"], e: "🥛" },
    { s: "Can I have {an} apple, please?", pl: "Czy mogę prosić jabłko?", x: ["a", "many"], e: "🍎" },
    { s: "There {is} some cheese in the fridge.", pl: "W lodówce jest trochę sera.", x: ["are", "am"], e: "🧀" },
    { s: "We {are} having pizza for dinner.", pl: "Na kolację jemy pizzę.", x: ["is", "am"], e: "🍕" },
    { s: "Carrots are good {for} you.", pl: "Marchewki są dla ciebie zdrowe.", x: ["to", "at"], e: "🥕" },
    { s: "How {many} strawberries do you want?", pl: "Ile truskawek chcesz?", x: ["much", "more"], e: "🍓" },
    { s: "Yesterday I {ate} a big piece of cake.", pl: "Wczoraj zjadłem duży kawałek ciasta.", x: ["eat", "eats"], e: "🍰" },
    { s: "I'm hungry. {Let's} make a sandwich!", pl: "Jestem głodny. Zróbmy kanapkę!", x: ["Lets", "Let"], e: "🥪" },
    { s: "Ice cream is {colder} than soup.", pl: "Lody są zimniejsze niż zupa.", x: ["cold", "coldest"], e: "🍦" },
  ],
  numbers: [
    { s: "I {am} eight years old.", pl: "Mam osiem lat.", x: ["is", "have"], e: "🎂" },
    { s: "There are seven days in a {week}.", pl: "Tydzień ma siedem dni.", x: ["month", "year"], e: "📅" },
    { s: "Two plus three {is} five.", pl: "Dwa plus trzy to pięć.", x: ["has", "do"], e: "➕" },
    { s: "Ten minus four is {six}.", pl: "Dziesięć minus cztery to sześć.", x: ["five", "seven"], e: "➖" },
    { s: "My sister {has} twelve pencils.", pl: "Moja siostra ma dwanaście ołówków.", x: ["have", "is"], e: "✏️" },
    { s: "How {old} are you?", pl: "Ile masz lat?", x: ["many", "much"], e: "🧒" },
    { s: "There are twenty children {in} my class.", pl: "W mojej klasie jest dwadzieścia dzieci.", x: ["on", "at"], e: "🏫" },
    { s: "A spider has eight {legs}.", pl: "Pająk ma osiem nóg.", x: ["leg", "arms"], e: "🕷️" },
    { s: "One hundred is {more} than fifty.", pl: "Sto to więcej niż pięćdziesiąt.", x: ["less", "many"], e: "💯" },
    { s: "I go to bed at nine {o'clock}.", pl: "Chodzę spać o dziewiątej.", x: ["hours", "clock"], e: "🕘" },
  ],
  toys: [
    { s: "This is {my} favourite teddy bear.", pl: "To mój ulubiony miś.", x: ["me", "I"], e: "🧸" },
    { s: "Can you {play} the guitar?", pl: "Czy umiesz grać na gitarze?", x: ["plays", "playing"], e: "🎸" },
    { s: "My pencils are {in} my school bag.", pl: "Moje ołówki są w plecaku.", x: ["at", "to"], e: "🎒" },
    { s: "We {play} football after school.", pl: "Gramy w piłkę po szkole.", x: ["plays", "playing"], e: "⚽" },
    { s: "He {has} a new robot.", pl: "On ma nowego robota.", x: ["have", "is"], e: "🤖" },
    { s: "{Whose} kite is this?", pl: "Czyj to latawiec?", x: ["Who's", "Where"], e: "🪁" },
    { s: "I need a ruler {to} draw a line.", pl: "Potrzebuję linijki, żeby narysować linię.", x: ["for", "and"], e: "📏" },
    { s: "Please {don't} touch my computer.", pl: "Proszę, nie dotykaj mojego komputera.", x: ["doesn't", "not"], e: "💻" },
    { s: "The puzzle is too {difficult} for me.", pl: "Ta układanka jest dla mnie za trudna.", x: ["difficulty", "difficultly"], e: "🧩" },
    { s: "Last weekend we {flew} a kite.", pl: "W zeszły weekend puszczaliśmy latawiec.", x: ["fly", "flied"], e: "🪁" },
  ],
  body: [
    { s: "I have two eyes and one {nose}.", pl: "Mam dwoje oczu i jeden nos.", x: ["noses", "ear"], e: "👃" },
    { s: "I {brush} my teeth twice a day.", pl: "Myję zęby dwa razy dziennie.", x: ["brushes", "brushing"], e: "🦷" },
    { s: "We hear {with} our ears.", pl: "Słyszymy uszami.", x: ["on", "by"], e: "👂" },
    { s: "My feet {are} cold.", pl: "Mam zimne stopy.", x: ["is", "am"], e: "🦶" },
    { s: "She {has} long brown hair.", pl: "Ona ma długie brązowe włosy.", x: ["have", "is"], e: "💇" },
    { s: "Wash your {hands} before lunch.", pl: "Umyj ręce przed obiadem.", x: ["hand's", "handes"], e: "✋" },
    { s: "My head {hurts}.", pl: "Boli mnie głowa.", x: ["hurt", "hurting"], e: "🤕" },
    { s: "A giraffe's neck is {longer} than mine.", pl: "Szyja żyrafy jest dłuższa niż moja.", x: ["long", "longest"], e: "🦒" },
    { s: "Touch your knees and {clap} your hands!", pl: "Dotknij kolan i klaśnij w dłonie!", x: ["claps", "clapping"], e: "👏" },
    { s: "The brain {helps} us think.", pl: "Mózg pomaga nam myśleć.", x: ["help", "helping"], e: "🧠" },
  ],
  clothes: [
    { s: "I {am} wearing a blue T-shirt.", pl: "Mam na sobie niebieską koszulkę.", x: ["is", "are"], e: "👕" },
    { s: "Put on your coat, it's {cold}!", pl: "Załóż płaszcz, jest zimno!", x: ["hot", "sunny"], e: "🧥" },
    { s: "These shoes {are} too small.", pl: "Te buty są za małe.", x: ["is", "am"], e: "👟" },
    { s: "She wears glasses {because} she can't see well.", pl: "Ona nosi okulary, bo słabo widzi.", x: ["but", "so"], e: "👓" },
    { s: "{Where} are my socks?", pl: "Gdzie są moje skarpetki?", x: ["What", "Who"], e: "🧦" },
    { s: "In summer I wear a hat {and} sunglasses.", pl: "Latem noszę kapelusz i okulary przeciwsłoneczne.", x: ["but", "or"], e: "🕶️" },
    { s: "My brother {doesn't} like wearing scarves.", pl: "Mój brat nie lubi nosić szalików.", x: ["don't", "isn't"], e: "🧣" },
    { s: "Whose gloves {are} these?", pl: "Czyje to rękawiczki?", x: ["is", "has"], e: "🧤" },
    { s: "Take off your boots, {please}.", pl: "Zdejmij kozaki, proszę.", x: ["thanks", "sorry"], e: "🥾" },
    { s: "The queen is wearing a golden {crown}.", pl: "Królowa ma na głowie złotą koronę.", x: ["crowns", "cap"], e: "👑" },
  ],
  nature: [
    { s: "It {is} raining today.", pl: "Dziś pada deszcz.", x: ["are", "has"], e: "🌧️" },
    { s: "The sun {shines} in the sky.", pl: "Słońce świeci na niebie.", x: ["shine", "shining"], e: "☀️" },
    { s: "In winter it {snows} a lot.", pl: "Zimą często pada śnieg.", x: ["snow", "snowing"], e: "❄️" },
    { s: "There {is} a rainbow after the storm.", pl: "Po burzy jest tęcza.", x: ["are", "am"], e: "🌈" },
    { s: "Birds build nests {in} trees.", pl: "Ptaki budują gniazda na drzewach.", x: ["at", "of"], e: "🐦" },
    { s: "Mount Everest is the {highest} mountain in the world.", pl: "Mount Everest to najwyższa góra na świecie.", x: ["higher", "high"], e: "⛰️" },
    { s: "Leaves {fall} from the trees in autumn.", pl: "Jesienią liście spadają z drzew.", x: ["falls", "falling"], e: "🍂" },
    { s: "Don't {eat} wild mushrooms!", pl: "Nie jedz dzikich grzybów!", x: ["eats", "eating"], e: "🍄" },
    { s: "We can see the moon and stars {at} night.", pl: "Nocą widzimy księżyc i gwiazdy.", x: ["in", "on"], e: "🌙" },
    { s: "Yesterday {was} very windy.", pl: "Wczoraj było bardzo wietrznie.", x: ["is", "were"], e: "🌬️" },
  ],
};
for (const list of Object.values(window.ENGIBOO_SENTENCES)) {
  for (const it of list) {
    it.gap = it.s.match(/\{([^}]+)\}/)[1];
    it.full = it.s.replace(/[{}]/g, "");
  }
}

// Starter phrases for chatting with Boo, by level.
window.ENGIBOO_CHAT_IDEAS = {
  1: ["Hello Boo!", "I am happy.", "I like cats.", "Red!", "Bye bye!"],
  2: ["Hello Boo! How are you?", "My favourite colour is blue.", "I have a dog.", "What do you like?", "Can we play a game?"],
};
