/**
 * Loads starter content for local development and the client's first review.
 * Items not yet confirmed by the client are flagged isDemo=true and labelled on the site.
 * No prices are seeded: the client charges by taximeter (PricingConfig.fareMode = 'meter').
 *
 *   npm run seed:demo            → inserts content if the collections are empty
 *   npm run seed:demo -- --reset → replaces existing demo documents (keeps anything edited in the admin)
 *
 * Refuses to run when NODE_ENV=production unless --allow-production is passed.
 */
import { env } from '../config/env.js';
import { ZH } from './zhTexts.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { PricingConfig } from '../models/PricingConfig.js';
import { Route } from '../models/Route.js';
import { Service } from '../models/Service.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { Testimonial } from '../models/Testimonial.js';
import { Vehicle } from '../models/Vehicle.js';

const args = new Set(process.argv.slice(2));
// Localised text: es, ca, en, fr, de, ru, nl (translations to be reviewed by native speakers).
// zh (Chinese) comes from zhTexts.js, looked up by the Spanish text.
const L = (es, ca = '', en = '', fr = '', de = '', ru = '', nl = '', zh = ZH[es] || '') => ({ es, ca, en, fr, de, ru, nl, zh });

// Pickup points confirmed by the client.
const PICKUPS = ['Empuriabrava', 'Castelló d’Empúries', 'Aeropuerto de Barcelona-El Prat', 'Aeropuerto de Girona-Costa Brava', 'Aeropuerto de Perpiñán-Rivesaltes'];

