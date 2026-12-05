// Category helpers for New Designs.
// Owner 20/11 16:45: one PAGE per category. Owner 05/12 12:44: categories + sub-types follow the master
// design list (Brain R-20261205-DESIGNCATS); every design is tagged Diamond/Polki and Light/Medium/Heavy.
import designs from './new-designs.json';

// Main categories and their sub-types, in the order the owner gave them.
export const SUBS = {
  'Necklace Sets': ['Chokers', 'Solitaire Necklaces', 'Normal Sets', 'Rani Haar', 'Layered', 'Diamond Chains'],
  'Pendants': ['Figures (Gods, Animals)', 'Normal', 'Meena', 'Hasli', 'Initial / Name', 'Symbols'],
  'Bangles': ['Daily Wear', 'Solitaire', 'Heavy', 'Pacheli'],
  'Bracelets': ['Kada', 'Tennis'],
  'Rings': ['Solitaire', 'Engagement', 'Cocktail', 'Daily Wear', 'Eternity Bands', 'Couple Bands', "Men's Rings"],
  'Earrings': ['Studs', 'Medium', 'Hangings', 'Jhumkas', 'Chandbali', 'Bali / Hoops', 'Ear Cuffs'],
  'Bridal & Head': ['Maang Tikka', 'Passa', 'Nath / Nose Pin', 'Hathphool', 'Kamarbandh'],
  'Mangalsutra': ['Daily / Short', 'Long / Traditional', 'Mangalsutra Bracelet'],
  "Men's": ['Bracelet / Kada', 'Chain', 'Studs', 'Cufflinks'],
  'Brooches': ['Brooches'],
  'Others': ['Others'],
};
export const CATS = Object.keys(SUBS);
export const METALS = ['Diamond', 'Polki'];
export const WEIGHTS = ['Light', 'Medium', 'Heavy'];

export const slug = (c) => c.toLowerCase().replace(/&/g, 'and').replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const catOf = (d) => (CATS.includes(d.cat) ? d.cat : 'Others');
export const subOf = (d) => (SUBS[catOf(d)].includes(d.sub) ? d.sub : '');
export const metalOf = (d) => (METALS.includes(d.metal) ? d.metal : 'Diamond');
export const weightOf = (d) => (WEIGHTS.includes(d.weight) ? d.weight : '');
// Newest first inside every list.
const byNew = (a, b) => String(b.added || '').localeCompare(String(a.added || ''));
export const itemsOf = (c) => designs.filter((d) => catOf(d) === c).sort(byNew);
export const groups = () => CATS.map((c) => ({ cat: c, slug: slug(c), items: itemsOf(c) })).filter((g) => g.items.length);
export { designs };

// Collection pages that also show a "Fresh Designs" tab (owner 20/11 17:30).
export const HOME = { 'Earrings': '/diamond-earrings', 'Mangalsutra': '/diamond-mangalsutra', 'Bridal & Head': '/bridal-jewellery' };
// Every category now has its own page with sub-type filters (owner 05/12).
export const catLink = (c) => '/new-designs/' + slug(c);
