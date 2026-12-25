// The coffees Brewlio can recommend. This is the only file to edit when a bag changes.
// Facts come from each roaster's own page. We aren't affiliated with any of them.
//
// Copied from the roaster: name, url, price, size, from, process, notes, roast.
// Our judgement, used for matching:
//   level  0 light, 1 medium-light, 2 medium, 3 medium-dark, 4 dark
//   taste  0 to 3 for each answer to "What do you want to taste?"
//   tang   0 mellow to 3 bright
//   milk   0 to 3, how well it holds up in milk

const COFFEES = [
  /* ---------- Espresso ---------- */
  { id: 'code-black-ex-wife', name: 'Ex-Wife', roaster: 'Code Black', url: 'https://codeblackcoffee.com.au/collections/blends/products/ex-wife-espresso-blend-coffee',
    price: 22, size: '250 g', from: 'Ethiopia, Brazil and Guatemala', process: 'mixed', notes: 'Macadamia, dark chocolate, caramel', roast: 'Espresso',
    brews: ['espresso', 'body'], level: 3, taste: { fruity: 0, clean: 0, balanced: 1, chocolate: 3, bold: 2 }, tang: 0, milk: 3 },
  { id: 'code-black-3056', name: '3056', roaster: 'Code Black', url: 'https://codeblackcoffee.com.au/collections/blends/products/3056-espresso-blend-coffee',
    price: 22, size: '250 g', from: 'Ethiopia, Guatemala and Brazil', process: 'mixed', notes: 'Stewed plum, peanut butter, milk chocolate', roast: 'Espresso, medium',
    brews: ['espresso', 'body'], level: 2, taste: { fruity: 1, clean: 0, balanced: 3, chocolate: 2, bold: 1 }, tang: 1, milk: 3 },
  { id: 'industry-rose-street', name: 'Rose Street', roaster: 'Industry Beans', url: 'https://industrybeans.com/products/espresso-roast-rose-street-blend',
    price: 19, size: '250 g', from: 'Brazil, Papua New Guinea and Uganda', process: 'unknown', notes: 'Toffee, red cherry, cocoa butter', roast: 'Espresso, medium',
    brews: ['espresso', 'body'], level: 2, taste: { fruity: 1, clean: 0, balanced: 2, chocolate: 3, bold: 1 }, tang: 1, milk: 3 },
  { id: 'industry-fitzroy-street', name: 'Fitzroy Street', roaster: 'Industry Beans', url: 'https://industrybeans.com/products/espresso-roast-fitzroy-street-blend',
    price: 20, size: '250 g', from: 'A three-origin blend that changes', process: 'unknown', notes: 'Blackcurrant, blood orange, chocolate', roast: 'Espresso, light-medium',
    brews: ['espresso', 'body'], level: 2, taste: { fruity: 2, clean: 1, balanced: 2, chocolate: 1, bold: 0 }, tang: 2, milk: 3 },
  { id: 'seven-seeds-house', name: 'Seven Seeds House', roaster: 'Seven Seeds', url: 'https://sevenseeds.com.au/products/seven-seeds-espresso-blend',
    price: 23, size: '250 g', from: 'Ethiopia and Nicaragua', process: 'mixed', notes: 'Smooth and balanced', roast: 'Espresso, medium',
    brews: ['espresso'], level: 2, taste: { fruity: 1, clean: 1, balanced: 3, chocolate: 1, bold: 0 }, tang: 1.5, milk: 2 },
  { id: 'seven-seeds-golden-gate', name: 'Golden Gate', roaster: 'Seven Seeds', url: 'https://sevenseeds.com.au/products/golden-gate-blend',
    price: 21, size: '250 g', from: 'Brazil and Nicaragua', process: 'mixed', notes: 'Big, bold, chocolate', roast: 'Espresso, dark',
    brews: ['espresso', 'body'], level: 3, taste: { fruity: 0, clean: 0, balanced: 1, chocolate: 2, bold: 3 }, tang: 0, milk: 3 },
  { id: 'st-ali-italo-disco', name: 'Italo Disco', roaster: 'ST. ALi', url: 'https://stali.com.au/products/italo-disco',
    price: 25, size: '225 g', from: 'Brazil and India', process: 'mixed', notes: 'Dark chocolate, spice, toasted almond', roast: 'Espresso, dark',
    brews: ['espresso', 'body'], level: 4, taste: { fruity: 0, clean: 0, balanced: 0, chocolate: 2, bold: 3 }, tang: 0, milk: 3 },
  { id: 'vertue-dark-side', name: 'Dark Side', roaster: 'Vertue', url: 'https://vertuecoffee.com.au/products/dark-side-blend',
    price: 22, size: 'the smallest bag', from: 'Guatemala, Colombia, Brazil and Ethiopia', process: 'mixed', notes: 'Dark chocolate, cherry, raisin, salted caramel', roast: 'Espresso, dark',
    brews: ['espresso', 'filter', 'body'], level: 4, taste: { fruity: 1, clean: 0, balanced: 0, chocolate: 2, bold: 3 }, tang: 0.5, milk: 3 },
  { id: 'industry-la-montana', name: 'La Montaña', roaster: 'Industry Beans', url: 'https://industrybeans.com/products/espresso-single-origin-roast',
    price: 24, size: '250 g', from: 'Ahuachapán, El Salvador', process: 'natural', notes: 'Red cherry, milk chocolate, honey', roast: 'Espresso',
    brews: ['espresso'], level: 2, taste: { fruity: 2, clean: 0, balanced: 2, chocolate: 2, bold: 0 }, tang: 0.5, milk: 2 },
  { id: 'industry-adorsi', name: 'Adorsi', roaster: 'Industry Beans', url: 'https://industrybeans.com/products/espresso-single-origin',
    price: 27, size: '250 g', from: 'Yirgacheffe, Ethiopia', process: 'washed', notes: 'Honeysuckle, ripe plum, passionfruit', roast: 'Espresso',
    brews: ['espresso'], level: 1, taste: { fruity: 2, clean: 3, balanced: 0, chocolate: 0, bold: 0 }, tang: 2.5, milk: 1 },
  { id: 'code-black-adanech-espresso', name: 'Adanech Gemede', roaster: 'Code Black', url: 'https://codeblackcoffee.com.au/collections/coffee-single-origins/products/ethiopia-adanech-gemede-natural-espresso-single-origin',
    price: 27.5, size: 'the smallest bag', from: 'Yirgacheffe, Ethiopia', process: 'natural', notes: 'Cooked berries, toffee, black tea', roast: 'Espresso',
    brews: ['espresso'], level: 1, taste: { fruity: 3, clean: 1, balanced: 1, chocolate: 0, bold: 0 }, tang: 1, milk: 1 },
  { id: 'code-black-las-mercedes-espresso', name: 'Las Mercedes', roaster: 'Code Black', url: 'https://codeblackcoffee.com.au/collections/coffee-single-origins/products/colombia-las-mercedes-chiroso-washed-espresso-single-origin',
    price: 30, size: 'the smallest bag', from: 'Huila, Colombia', process: 'washed', notes: 'Apple, citrus, vanilla, sweet spices', roast: 'Espresso',
    brews: ['espresso'], level: 1, taste: { fruity: 1, clean: 3, balanced: 1, chocolate: 0, bold: 0 }, tang: 2, milk: 1 },
  { id: 'inglewood-yara-espresso', name: 'Yara Estate', roaster: 'Inglewood', url: 'https://inglewoodcoffeeroasters.com.au/collections/coffee/products/reserve-list-kenya-yara-estate-aa-espresso-roast',
    price: 24.5, size: '250 g', from: 'Kiambu, Kenya', process: 'washed', notes: 'Blackberry, blackcurrant, sparkling acidity', roast: 'Espresso',
    brews: ['espresso'], level: 1, taste: { fruity: 3, clean: 2, balanced: 0, chocolate: 0, bold: 0 }, tang: 3, milk: 1 },

  /* ---------- Filter ---------- */
  { id: 'inglewood-chelchele', name: 'Chelchele', roaster: 'Inglewood', url: 'https://inglewoodcoffeeroasters.com.au/collections/single-origin-filter/products/ethiopia-chelchele-filter-roast',
    price: 22.5, size: '250 g', from: 'Yirgacheffe, Ethiopia', process: 'natural', notes: 'Jasmine, blackberry, bergamot, green tea', roast: 'Filter',
    brews: ['filter', 'body'], level: 0, taste: { fruity: 3, clean: 2, balanced: 0, chocolate: 0, bold: 0 }, tang: 2, milk: 0 },
  { id: 'inglewood-peru-lima', name: 'Peru Lima', roaster: 'Inglewood', url: 'https://inglewoodcoffeeroasters.com.au/collections/single-origin-filter/products/peru-lima-filter-roast',
    price: 22.5, size: '250 g', from: 'Cajamarca, Peru', process: 'washed', notes: 'Cooked nectarine, orange, caramel', roast: 'Filter',
    brews: ['filter', 'body'], level: 1, taste: { fruity: 1, clean: 1, balanced: 3, chocolate: 1, bold: 0 }, tang: 1.5, milk: 1 },
  { id: 'industry-hadeso', name: 'Hadeso', roaster: 'Industry Beans', url: 'https://industrybeans.com/products/filter-single-origin-hadeso',
    price: 27, size: '250 g', from: 'Guji, Ethiopia', process: 'natural', notes: 'Honeydew, mango, blueberry', roast: 'Filter',
    brews: ['filter', 'body'], level: 0, taste: { fruity: 3, clean: 0, balanced: 0, chocolate: 0, bold: 0 }, tang: 1, milk: 0 },
  { id: 'industry-kagumoini', name: 'Kagumoini', roaster: 'Industry Beans', url: 'https://industrybeans.com/products/single-origin-filter',
    price: 27, size: '250 g', from: 'Nyeri, Kenya', process: 'washed', processNote: 'Fermented twice, then rinsed. Clean and bright.', notes: 'Blackberry, blackcurrant, lime', roast: 'Filter',
    brews: ['filter'], level: 0, taste: { fruity: 3, clean: 2, balanced: 0, chocolate: 0, bold: 0 }, tang: 3, milk: 0 },
  { id: 'industry-el-morito', name: 'El Morito', roaster: 'Industry Beans', url: 'https://industrybeans.com/products/filter-single-origin-roast',
    price: 32, size: '250 g', from: 'Cajamarca, Peru', process: 'washed', notes: 'Ripe melon, lime zest, cane sugar', roast: 'Filter',
    brews: ['filter'], level: 0, taste: { fruity: 2, clean: 3, balanced: 0, chocolate: 0, bold: 0 }, tang: 2.5, milk: 0 },
  { id: 'code-black-las-mercedes-filter', name: 'Las Mercedes', roaster: 'Code Black', url: 'https://codeblackcoffee.com.au/collections/coffee-single-origins/products/colombia-las-mercedes-chiroso-filter-single-origin',
    price: 30, size: 'the smallest bag', from: 'Huila, Colombia', process: 'washed', notes: 'Apple, citrus, vanilla, sweet spices', roast: 'Filter',
    brews: ['filter', 'body'], level: 0, taste: { fruity: 1, clean: 3, balanced: 1, chocolate: 0, bold: 0 }, tang: 1.5, milk: 0 },
  { id: 'code-black-adanech-filter', name: 'Adanech Gemede', roaster: 'Code Black', url: 'https://codeblackcoffee.com.au/collections/coffee-single-origins/products/ethiopia-adanech-gemede-natural-filter-single-origin',
    price: 27.5, size: 'the smallest bag', from: 'Yirgacheffe, Ethiopia', process: 'natural', notes: 'Cooked berries, toffee, black tea', roast: 'Filter',
    brews: ['filter', 'body'], level: 1, taste: { fruity: 2, clean: 1, balanced: 2, chocolate: 0, bold: 0 }, tang: 0.5, milk: 1 },
  { id: 'seven-seeds-f-bomb', name: 'F. Bomb', roaster: 'Seven Seeds', url: 'https://sevenseeds.com.au/products/f-bomb-filter-blend',
    price: 25, size: '250 g', from: 'Nicaragua and Ethiopia', process: 'mixed', notes: 'Juicy, sweet, easy drinking', roast: 'Filter, light',
    brews: ['filter', 'body'], level: 1, taste: { fruity: 2, clean: 1, balanced: 2, chocolate: 0, bold: 0 }, tang: 1.5, milk: 1 },

  /* ---------- Either ---------- */
  { id: 'code-black-home', name: 'Home Blend', roaster: 'Code Black', url: 'https://codeblackcoffee.com.au/collections/blends/products/home-blend-espresso-and-filter-coffee-500g',
    price: 29, size: '500 g', from: 'Brazil and Guatemala', process: 'mixed', notes: 'Toffee, chocolate, nuts, a hint of citrus', roast: 'Espresso or filter, medium',
    brews: ['espresso', 'filter', 'body'], level: 2, taste: { fruity: 0, clean: 0, balanced: 2, chocolate: 3, bold: 1 }, tang: 0.5, milk: 2 }
];

if (typeof module !== 'undefined') module.exports = { COFFEES };