export const demoSettings = {
  isDemo: true,
  // Client's business details (given 23 Dec 2026).
  company: {
    brandName: 'Taxi Selva',
    tagline: 'Empuriabrava',
    yearsExperience: 15, // client: "we have 15 years of experience"
    legalName: '',
    taxId: '',
    registryInfo: '',
    licenseInfo: '',
    address: 'Carrer Sector Port Empordà, 3, P02 52 · 17487 Empuriabrava (Girona)',
  },
  contact: {
    // Client's number (given 21 Dec 2026). Used for calls and for WhatsApp bookings.
    phone: '+34609230634',
    phoneDisplay: '+34 609 230 634',
    whatsapp: '34609230634',
    email: '',
    showEmail: false,
    openingHours: L('24 horas, todos los días', '24 hores, cada dia', '24 hours, every day', '24 h/24, tous les jours', '24 Stunden, jeden Tag', 'Круглосуточно, без выходных', '24 uur per dag, elke dag'),
    available24h: true, // "Servicio 24H" (client's sign)
  },
  hero: {
    eyebrow: L('Servicio de taxi · Empuriabrava', 'Servei de taxi · Empuriabrava', 'Taxi service · Empuriabrava', 'Service de taxi · Empuriabrava', 'Taxiservice · Empuriabrava', 'Такси · Эмпуриабрава', 'Taxiservice · Empuriabrava'),
    titleStart: L('Servicio de taxi en', 'Servei de taxi a', 'Taxi service in', 'Service de taxi à', 'Taxiservice in', 'Такси в', 'Taxiservice in'),
    titleHighlight: L('Empuriabrava o Castelló d’Empúries', 'Empuriabrava o Castelló d’Empúries', 'Empuriabrava or Castelló d’Empúries', 'Empuriabrava ou Castelló d’Empúries', 'Empuriabrava oder Castelló d’Empúries', 'Эмпуриабраве и Кастельо-д’Эмпуриес', 'Empuriabrava of Castelló d’Empúries'),
    titleEnd: L('las 24 horas', 'les 24 hores', '24 hours a day', '24 heures sur 24', '24 Stunden am Tag', '24 часа в сутки', '24 uur per dag'),
    subtitle: L(
      'Descubre una nueva forma de viajar. Transporte cómodo, seguro y puntual en Empuriabrava, Roses y alrededores.',
      'Descobreix una nova manera de viatjar. Transport còmode, segur i puntual a Empuriabrava, Roses i rodalies.',
      'Discover a new way to travel. Comfortable, safe and punctual transport in Empuriabrava, Roses and the surrounding area.',
      'Découvrez une nouvelle façon de voyager. Un transport confortable, sûr et ponctuel à Empuriabrava, Roses et alentours.',
      'Entdecken Sie eine neue Art zu reisen. Bequemer, sicherer und pünktlicher Transport in Empuriabrava, Roses und Umgebung.',
      'Откройте новый способ путешествовать. Комфортные, безопасные и пунктуальные поездки в Эмпуриабраве, Росесе и окрестностях.',
      'Ontdek een nieuwe manier van reizen. Comfortabel, veilig en punctueel vervoer in Empuriabrava, Roses en omgeving.',
    ),
    image: '/images/hero.jpg',
  },
  about: {
    text: L(
      'Llevamos 15 años trabajando como taxi en Empuriabrava y la Costa Brava. Conocemos sus carreteras, sus pueblos y sus horarios, y sabemos que detrás de cada viaje hay un vuelo que no se puede perder o una familia que quiere llegar descansada.',
      'Fa 15 anys que treballem com a taxi a Empuriabrava i la Costa Brava. Coneixem les seves carreteres, els seus pobles i els seus horaris.',
      'We have been driving taxis in Empuriabrava and on the Costa Brava for 15 years. We know its roads, its towns and its timetables, and we know that behind every journey there is a flight you cannot miss or a family that wants to arrive rested.',
      'Depuis 15 ans, nous sommes taxi à Empuriabrava et sur la Costa Brava. Nous connaissons ses routes, ses villages et ses horaires.',
      'Seit 15 Jahren fahren wir Taxi in Empuriabrava und an der Costa Brava. Wir kennen ihre Straßen, ihre Orte und ihre Fahrpläne – und wissen, dass hinter jeder Fahrt ein Flug steht, der nicht verpasst werden darf.',
      'Уже 15 лет мы работаем в такси в Эмпуриабраве и на Коста-Браве. Мы знаем здешние дороги, городки и расписания и понимаем, что за каждой поездкой стоит рейс, на который нельзя опоздать.',
      'Al 15 jaar rijden wij taxi in Empuriabrava en aan de Costa Brava. We kennen de wegen, de dorpen en de dienstregelingen.',
    ),
    image: '/images/taxi-insignia-front.jpg',
  },
  heroHighlights: [
    { icon: 'clock', title: L('Servicio 24 horas', 'Servei 24 hores', '24-hour service', 'Service 24 h/24', '24-Stunden-Service', 'Круглосуточно', '24-uursservice'), text: L('') },
    { icon: 'badge-check', title: L('15 años de experiencia', '15 anys d’experiència', '15 years of experience', '15 ans d’expérience', '15 Jahre Erfahrung', '15 лет опыта', '15 jaar ervaring'), text: L('') },
    { icon: 'plane', title: L('Aeropuertos y AVE', 'Aeroports i AVE', 'Airports & high-speed rail', 'Aéroports et TGV', 'Flughäfen & Schnellzug', 'Аэропорты и скоростные поезда', 'Luchthavens & hogesnelheidstrein'), text: L('') },
    { icon: 'timer', title: L('Tarifa oficial con taxímetro', 'Tarifa oficial amb taxímetre', 'Official taximeter fare', 'Tarif officiel au taximètre', 'Offizieller Taxametertarif', 'Официальный тариф по таксометру', 'Officieel tarief met taximeter'), text: L('') },
  ],
  benefits: [
    { icon: 'heart-handshake', title: L('Atención personalizada', 'Atenció personalitzada', 'Personal attention', 'Service personnalisé', 'Persönlicher Service', 'Индивидуальный подход', 'Persoonlijke aandacht'), text: L('Te atiende una persona, no un sistema. Escuchamos cada petición.', 'T’atén una persona, no un sistema.', 'You speak to a person, not a system. We listen to every request.', 'Une personne vous répond, pas un système.', 'Sie sprechen mit einem Menschen, nicht mit einem System.', 'С вами общается человек, а не система.', 'Je spreekt met een mens, niet met een systeem.') },
    { icon: 'badge-check', title: L('15 años de experiencia', '15 anys d’experiència', '15 years of experience', '15 ans d’expérience', '15 Jahre Erfahrung', '15 лет опыта', '15 jaar ervaring'), text: L('Conductores profesionales que conocen cada carretera de la Costa Brava y cuidan cada detalle.', 'Conductors professionals que coneixen cada carretera de la Costa Brava.', 'Professional drivers who know every road on the Costa Brava and take care of every detail.', 'Des chauffeurs professionnels qui connaissent chaque route de la Costa Brava.', 'Professionelle Fahrer, die jede Straße an der Costa Brava kennen.', 'Профессиональные водители, которые знают каждую дорогу Коста-Бравы.', 'Professionele chauffeurs die elke weg aan de Costa Brava kennen.') },
    { icon: 'clock', title: L('Disponibilidad 24/7', 'Disponibilitat 24/7', 'Available 24/7', 'Disponible 24 h/24, 7 j/7', 'Rund um die Uhr erreichbar', 'Доступны 24/7', '24/7 beschikbaar'), text: L('Madrugadas, festivos y temporada alta incluidos.', 'Matinades, festius i temporada alta inclosos.', 'Early mornings, holidays and high season included.', 'Petits matins, jours fériés et haute saison compris.', 'Auch frühmorgens, an Feiertagen und in der Hochsaison.', 'Ранним утром, в праздники и в высокий сезон.', 'Vroege ochtenden, feestdagen en hoogseizoen inbegrepen.') },
    { icon: 'armchair', title: L('Vehículos cómodos', 'Vehicles còmodes', 'Comfortable vehicles', 'Véhicules confortables', 'Komfortable Fahrzeuge', 'Комфортные автомобили', 'Comfortabele voertuigen'), text: L('Flota limpia, climatizada y revisada con regularidad.', 'Flota neta, climatitzada i revisada regularment.', 'A clean, air-conditioned and regularly serviced fleet.', 'Flotte propre, climatisée et révisée régulièrement.', 'Saubere, klimatisierte und regelmäßig gewartete Fahrzeuge.', 'Чистые автомобили с кондиционером и регулярным обслуживанием.', 'Schone, gekoelde en regelmatig onderhouden vloot.') },
    { icon: 'shield-check', title: L('Servicio fiable', 'Servei fiable', 'Reliable service', 'Service fiable', 'Zuverlässiger Service', 'Надёжный сервис', 'Betrouwbare service'), text: L('Confirmamos cada reserva y llegamos a la hora acordada.', 'Confirmem cada reserva i arribem a l’hora acordada.', 'We confirm every booking and arrive at the agreed time.', 'Nous confirmons chaque réservation et arrivons à l’heure convenue.', 'Wir bestätigen jede Buchung und kommen pünktlich.', 'Подтверждаем каждую бронь и приезжаем вовремя.', 'We bevestigen elke boeking en zijn op tijd.') },
  ],
  // Coordinates are public geographic data. Pickup points are the ones confirmed by the client.
  places: [
    { name: 'Empuriabrava', note: L('Base de operaciones', 'Base d’operacions', 'Our base', 'Notre base', 'Unser Standort', 'Наша база', 'Onze uitvalsbasis'), pickupAllowed: true, isBase: true, showOnMap: true, lat: 42.2475, lng: 3.1205 },
    { name: 'Castelló d’Empúries', note: L('Villa medieval', 'Vila medieval', 'Medieval town', 'Village médiéval', 'Mittelalterliches Städtchen', 'Средневековый городок', 'Middeleeuws stadje'), pickupAllowed: true, showOnMap: true, lat: 42.2575, lng: 3.075 },
    { name: 'Aeropuerto de Girona-Costa Brava', note: L('Aeropuerto', 'Aeroport', 'Airport', 'Aéroport', 'Flughafen', 'Аэропорт', 'Luchthaven'), pickupAllowed: true, showOnMap: false, lat: 41.9009, lng: 2.7606 },
    { name: 'Aeropuerto de Barcelona-El Prat', note: L('Aeropuerto', 'Aeroport', 'Airport', 'Aéroport', 'Flughafen', 'Аэропорт', 'Luchthaven'), pickupAllowed: true, showOnMap: false, lat: 41.2974, lng: 2.0833 },
    { name: 'Aeropuerto de Perpiñán-Rivesaltes', note: L('Aeropuerto', 'Aeroport', 'Airport', 'Aéroport', 'Flughafen', 'Аэропорт', 'Luchthaven'), pickupAllowed: true, showOnMap: false, lat: 42.7404, lng: 2.8707 },
    { name: 'Roses', note: L('Bahía de Roses', 'Badia de Roses', 'Bay of Roses', 'Baie de Roses', 'Bucht von Roses', 'Залив Росес', 'Baai van Roses'), showOnMap: true, lat: 42.262, lng: 3.176 },
    { name: 'Figueres', note: L('Estación de alta velocidad', 'Estació d’alta velocitat', 'High-speed rail station', 'Gare TGV', 'Schnellzugbahnhof', 'Станция скоростных поездов', 'Hogesnelheidsstation'), showOnMap: true, lat: 42.267, lng: 2.961 },
    { name: 'Girona', note: L('Ciudad y aeropuerto', 'Ciutat i aeroport', 'City and airport', 'Ville et aéroport', 'Stadt und Flughafen', 'Город и аэропорт', 'Stad en luchthaven'), showOnMap: true, lat: 41.9794, lng: 2.8214 },
    { name: 'Cadaqués', showOnMap: false, lat: 42.2886, lng: 3.2778 },
    { name: 'Estación Figueres Vilafant', showOnMap: false, lat: 42.2643, lng: 2.9433 },
    { name: 'Estación de Girona', showOnMap: false, lat: 41.9792, lng: 2.8172 },
    // Popular destinations (photos supplied by the client). Coordinates left empty on purpose.
    {
      name: 'Skydive Empuriabrava',
      note: L('Paracaidismo', 'Paracaigudisme', 'Skydiving', 'Parachutisme', 'Fallschirmspringen', 'Парашютный центр', 'Parachutespringen'),
      description: L('Uno de los centros de paracaidismo más conocidos de Europa.', 'Un dels centres de paracaigudisme més coneguts d’Europa.', 'One of the best-known skydiving centres in Europe.', 'L’un des centres de parachutisme les plus connus d’Europe.', 'Eines der bekanntesten Fallschirmsprungzentren Europas.', 'Один из самых известных парашютных центров Европы.', 'Een van de bekendste parachutespringcentra van Europa.'),
      featured: true, showOnMap: false, image: '/images/dest-skydive.jpg',
    },
    {
      name: 'Butterfly Park Empuriabrava',
      note: L('Mariposario', 'Papallonari', 'Butterfly park', 'Parc aux papillons', 'Schmetterlingspark', 'Парк бабочек', 'Vlinderpark'),
      description: L('Mariposas, aves y reptiles tropicales. Ideal para ir en familia.', 'Papallones, ocells i rèptils tropicals. Ideal per anar en família.', 'Tropical butterflies, birds and reptiles. Great for families.', 'Papillons, oiseaux et reptiles tropicaux. Idéal en famille.', 'Tropische Schmetterlinge, Vögel und Reptilien. Ideal für Familien.', 'Тропические бабочки, птицы и рептилии. Отлично для семей.', 'Tropische vlinders, vogels en reptielen. Ideaal voor gezinnen.'),
      featured: true, showOnMap: false, image: '/images/dest-butterfly-park.jpg',
    },
    {
      name: 'Sikim Empuriabrava',
      note: L('Restaurante y ocio nocturno', 'Restaurant i oci nocturn', 'Restaurant & nightlife', 'Restaurant et vie nocturne', 'Restaurant & Nachtleben', 'Ресторан и ночная жизнь', 'Restaurant & nachtleven'),
      description: L('Restaurante, pub, terraza y discoteca. Vuelve a casa en taxi.', 'Restaurant, pub, terrassa i discoteca. Torna a casa en taxi.', 'Restaurant, pub, terrace and club. Get home safely by taxi.', 'Restaurant, pub, terrasse et discothèque. Rentrez en taxi.', 'Restaurant, Pub, Terrasse und Disco. Sicher mit dem Taxi nach Hause.', 'Ресторан, паб, терраса и клуб. Домой — на такси.', 'Restaurant, pub, terras en disco. Veilig naar huis met de taxi.'),
      featured: true, showOnMap: false, image: '/images/dest-sikim.jpg',
    },
    {
      name: 'Passarel·la Empuriabrava',
      note: L('Discoteca', 'Discoteca', 'Nightclub', 'Discothèque', 'Diskothek', 'Ночной клуб', 'Nachtclub'),
      description: L('Noche de fiesta en Empuriabrava. Vuelve a casa en taxi.', 'Nit de festa a Empuriabrava. Torna a casa en taxi.', 'A night out in Empuriabrava. Get home safely by taxi.', 'Soirée à Empuriabrava. Rentrez en taxi.', 'Party in Empuriabrava. Sicher mit dem Taxi nach Hause.', 'Вечеринка в Эмпуриабраве. Домой — на такси.', 'Uitgaan in Empuriabrava. Veilig naar huis met de taxi.'),
      featured: true, showOnMap: false, image: '/images/dest-passarella.jpg',
    },
    {
      name: 'Teatre-Museu Dalí (Figueres)',
      note: L('Museo', 'Museu', 'Museum', 'Musée', 'Museum', 'Музей', 'Museum'),
      description: L('El famoso museo de Salvador Dalí en Figueres.', 'El famós museu de Salvador Dalí a Figueres.', 'Salvador Dalí’s famous museum in Figueres.', 'Le célèbre musée de Salvador Dalí à Figueres.', 'Das berühmte Museum von Salvador Dalí in Figueres.', 'Знаменитый музей Сальвадора Дали в Фигерасе.', 'Het beroemde museum van Salvador Dalí in Figueres.'),
      featured: true, showOnMap: false, image: '/images/dest-dali.jpg',
    },
    {
      name: 'Hotel Xon’s Platja (Empuriabrava)',
      note: L('Hotel', 'Hotel', 'Hotel', 'Hôtel', 'Hotel', 'Отель', 'Hotel'),
      description: L('Hotel-apartamentos en el centro de Empuriabrava, cerca de la playa.', 'Hotel-apartaments al centre d’Empuriabrava, a prop de la platja.', 'Hotel-apartments in the centre of Empuriabrava, near the beach.', 'Hôtel-appartements au centre d’Empuriabrava, près de la plage.', 'Hotel-Apartments im Zentrum von Empuriabrava, nahe am Strand.', 'Отель-апартаменты в центре Эмпуриабравы, рядом с пляжем.', 'Hotel-appartementen in het centrum van Empuriabrava, vlak bij het strand.'),
      featured: true, showOnMap: false, image: '/images/dest-xons-platja.jpg',
    },
  ],
  booking: {
    restrictPickupToPlaces: true,
    minLeadMinutes: 60,
    maxAdvanceDays: 365,
    maxPassengers: 8, // client: 1–8 passengers
    maxChildSeats: 3,
    paymentNote: L('Pago según taxímetro', 'Pagament segons taxímetre', 'Pay by taximeter', 'Paiement au taximètre', 'Bezahlung nach Taxameter', 'Оплата по таксометру', 'Betalen volgens taximeter'),
  },
  seo: {
    siteUrl: '',
    defaultDescription: L(
      'Servicio de taxi y traslados en Empuriabrava, Castelló d’Empúries y la Costa Brava. Reserva por WhatsApp.',
      '',
      'Taxi and transfer service in Empuriabrava, Castelló d’Empúries and the Costa Brava. Book via WhatsApp.',
      '',
      'Taxi- und Transferservice in Empuriabrava, Castelló d’Empúries und an der Costa Brava. Buchung per WhatsApp.',
      '',
      '',
    ),
    areaServed: ['Empuriabrava', 'Castelló d’Empúries'],
  },
};

