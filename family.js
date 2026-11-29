// The four of us. `id` must stay lowercase and match firestore.rules.
export const FAMILY = [
  { id: "mark", name: "Mark", emoji: "🎅" },
  { id: "calla", name: "Calla", emoji: "🍋" },
  { id: "axel", name: "Axel", emoji: "🏀" },
  { id: "jade", name: "Jade", emoji: "⛷️" },
];

// Behind the scenes each person signs in as <id>@this-domain. No email is ever
// sent; example.com is a reserved domain, so it can't belong to anyone.
export const EMAIL_DOMAIN = "kalbach.example.com";

// Starting wish lists (from the 2026 Google Doc). Each person's items are added
// automatically the first time they set their password.
export const SEED = {
  mark: [
    { title: "Sperry topsiders with a rubber sole", details: "Size 10. Tan, not dark." },
    { title: "Long sleeve graphic tees", details: "White, or any color except gray, olive, navy, light blue, dark green." },
    { title: "Nice foil cutter for wine bottles" },
  ],
  calla: [
    { title: "Jams in little jars", details: "Preferably red fruits." },
    { title: "Collapsible twist-to-fold car windshield sunshade", details: "$5 at Dollar Tree." },
    { title: "Silk bandana / scarf with a cool design" },
    {
      title: "Irish coffee mug",
      details:
        "Glass, pedestal foot or stem, sturdy handle. Traditional vintage style, nothing fancy or expensive. $2.99 at World Market, budget one at Dollar Tree. Just 1, or a set of 4 or 6 for guests.",
    },
    { title: "Cuisinart Automatic Grind & Brew (10 cup thermal)", details: "$149.95 at Sur La Table." },
    {
      title: "Limoncello from Italy",
      details:
        "Only 4 ingredients: lemon peels, pure alcohol, sugar, water. No food dyes, citric acid, or natural flavors! Look for IGP: \"Limone di Sorrento IGP\" or \"Limone Costa d'Amalfi IGP\" on the front label. No tax in DE! Top choice: Pallini (Rome, Amalfi lemons). Budget/all-purpose: Caravella. Others: Limoncello di Capri, Lucano, Villa Massa.",
    },
    { title: "Wawa Fireside Collection Tumbler 24oz" },
  ],
  axel: [
    { title: "More Sixers gear", details: "Hats, sweatshirts, tees. Size large." },
    { title: "Legos" },
    {
      title: "AirFly",
      details: "For Bluetooth headphones while traveling.",
      links: [{ label: "Twelve South AirFly", url: "https://www.twelvesouth.com/products/airfly" }],
    },
    {
      title: "Nice high quality carry-on suitcase",
      details: "Mine is getting old. Doesn't have to be this exact brand.",
      links: [{ label: "Béis carry-on (example)", url: "https://beistravel.com/products/the-carry-on-roller-in-black" }],
    },
    {
      title: "Peacoat or nice winter jacket",
      details: "Size M. These are just random examples.",
      links: [
        { label: "Quince overcoat", url: "https://www.quince.com/men/italian-wool-belted-overcoat" },
        { label: "Jachs Mott coat", url: "https://www.jachsny.com/products/wool-blend-mott-coat" },
      ],
    },
    {
      title: "High quality duffel for travel",
      details: "Something like this (just a random example).",
      links: [{ label: "L.L.Bean duffel", url: "https://www.llbean.com/llb/shop/904?itemId=506531" }],
    },
    {
      title: "Patagonia Black Hole Micro MLC carry-on backpack (22L)",
      details: "Navy or red.",
      links: [
        {
          label: "Patagonia",
          url: "https://www.patagonia.com/product/black-hole-micro-mlc-carry-on-backpack-22-liters/199346160070.html",
        },
      ],
    },
  ],
  jade: [
    {
      title: "Cute small silver watch",
      details: "Rectangular over oval preferred. Look on Pinterest for old money / vintage watches. Doesn't need to be super expensive.",
    },
    {
      title: "Mountain / snowboarding design fleece",
      details: "Anything similar works. Blue and white preferred, high neck. Size L.",
      links: [
        { label: "Comfrt Rockies teddy", url: "https://comfrt.com/products/rockies-teddy-full-zip-jacket" },
        { label: "Beach Riot Bennie jacket", url: "https://beachriot.com/products/bennie-jacket-print-frosted-slopes" },
      ],
    },
    {
      title: "Beyond Medals plaid shell jacket",
      details: "Size L.",
      links: [{ label: "Beyond Medals", url: "https://www.beyondmedals.com/en-US/product/the-jacket-2l-plaid-7380292" }],
    },
    {
      title: "Beyond Medals black park pants",
      details: "Size L.",
      links: [{ label: "Beyond Medals", url: "https://www.beyondmedals.com/en-US/product/park-pants-black-7379991" }],
    },
    { title: "Small purse", details: "Anything nicer than my Amazon ones." },
    { title: "Cute glasses for the house at school", details: "For drinks/coffee, or a skinny wine glass." },
    { title: "Candles in cute jars", details: "Vanilla and warm scents. Nothing super flowery or cologne-y." },
    {
      title: "Lip products",
      details:
        "Summer Fridays, Rhode, e.l.f., Glossier, Laneige, Rare Beauty. Need new glosses/oils (pinks) and liners (darker pinks/browns). Nothing super red.",
    },
    {
      title: "Taupe Birkenstock Boston clogs",
      details: "Size 9.",
      links: [
        {
          label: "Birkenstock",
          url: "https://www.birkenstock.com/us/boston-soft-footbed-suede-leather/boston-suede-suedeleather-softfootbed-eva-u_46.html",
        },
      ],
    },
    {
      title: "Moonlight Ugg Tasman",
      details: "Size 9. Look at Nordstrom Rack!",
      links: [{ label: "Ugg", url: "https://www.ugg.com/women-slippers/tasman-ii/1174470.html?dwvar_1174470_color=MNL" }],
    },
    { title: "Phlur vanilla skin perfume" },
    { title: "Olaplex hair oil" },
    {
      title: "Birds Philly applique mockneck",
      details: "Size L/XL.",
      links: [
        { label: "Go Birds mockneck", url: "https://birdsphilly.com/products/philly-go-birds-applique-embroidered-oversized-mockneck" },
        {
          label: "Kelly green mockneck",
          url: "https://birdsphilly.com/products/philly-applique-embroidered-solid-kelly-green-mockneck-go-birds-oversized",
        },
      ],
    },
    { title: "Giant pack of eye patches" },
    { title: "Rhode pocket bronzer + pocket blush", details: "Bronzer in Sunbed. Blush in Sleepy Girl (Tan Line second choice)." },
  ],
};
