import type { FlashDeal, Product } from './types';

// Placeholder catalogue for the UI shell; replaced by database queries in Step 3.
export const products: Product[] = [
  { id: 'p1', template: 'origin', title: 'Kanyam First Flush Green Tea', categorySlug: 'ilam-tea', price: 850, originalPrice: 1100, image: '/p-tea.webp', seller: 'Kanyam Tea Estate', verified: true, rating: 4.9, reviews: 412, location: 'Ilam', origin: 'Kanyam, 1,800 m', grade: 'FTGFOP1', harvest: 'Spring 2026', unit: '100 g', notes: ['Floral', 'Muscatel', 'Honeyed'] },
  { id: 'p2', template: 'origin', title: 'Wild Himalayan Cliff Honey', categorySlug: 'ilam-tea', price: 2400, image: '/p-honey.webp', seller: 'Gurung Hive Co.', verified: true, rating: 4.8, reviews: 198, location: 'Lamjung', origin: 'Lamjung cliffs', grade: 'Raw, unfiltered', harvest: 'Autumn 2026', unit: '500 g', notes: ['Earthy', 'Smoky', 'Bold'] },
  { id: 'p3', template: 'origin', title: 'Handwoven Pure Pashmina Shawl', categorySlug: 'ilam-tea', price: 8900, originalPrice: 11500, image: '/p-pashmina.webp', seller: 'Bouddha Loom House', verified: true, rating: 4.9, reviews: 87, location: 'Kathmandu', origin: 'Chyangra wool', grade: '100% cashmere', harvest: 'Hand loomed', unit: 'piece', notes: ['Featherlight', 'Warm', 'Heirloom'] },
  { id: 'p4', template: 'origin', title: 'Gulmi Organic Arabica Beans', categorySlug: 'ilam-tea', price: 1350, image: '/p-coffee.webp', seller: 'Gulmi Coffee Collective', verified: true, rating: 4.7, reviews: 156, location: 'Gulmi', origin: 'Gulmi, 1,400 m', grade: 'Specialty AA', harvest: 'Winter 2026', unit: '250 g', notes: ['Cocoa', 'Citrus', 'Caramel'] },
  { id: 'p5', template: 'origin', title: 'Palpali Dhaka Topi', categorySlug: 'ilam-tea', price: 950, image: '/p-dhaka.webp', seller: 'Palpa Dhaka Ghar', verified: false, rating: 4.6, reviews: 64, location: 'Palpa', origin: 'Tansen weavers', grade: 'Hand-loomed', harvest: 'Made to order', unit: 'piece', notes: ['Traditional', 'Geometric', 'Festive'] },
  { id: 'p6', template: 'origin', title: 'Patan Hand-Hammered Singing Bowl', categorySlug: 'ilam-tea', price: 6200, originalPrice: 7000, image: '/p-singingbowl.webp', seller: 'Lalitpur Metalcraft', verified: true, rating: 4.8, reviews: 121, location: 'Lalitpur', origin: 'Patan artisans', grade: '7-metal alloy', harvest: 'Hand forged', unit: 'piece', notes: ['Deep tone', 'Long sustain'] },
  { id: 'p7', template: 'physical', title: 'Nova X5 5G Smartphone', categorySlug: 'electronics', price: 42999, originalPrice: 49999, image: '/p-phone.webp', seller: 'DigiHub Nepal', verified: true, rating: 4.6, reviews: 932, location: 'Kathmandu', stock: 14, warranty: '1 yr official', variants: ['8/128 GB', '8/256 GB'] },
  { id: 'p8', template: 'physical', title: 'AirBook 14 Laptop, Ryzen 7', categorySlug: 'computers', price: 98500, originalPrice: 112000, image: '/p-laptop.webp', seller: 'New Road Computers', verified: true, rating: 4.7, reviews: 301, location: 'Kathmandu', stock: 6, warranty: '2 yr official', variants: ['16/512 GB', '16/1 TB'] },
  { id: 'p9', template: 'physical', title: 'Studio ANC Wireless Headphones', categorySlug: 'electronics', price: 11499, originalPrice: 15999, image: '/p-headphones.webp', seller: 'SoundStation', verified: true, rating: 4.5, reviews: 548, location: 'Pokhara', stock: 32, warranty: '1 yr', variants: ['Black', 'Sand'] },
  { id: 'p10', template: 'physical', title: 'Volt Runner Trail Sneakers', categorySlug: 'fashion', price: 5499, originalPrice: 7200, image: '/p-sneakers.webp', seller: 'Thamel Kicks', verified: false, rating: 4.4, reviews: 220, location: 'Kathmandu', stock: 3, warranty: '30-day return', variants: ['UK 7', 'UK 8', 'UK 9'] },
  { id: 'p11', template: 'physical', title: 'Himalayan Rhododendron Glow Serum', categorySlug: 'beauty', price: 1890, originalPrice: 2400, image: '/p-skincare.webp', seller: 'Lali Botanicals', verified: true, rating: 4.7, reviews: 376, location: 'Lalitpur', stock: 58, warranty: 'Sealed', variants: ['30 ml', '50 ml'] },
  { id: 'p12', template: 'perishable', title: 'Bhaktapur Juju Dhau & Fresh Milk Pack', categorySlug: 'dairy-fresh', price: 420, image: '/p-milk.webp', seller: 'Bhaktapur Dairy Co-op', verified: true, rating: 4.9, reviews: 1204, location: 'Bhaktapur', weight: '1 kg + 1 L', bestBeforeDays: 3, sameDay: true },
  { id: 'p13', template: 'digital', title: 'Office Pro Suite, 1-Year Licence', categorySlug: 'software', price: 3499, originalPrice: 6999, image: '/p-software.webp', seller: 'KeyVault Nepal', verified: true, rating: 4.8, reviews: 689, location: 'Online', delivery: 'Key by email in 2 min', validity: '12 months' },
  { id: 'p14', template: 'classified', title: 'Vintage 35mm Film Camera', categorySlug: 'second-hand', price: 18500, image: '/p-camera.webp', seller: 'Aashish S.', verified: false, rating: 4.5, reviews: 12, location: 'Pokhara, Lakeside', condition: 8, negotiable: true, postedAgo: '2 hours ago' },
  { id: 'p15', template: 'vehicle', title: '150cc Commuter Bike, Single Owner', categorySlug: 'vehicles', price: 265000, image: '/p-bike.webp', seller: 'Ride Nepal Motors', verified: true, rating: 4.6, reviews: 41, location: 'Lalitpur, Jawalakhel', year: 2021, km: 18400, fuel: 'Petrol' },
  { id: 'p16', template: 'service', title: 'Home Plumbing & Leak Repair', categorySlug: 'services', price: 800, image: '/p-service.webp', seller: 'FixIt Kathmandu', verified: true, rating: 4.8, reviews: 512, location: 'Kathmandu Valley', rateUnit: 'visit', nextSlot: 'Today, 3:00 PM', area: 'Valley-wide' },
  { id: 'p17', template: 'property', title: '2BHK Apartment with Mountain View', categorySlug: 'real-estate', price: 45000, image: '/p-apartment.webp', seller: 'Basera Realty', verified: true, rating: 4.7, reviews: 23, location: 'Lalitpur, Sanepa', area: '1,150 sq ft', beds: 2, listing: 'Rent' },
];

function byId(id: string) {
  const product = products.find((p) => p.id === id);
  if (!product) throw new Error(`Unknown placeholder product ${id}`);
  return product;
}

export const trending = ['p7', 'p12', 'p13', 'p9', 'p11', 'p8', 'p10', 'p1'].map(byId);
export const ilamPicks = products.filter((p) => p.template === 'origin');
export const classifiedsAndServices = ['p14', 'p15', 'p16', 'p17'].map(byId);

export const flashDeals: FlashDeal[] = [
  { product: byId('p7'), soldPercent: 72 },
  { product: byId('p9'), soldPercent: 48 },
  { product: byId('p13'), soldPercent: 86 },
  { product: byId('p3'), soldPercent: 34 },
  { product: byId('p10'), soldPercent: 91 },
  { product: byId('p11'), soldPercent: 57 },
];