const svc = (slug, icon, image, sortOrder, name, summary, features) => ({ slug, icon, image, sortOrder, name, summary, description: summary, features, active: true, isDemo: true });

export const demoServices = [
  svc('traslados-aeropuerto', 'plane', '/images/service-airport.jpg', 1,
    L('Traslados al aeropuerto', 'Trasllats a l’aeroport', 'Airport transfers', 'Transferts aéroport', 'Flughafentransfers', 'Трансфер в аэропорт', 'Luchthavenvervoer'),
    L('Girona, Barcelona y Perpiñán. Te esperamos en la terminal a tu llegada.', 'Girona, Barcelona i Perpinyà. T’esperem a la terminal.', 'Girona, Barcelona and Perpignan. We wait for you at the terminal when you land.', 'Gérone, Barcelone et Perpignan. Nous vous attendons au terminal.', 'Girona, Barcelona und Perpignan. Wir erwarten Sie im Terminal.', 'Жирона, Барселона и Перпиньян. Встретим вас в терминале.', 'Girona, Barcelona en Perpignan. We wachten op je in de terminal.'),
    [
      L('Recogida en la terminal, con cartel a tu nombre', 'Recollida a la terminal, amb cartell amb el teu nom', 'Terminal pick-up with a name sign', 'Accueil au terminal avec pancarte à votre nom', 'Abholung im Terminal mit Namensschild', 'Встреча в терминале с табличкой', 'Ophalen in de terminal met naambord'),
      L('Espacio para maletas, carritos y equipaje especial', 'Espai per a maletes, cotxets i equipatge especial', 'Room for suitcases, buggies and special luggage', 'Place pour valises, poussettes et bagages spéciaux', 'Platz für Koffer, Kinderwagen und Sondergepäck', 'Место для чемоданов, колясок и багажа', 'Ruimte voor koffers, kinderwagens en speciale bagage'),
      L('Tarifa oficial según taxímetro', 'Tarifa oficial segons taxímetre', 'Official taximeter fare', 'Tarif officiel au taximètre', 'Offizieller Taxametertarif', 'Официальный тариф по таксометру', 'Officieel tarief volgens taximeter'),
      L('Salidas a cualquier hora, también de madrugada', 'Sortides a qualsevol hora, també de matinada', 'Departures at any time, including early morning', 'Départs à toute heure, même tôt le matin', 'Abfahrten zu jeder Uhrzeit, auch frühmorgens', 'Выезд в любое время, в том числе рано утром', 'Vertrek op elk tijdstip, ook vroeg in de ochtend'),
    ]),
  svc('estaciones-tren', 'train-front', '/images/service-train.jpg', 2,
    L('Estaciones de tren', 'Estacions de tren', 'Train stations', 'Gares', 'Bahnhöfe', 'Ж/д вокзалы', 'Treinstations'),
    L('Conexión con Figueres Vilafant, Girona y otras estaciones de la red.', 'Connexió amb Figueres Vilafant, Girona i altres estacions.', 'Connections with Figueres Vilafant, Girona and other stations.', 'Liaisons avec Figueres Vilafant, Gérone et d’autres gares.', 'Verbindungen zu Figueres Vilafant, Girona und weiteren Bahnhöfen.', 'Поездки на вокзалы Фигерас-Вилафант, Жироны и другие.', 'Verbindingen met Figueres Vilafant, Girona en andere stations.'), []),
  svc('transporte-privado', 'car', '/images/service-private.jpg', 3,
    L('Transporte privado', 'Transport privat', 'Private transport', 'Transport privé', 'Privatfahrten', 'Частные поездки', 'Privévervoer'),
    L('Desplazamientos a medida, con la discreción y el confort de un chófer.', 'Desplaçaments a mida, amb la discreció i el confort d’un xofer.', 'Tailor-made journeys with the discretion and comfort of a chauffeur.', 'Déplacements sur mesure, avec la discrétion et le confort d’un chauffeur.', 'Fahrten nach Maß, mit der Diskretion und dem Komfort eines Chauffeurs.', 'Поездки по вашему маршруту с комфортом и деликатностью.', 'Ritten op maat, met de discretie en het comfort van een chauffeur.'), []),
  svc('servicio-nocturno', 'moon', '/images/service-night.jpg', 4,
    L('Servicio nocturno', 'Servei nocturn', 'Night service', 'Service de nuit', 'Nachtservice', 'Ночные поездки', 'Nachtservice'),
    L('Volver a casa tranquilo después de una cena, un evento o un vuelo tardío.', 'Tornar a casa tranquil després d’un sopar, un esdeveniment o un vol tardà.', 'Get home safely after a dinner, an event or a late flight.', 'Rentrer sereinement après un dîner, un événement ou un vol tardif.', 'Sicher nach Hause nach dem Abendessen, einer Veranstaltung oder einem späten Flug.', 'Спокойно домой после ужина, мероприятия или позднего рейса.', 'Veilig thuis na een diner, evenement of late vlucht.'), []),
  svc('excursiones-turismo', 'mountain', '/images/service-tours.jpg', 5,
    L('Excursiones y turismo', 'Excursions i turisme', 'Excursions and tours', 'Excursions et tourisme', 'Ausflüge und Touren', 'Экскурсии и туризм', 'Excursies en toerisme'),
    L('Cadaqués, Cap de Creus o el Empordà interior, a tu ritmo.', 'Cadaqués, Cap de Creus o l’Empordà interior, al teu ritme.', 'Cadaqués, Cap de Creus or inland Empordà, at your own pace.', 'Cadaqués, le Cap de Creus ou l’Empordà intérieur, à votre rythme.', 'Cadaqués, Cap de Creus oder das Hinterland des Empordà – in Ihrem Tempo.', 'Кадакес, мыс Креус или внутренний Эмпорда — в вашем темпе.', 'Cadaqués, Cap de Creus of het binnenland van de Empordà, in je eigen tempo.'), []),
  svc('transporte-grupos', 'users', '/images/service-groups.jpg', 6,
    L('Transporte para grupos', 'Transport per a grups', 'Group transport', 'Transport de groupes', 'Gruppentransport', 'Перевозка групп', 'Groepsvervoer'),
    L('Hasta 8 pasajeros: familias, equipos y eventos.', 'Fins a 8 passatgers: famílies, equips i esdeveniments.', 'Up to 8 passengers: families, teams and events.', 'Jusqu’à 8 passagers : familles, équipes et événements.', 'Bis zu 8 Fahrgäste: Familien, Teams und Veranstaltungen.', 'До 8 пассажиров: семьи, команды и мероприятия.', 'Tot 8 passagiers: gezinnen, teams en evenementen.'), []),
];

