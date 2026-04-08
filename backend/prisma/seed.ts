import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const destinations = [
  { name: 'Dakar',        region: 'Dakar' },
  { name: 'Pikine',       region: 'Dakar' },
  { name: 'Guédiawaye',   region: 'Dakar' },
  { name: 'Rufisque',     region: 'Dakar' },
  { name: 'Thiès',        region: 'Thiès' },
  { name: 'Mbour',        region: 'Thiès' },
  { name: 'Tivaouane',    region: 'Thiès' },
  { name: 'Saint-Louis',  region: 'Saint-Louis' },
  { name: 'Louga',        region: 'Louga' },
  { name: 'Matam',        region: 'Matam' },
  { name: 'Kaolack',      region: 'Kaolack' },
  { name: 'Fatick',       region: 'Fatick' },
  { name: 'Kaffrine',     region: 'Kaffrine' },
  { name: 'Diourbel',     region: 'Diourbel' },
  { name: 'Touba',        region: 'Diourbel' },
  { name: 'Ziguinchor',   region: 'Ziguinchor' },
  { name: 'Kolda',        region: 'Kolda' },
  { name: 'Sédhiou',      region: 'Sédhiou' },
  { name: 'Tambacounda',  region: 'Tambacounda' },
  { name: 'Kédougou',     region: 'Kédougou' },
];

const transporters = [
  {
    name: 'DakarExpress', logo: '🚚', userEmail: 'dakarexpress@transportgp.sn',
    description: 'Transport rapide et fiable dans tout le Sénégal',
    rating: 4.8, reviewCount: 324, pricePerKg: 150, basePrice: 2000,
    deliveryTime: '24h', phone: '+221 77 123 45 67', email: 'contact@dakarexpress.sn',
    available: true, maxWeight: 5000, vehicleTypes: ['Camionnette', 'Camion'],
    destinations: ['Dakar', 'Thiès', 'Mbour', 'Rufisque', 'Pikine'],
  },
  {
    name: 'SenégalFret', logo: '🏭', userEmail: 'senegafret@transportgp.sn',
    description: 'Spécialiste du fret lourd et des marchandises en vrac',
    rating: 4.5, reviewCount: 210, pricePerKg: 120, basePrice: 3500,
    deliveryTime: '48h', phone: '+221 76 234 56 78', email: 'info@senegafret.sn',
    available: true, maxWeight: 20000, vehicleTypes: ['Camion', 'Semi-remorque'],
    destinations: ['Dakar', 'Saint-Louis', 'Louga', 'Kaolack', 'Touba'],
  },
  {
    name: 'ZiguTransport', logo: '🚐', userEmail: 'zigutransport@transportgp.sn',
    description: 'Connexion Casamance – Dakar avec soin et ponctualité',
    rating: 4.6, reviewCount: 156, pricePerKg: 200, basePrice: 5000,
    deliveryTime: '72h', phone: '+221 78 345 67 89', email: 'contact@zigutransport.sn',
    available: true, maxWeight: 8000, vehicleTypes: ['Camionnette', 'Camion'],
    destinations: ['Ziguinchor', 'Kolda', 'Sédhiou', 'Dakar', 'Kaolack'],
  },
  {
    name: 'NordLogistique', logo: '📦', userEmail: 'nordlogistique@transportgp.sn',
    description: 'Transport professionnel dans le nord du Sénégal',
    rating: 4.3, reviewCount: 98, pricePerKg: 130, basePrice: 2800,
    deliveryTime: '36h', phone: '+221 70 456 78 90', email: 'nord@nlogistique.sn',
    available: true, maxWeight: 3000, vehicleTypes: ['Fourgon', 'Camionnette'],
    destinations: ['Saint-Louis', 'Louga', 'Matam', 'Thiès', 'Dakar'],
  },
  {
    name: 'TambaFret', logo: '🛻', userEmail: 'tambafret@transportgp.sn',
    description: 'Votre partenaire fiable pour la région Est',
    rating: 4.4, reviewCount: 134, pricePerKg: 175, basePrice: 4000,
    deliveryTime: '48h', phone: '+221 77 567 89 01', email: 'info@tambafret.sn',
    available: false, maxWeight: 10000, vehicleTypes: ['Camion', 'Pick-up'],
    destinations: ['Tambacounda', 'Kédougou', 'Kaffrine', 'Dakar', 'Kaolack'],
  },
  {
    name: 'RapidoColis', logo: '⚡', userEmail: 'rapidocolis@transportgp.sn',
    description: 'Livraison express de colis et documents',
    rating: 4.9, reviewCount: 512, pricePerKg: 300, basePrice: 1500,
    deliveryTime: '6h', phone: '+221 76 678 90 12', email: 'express@rapidocolis.sn',
    available: true, maxWeight: 50, vehicleTypes: ['Moto', 'Voiture'],
    destinations: ['Dakar', 'Thiès', 'Mbour', 'Rufisque', 'Pikine', 'Guédiawaye'],
  },
];

async function main(): Promise<void> {
  console.log('🌱  Seeding database…');

  // Destinations (upsert – safe to re-run)
  for (const d of destinations) {
    await prisma.destination.upsert({
      where:  { name: d.name },
      update: { region: d.region, active: true },
      create: d,
    });
  }
  console.log(`  ✓ ${destinations.length} destinations`);

  // Transporters — créer un compte user pour chaque transporteur
  const transporterPassword = await bcrypt.hash('Transport2024!', 10);
  await prisma.transporterDestination.deleteMany();
  await prisma.transporter.deleteMany();

  for (const { destinations: dests, userEmail, ...data } of transporters) {
    // Créer ou récupérer le compte utilisateur du transporteur
    const user = await prisma.user.upsert({
      where:  { email: userEmail },
      update: {},
      create: { name: data.name, email: userEmail, password: transporterPassword, role: 'transporter' },
    });
    await prisma.transporter.create({
      data: {
        ...data,
        user: { connect: { id: user.id } },
        destinations: { create: dests.map(destination => ({ destination })) },
      },
    });
  }
  console.log(`  ✓ ${transporters.length} transporteurs (avec comptes utilisateurs)`);
  console.log('  → Mot de passe commun : Transport2024!');

  // Admin user (upsert — safe to re-run)
  const adminHash = await bcrypt.hash('Admin2024!', 10);
  await prisma.user.upsert({
    where:  { email: 'admin@transportgp.sn' },
    update: {},
    create: { name: 'Administrateur', email: 'admin@transportgp.sn', password: adminHash, role: 'admin' },
  });
  console.log('  ✓ Utilisateur admin (admin@transportgp.sn / Admin2024!)');
  console.log('✅  Seeding terminé !');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