export const demoVehicles = [
  {
    // The client's actual car (photos supplied by the client). Capacity: a saloon seats 4.
    name: L('Opel Insignia', 'Opel Insignia', 'Opel Insignia', 'Opel Insignia', 'Opel Insignia', 'Opel Insignia', 'Opel Insignia'),
    tagline: L('Taxi oficial, berlina confortable', 'Taxi oficial, berlina confortable', 'Licensed taxi, comfortable saloon', 'Taxi officiel, berline confortable', 'Offizielles Taxi, komfortable Limousine', 'Официальное такси, комфортный седан', 'Officiële taxi, comfortabele sedan'),
    category: 'standard', image: '/images/taxi-insignia-side.jpg', passengerCapacity: 4, luggageCapacity: 3, sortOrder: 1, active: true, isDemo: false,
    features: [
      L('Climatización', 'Climatització', 'Air conditioning', 'Climatisation', 'Klimaanlage', 'Кондиционер', 'Airco'),
      L('Taxímetro homologado', 'Taxímetre homologat', 'Approved taximeter', 'Taximètre homologué', 'Geeichtes Taxameter', 'Сертифицированный таксометр', 'Goedgekeurde taximeter'),
      L('Asientos amplios', 'Seients amplis', 'Spacious seats', 'Sièges spacieux', 'Geräumige Sitze', 'Просторные сиденья', 'Ruime stoelen'),
    ],
  },
  {
    // The client's 8-passenger Mercedes-Benz van (photo supplied by the client, 22 Dec 2026).
    name: L('Mercedes-Benz · 8 plazas', 'Mercedes-Benz · 8 places', 'Mercedes-Benz · 8 seats', 'Mercedes-Benz · 8 places', 'Mercedes-Benz · 8 Plätze', 'Mercedes-Benz · 8 мест', 'Mercedes-Benz · 8 plaatsen'),
    tagline: L('Monovolumen para familias y grupos', 'Monovolum per a famílies i grups', 'People carrier for families and groups', 'Monospace pour familles et groupes', 'Van für Familien und Gruppen', 'Минивэн для семей и групп', 'MPV voor gezinnen en groepen'),
    category: 'large', image: '/images/fleet-large.jpg', passengerCapacity: 8, luggageCapacity: 8, sortOrder: 2, active: true, isDemo: false,
    features: [
      L('Hasta 8 pasajeros', 'Fins a 8 passatgers', 'Up to 8 passengers', 'Jusqu’à 8 passagers', 'Bis zu 8 Fahrgäste', 'До 8 пассажиров', 'Tot 8 passagiers'),
      L('Sillas infantiles bajo petición', 'Cadiretes infantils sota petició', 'Child seats on request', 'Sièges enfants sur demande', 'Kindersitze auf Anfrage', 'Детские кресла по запросу', 'Kinderzitjes op aanvraag'),
      L('Espacio para equipaje voluminoso', 'Espai per a equipatge voluminós', 'Room for bulky luggage', 'Espace pour bagages volumineux', 'Platz für sperriges Gepäck', 'Место для крупного багажа', 'Ruimte voor grote bagage'),
    ],
  },
];

// Approximate fares from Empuriabrava supplied by the client (23 Dec 2026): weekdays 08:00–20:00 /
// nights 20:00–08:00, weekends and holidays. Tolls and supplements not included. Editable in Admin → Tarifas.
// They are the client's own data, so isDemo is false (a demo reset does not delete them).
export const CLIENT_FARES = [
  { destination: "Área de l'Empordà", fixedFare: 48, fareNight: 52 },
  { destination: "Andorra la Vella", fixedFare: 378, fareNight: 406 },
  { destination: "Área Porta Catalana", fixedFare: 58, fareNight: 62 },
  { destination: "Arenys de Mar", fixedFare: 180, fareNight: 195 },
  { destination: "Banyoles", fixedFare: 78, fareNight: 84 },
  { destination: "Barcelona Aeropuerto", fixedFare: 269, fareNight: 288, featured: true },
  { destination: "Barcelona centro", fixedFare: 250, fareNight: 267 },
  { destination: "Besalú", fixedFare: 73, fareNight: 79 },
  { destination: "Blanes", fixedFare: 151, fareNight: 163 },
  { destination: "Cadaqués", fixedFare: 45, fareNight: 50 },
  { destination: "Calella", fixedFare: 165, fareNight: 178 },
  { destination: "Carcassonne Aeropuerto", fixedFare: 319, fareNight: 342 },
  { destination: "Castelldefels", fixedFare: 273, fareNight: 294 },
  { destination: "Castelló d'Empúries", fixedFare: 14, fareNight: 15 },
  { destination: "Cerbère", fixedFare: 75, fareNight: 80 },
  { destination: "Figueres", fixedFare: 30, fareNight: 32 },
  { destination: "Figueres AVE", fixedFare: 35, fareNight: 38, featured: true },
  { destination: "Garriguella", fixedFare: 30, fareNight: 32 },
  { destination: "Girona Aeropuerto", fixedFare: 108, fareNight: 117, featured: true },
  { destination: "Girona AVE", fixedFare: 95, fareNight: 102 },
  { destination: "L'Escala", fixedFare: 50, fareNight: 54 },
  { destination: "L'Estartit", fixedFare: 77, fareNight: 82 },
  { destination: "La Bisbal d'Empordà", fixedFare: 78, fareNight: 84 },
  { destination: "La Jonquera", fixedFare: 65, fareNight: 69 },
  { destination: "La Roca Village", fixedFare: 192, fareNight: 206 },
  { destination: "Le Boulou", fixedFare: 86, fareNight: 92 },
  { destination: "Le Perthus", fixedFare: 70, fareNight: 75 },
  { destination: "Llançà", fixedFare: 45, fareNight: 50 },
  { destination: "Lloret de Mar", fixedFare: 150, fareNight: 162 },
  { destination: "Mataró", fixedFare: 196, fareNight: 210 },
  { destination: "Montpellier", fixedFare: 360, fareNight: 388 },
  { destination: "Narbonne", fixedFare: 237, fareNight: 255 },
  { destination: "Olot", fixedFare: 103, fareNight: 110 },
  { destination: "Palafrugell", fixedFare: 95, fareNight: 100 },
  { destination: "Palamós", fixedFare: 112, fareNight: 120 },
  { destination: "Palau-Saverdera", fixedFare: 25, fareNight: 27 },
  { destination: "Pals", fixedFare: 85, fareNight: 90 },
  { destination: "Pau", fixedFare: 28, fareNight: 30 },
  { destination: "Peralada", fixedFare: 30, fareNight: 32 },
  { destination: "Perpignan Aeropuerto", fixedFare: 125, fareNight: 135, featured: true },
  { destination: "Perpignan TGV", fixedFare: 120, fareNight: 130 },
  { destination: "Platja d'Aro", fixedFare: 122, fareNight: 130 },
  { destination: "Port de la Selva", fixedFare: 60, fareNight: 65 },
  { destination: "Portbou", fixedFare: 65, fareNight: 69 },
  { destination: "Reus Aeropuerto", fixedFare: 394, fareNight: 423 },
  { destination: "Roses", fixedFare: 22, fareNight: 24 },
  { destination: "Roses Almadrava", fixedFare: 28, fareNight: 32 }, // corrected by the client (24 Dec 2026)
  { destination: "Sant Feliu de Guíxols", fixedFare: 147, fareNight: 158 },
  { destination: "Santa Margarida", fixedFare: 18, fareNight: 21 },
  { destination: "Sant Pere Pescador", fixedFare: 26, fareNight: 29 },
  { destination: "Terrassa", fixedFare: 248, fareNight: 267 },
  { destination: "Torroella de Montgrí", fixedFare: 70, fareNight: 74 },
  { destination: "Tossa de Mar", fixedFare: 167, fareNight: 179 },
  { destination: "Toulouse Aeropuerto", fixedFare: 479, fareNight: 515 },
  { destination: "Vic", fixedFare: 192, fareNight: 206 },
  { destination: "Vila-sacra", fixedFare: 22, fareNight: 24 },
  { destination: "Vilajuïga", fixedFare: 32, fareNight: 33 },
  { destination: "Vilamalla", fixedFare: 32, fareNight: 33 },
];
// Removed by the client (24 Dec 2026); `npm run update:content` deletes them from the database.
export const REMOVED_FARES = ['Empuriabrava bus'];
export const demoRoutes = CLIENT_FARES.map((r, i) => ({ origin: 'Empuriabrava', vehicleCategory: 'any', bidirectional: true, active: true, featured: false, ...r, sortOrder: i + 1, isDemo: false }));

// No demo reviews: reviews on the site come only from real customers (Opiniones → approve).
export const demoTestimonials = [];

export { PICKUPS };

export async function seedDemo({ reset = false } = {}) {
  const results = {};
  const seedCollection = async (Model, docs, label) => {
    if (reset) await Model.deleteMany({ isDemo: true });
    if (!docs.length) {
      results[label] = 0;
      return;
    }
    if ((await Model.countDocuments()) === 0) {
      await Model.create(docs);
      results[label] = docs.length;
    } else results[label] = 'omitido (ya hay datos)';
  };
  await seedCollection(Service, demoServices, 'servicios');
  await seedCollection(Vehicle, demoVehicles, 'vehículos');
  await seedCollection(Route, demoRoutes, 'rutas');
  await seedCollection(Testimonial, demoTestimonials, 'testimonios');

  const settings = await SiteSettings.getSingleton();
  if (reset || settings.isDemo || !settings.places?.length) {
    // Keep real contact details if they were already entered in the admin.
    const keepContact = settings.contact?.phone || settings.contact?.whatsapp ? settings.toObject().contact : null;
    settings.set(demoSettings);
    if (keepContact) {
      // Keep what was entered in the admin; only fill fields that are still empty.
      for (const k of ['phone', 'phoneDisplay', 'whatsapp']) if (!keepContact[k]) keepContact[k] = demoSettings.contact[k];
      settings.set('contact', keepContact);
    }
    await settings.save();
    results.ajustes = keepContact ? 'demo (contacto conservado)' : 'demo';
  } else results.ajustes = 'omitido (editados en el panel)';

  const pricing = await PricingConfig.getSingleton();
  if (!pricing.fareMode) {
    pricing.fareMode = 'meter';
    await pricing.save();
  }
  return results;
}

const isDirectRun = import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('seedDemo.js');
if (isDirectRun) {
  (async () => {
    if (env.isProd && !args.has('--allow-production')) {
      throw new Error('Seed de demostración bloqueado en producción. Usa --allow-production solo si sabes lo que haces.');
    }
    await connectDB(env.MONGODB_URI);
    const r = await seedDemo({ reset: args.has('--reset') });
    console.log('✔ Contenido cargado:', r);
    console.log('  Lo marcado como DEMO debe sustituirse por datos reales del cliente desde /admin.');
  })()
    .catch((err) => {
      console.error(`✖ ${err.message}`);
      process.exitCode = 1;
    })
    .finally(() => disconnectDB());
}
