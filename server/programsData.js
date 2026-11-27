'use strict';

/**
 * Comprehensive reference metadata for Seats.aero mileage programs,
 * credit card transferable points programs, metro/regional meta-codes,
 * top global airports, and fallback transfer matrix.
 */

var AIRLINE_PROGRAMS = {
  aeroplan: {
    id: 'aeroplan',
    name: 'Air Canada Aeroplan',
    shortName: 'Aeroplan',
    carrierCode: 'AC',
    alliance: 'Star Alliance',
    color: '#D22630',
    cppBenchmark: 1.5,
    bookingHomeUrl: 'https://www.aircanada.com/us/en/aco/home/aeroplan.html'
  },
  united: {
    id: 'united',
    name: 'United MileagePlus',
    shortName: 'United',
    carrierCode: 'UA',
    alliance: 'Star Alliance',
    color: '#005DAA',
    cppBenchmark: 1.4,
    bookingHomeUrl: 'https://www.united.com/en/us/book-flight/united-award-travel'
  },
  american: {
    id: 'american',
    name: 'American Airlines AAdvantage',
    shortName: 'AAdvantage',
    carrierCode: 'AA',
    alliance: 'Oneworld',
    color: '#0078D2',
    cppBenchmark: 1.6,
    bookingHomeUrl: 'https://www.aa.com/booking/find-flights?tripType=OneWay&awardBooking=true'
  },
  alaska: {
    id: 'alaska',
    name: 'Alaska Airlines Mileage Plan',
    shortName: 'Alaska',
    carrierCode: 'AS',
    alliance: 'Oneworld',
    color: '#01426A',
    cppBenchmark: 1.8,
    bookingHomeUrl: 'https://www.alaskaair.com/planbook'
  },
  delta: {
    id: 'delta',
    name: 'Delta SkyMiles',
    shortName: 'Delta',
    carrierCode: 'DL',
    alliance: 'SkyTeam',
    color: '#9E1B32',
    cppBenchmark: 1.2,
    bookingHomeUrl: 'https://www.delta.com/flight-search/book-a-flight'
  },
  flyingblue: {
    id: 'flyingblue',
    name: 'Air France / KLM Flying Blue',
    shortName: 'Flying Blue',
    carrierCode: 'AF',
    alliance: 'SkyTeam',
    color: '#002157',
    cppBenchmark: 1.5,
    bookingHomeUrl: 'https://www.airfrance.us/search/open-dates'
  },
  british: {
    id: 'british',
    name: 'British Airways Club',
    shortName: 'British Airways',
    carrierCode: 'BA',
    alliance: 'Oneworld',
    color: '#075AAA',
    cppBenchmark: 1.4,
    bookingHomeUrl: 'https://www.britishairways.com/travel/redeem/execclub/_gf/en_us'
  },
  virginatlantic: {
    id: 'virginatlantic',
    name: 'Virgin Atlantic Flying Club',
    shortName: 'Virgin Atlantic',
    carrierCode: 'VS',
    alliance: 'SkyTeam',
    color: '#E10A0A',
    cppBenchmark: 1.5,
    bookingHomeUrl: 'https://www.virginatlantic.com/us/en/flying-club/spend-points/reward-flights.html'
  },
  qatar: {
    id: 'qatar',
    name: 'Qatar Airways Privilege Club',
    shortName: 'Qatar Avios',
    carrierCode: 'QR',
    alliance: 'Oneworld',
    color: '#5C0632',
    cppBenchmark: 1.5,
    bookingHomeUrl: 'https://www.qatarairways.com/en/Privilege-Club/redeem-avios.html'
  },
  iberia: {
    id: 'iberia',
    name: 'Iberia Plus',
    shortName: 'Iberia',
    carrierCode: 'IB',
    alliance: 'Oneworld',
    color: '#D7192D',
    cppBenchmark: 1.5,
    bookingHomeUrl: 'https://www.iberia.com/us/iberiaplus/use-avios/'
  },
  finnair: {
    id: 'finnair',
    name: 'Finnair Plus',
    shortName: 'Finnair',
    carrierCode: 'AY',
    alliance: 'Oneworld',
    color: '#0B1560',
    cppBenchmark: 1.4,
    bookingHomeUrl: 'https://www.finnair.com/en/finnair-plus/use-avios'
  },
  lifemiles: {
    id: 'lifemiles',
    name: 'Avianca LifeMiles',
    shortName: 'LifeMiles',
    carrierCode: 'AV',
    alliance: 'Star Alliance',
    color: '#DA291C',
    cppBenchmark: 1.5,
    bookingHomeUrl: 'https://www.lifemiles.com/fly/find'
  },
  singapore: {
    id: 'singapore',
    name: 'Singapore Airlines KrisFlyer',
    shortName: 'KrisFlyer',
    carrierCode: 'SQ',
    alliance: 'Star Alliance',
    color: '#F5A623',
    cppBenchmark: 1.5,
    bookingHomeUrl: 'https://www.singaporeair.com/en_UK/us/ppsclub-krisflyer/use-miles/redeem-miles/award-flights/'
  },
  emirates: {
    id: 'emirates',
    name: 'Emirates Skywards',
    shortName: 'Emirates',
    carrierCode: 'EK',
    alliance: 'Independent',
    color: '#D71920',
    cppBenchmark: 1.2,
    bookingHomeUrl: 'https://www.emirates.com/us/english/skywards/spending-miles/classic-rewards/'
  },
  etihad: {
    id: 'etihad',
    name: 'Etihad Guest',
    shortName: 'Etihad',
    carrierCode: 'EY',
    alliance: 'Independent',
    color: '#BD8B13',
    cppBenchmark: 1.3,
    bookingHomeUrl: 'https://www.etihad.com/en-us/etihadguest/spend-miles'
  },
  qantas: {
    id: 'qantas',
    name: 'Qantas Frequent Flyer',
    shortName: 'Qantas',
    carrierCode: 'QF',
    alliance: 'Oneworld',
    color: '#E40000',
    cppBenchmark: 1.3,
    bookingHomeUrl: 'https://www.qantas.com/us/en/book-a-trip/flights.html'
  },
  velocity: {
    id: 'velocity',
    name: 'Virgin Australia Velocity',
    shortName: 'Velocity',
    carrierCode: 'VA',
    alliance: 'Independent',
    color: '#7B1FA2',
    cppBenchmark: 1.3,
    bookingHomeUrl: 'https://www.virginaustralia.com/au/en/bookings/flights/'
  },
  asiamiles: {
    id: 'asiamiles',
    name: 'Cathay Pacific Asia Miles',
    shortName: 'Asia Miles',
    carrierCode: 'CX',
    alliance: 'Oneworld',
    color: '#006564',
    cppBenchmark: 1.4,
    bookingHomeUrl: 'https://www.cathaypacific.com/cx/en_US/book-a-trip/redeem-flights/redeem-flight-awards.html'
  },
  turkish: {
    id: 'turkish',
    name: 'Turkish Airlines Miles&Smiles',
    shortName: 'Turkish',
    carrierCode: 'TK',
    alliance: 'Star Alliance',
    color: '#C70A0C',
    cppBenchmark: 1.4,
    bookingHomeUrl: 'https://www.turkishairlines.com/en-int/miles-and-smiles/awards/'
  },
  eurobonus: {
    id: 'eurobonus',
    name: 'SAS EuroBonus',
    shortName: 'EuroBonus',
    carrierCode: 'SK',
    alliance: 'SkyTeam',
    color: '#000099',
    cppBenchmark: 1.3,
    bookingHomeUrl: 'https://www.flysas.com/en/eurobonus/points/use/'
  },
  jal: {
    id: 'jal',
    name: 'Japan Airlines Mileage Bank',
    shortName: 'JAL',
    carrierCode: 'JL',
    alliance: 'Oneworld',
    color: '#CC0000',
    cppBenchmark: 1.6,
    bookingHomeUrl: 'https://www.jal.co.jp/jp/en/jalmile/use/jal/'
  },
  eva: {
    id: 'eva',
    name: 'EVA Air Infinity MileageLands',
    shortName: 'EVA Air',
    carrierCode: 'BR',
    alliance: 'Star Alliance',
    color: '#006F3D',
    cppBenchmark: 1.4,
    bookingHomeUrl: 'https://www.evaair.com/en-global/infinity-mileagelands/mileage-redemption/'
  },
  lufthansa: {
    id: 'lufthansa',
    name: 'Lufthansa Miles & More',
    shortName: 'Miles & More',
    carrierCode: 'LH',
    alliance: 'Star Alliance',
    color: '#05164D',
    cppBenchmark: 1.3,
    bookingHomeUrl: 'https://www.miles-and-more.com/row/en/spend/flights.html'
  },
  jetblue: {
    id: 'jetblue',
    name: 'JetBlue TrueBlue',
    shortName: 'TrueBlue',
    carrierCode: 'B6',
    alliance: 'Independent',
    color: '#003876',
    cppBenchmark: 1.3,
    bookingHomeUrl: 'https://www.jetblue.com/booking/flights'
  },
  aeromexico: {
    id: 'aeromexico',
    name: 'Aeromexico Rewards',
    shortName: 'Aeromexico',
    carrierCode: 'AM',
    alliance: 'SkyTeam',
    color: '#0B2343',
    cppBenchmark: 1.1,
    bookingHomeUrl: 'https://www.aeromexico.com/en-us/aeromexico-rewards'
  },
  copa: {
    id: 'copa',
    name: 'Copa ConnectMiles',
    shortName: 'ConnectMiles',
    carrierCode: 'CM',
    alliance: 'Star Alliance',
    color: '#00539F',
    cppBenchmark: 1.3,
    bookingHomeUrl: 'https://www.copaair.com/en-us/connectmiles/use-miles/'
  },
  latam: {
    id: 'latam',
    name: 'LATAM Pass',
    shortName: 'LATAM Pass',
    carrierCode: 'LA',
    alliance: 'Independent',
    color: '#1B0088',
    cppBenchmark: 1.2,
    bookingHomeUrl: 'https://www.latamairlines.com/us/en/latam-pass'
  },
  smiles: {
    id: 'smiles',
    name: 'GOL Smiles',
    shortName: 'Smiles',
    carrierCode: 'G3',
    alliance: 'Independent',
    color: '#FF5A00',
    cppBenchmark: 1.0,
    bookingHomeUrl: 'https://www.smiles.com.br/'
  },
  azul: {
    id: 'azul',
    name: 'Azul Fidelidade',
    shortName: 'Azul',
    carrierCode: 'AD',
    alliance: 'Independent',
    color: '#0033A0',
    cppBenchmark: 1.0,
    bookingHomeUrl: 'https://www.voeazul.com.br/en/home'
  },
  ethiopian: {
    id: 'ethiopian',
    name: 'Ethiopian ShebaMiles',
    shortName: 'ShebaMiles',
    carrierCode: 'ET',
    alliance: 'Star Alliance',
    color: '#007A33',
    cppBenchmark: 1.2,
    bookingHomeUrl: 'https://www.ethiopianairlines.com/aa/shebamiles'
  },
  saudia: {
    id: 'saudia',
    name: 'Saudia AlFursan',
    shortName: 'AlFursan',
    carrierCode: 'SV',
    alliance: 'SkyTeam',
    color: '#006C35',
    cppBenchmark: 1.2,
    bookingHomeUrl: 'https://www.saudia.com/en-US/alfursan'
  },
  porter: {
    id: 'porter',
    name: 'VIPorter',
    shortName: 'VIPorter',
    carrierCode: 'PD',
    alliance: 'Independent',
    color: '#1A365D',
    cppBenchmark: 1.3,
    bookingHomeUrl: 'https://www.flyporter.com/en-us/viporter'
  },
  frontier: {
    id: 'frontier',
    name: 'FRONTIER Miles',
    shortName: 'Frontier',
    carrierCode: 'F9',
    alliance: 'Independent',
    color: '#00664F',
    cppBenchmark: 1.1,
    bookingHomeUrl: 'https://www.flyfrontier.com/frontier-miles/'
  },
  spirit: {
    id: 'spirit',
    name: 'Free Spirit',
    shortName: 'Spirit',
    carrierCode: 'NK',
    alliance: 'Independent',
    color: '#FFB81C',
    cppBenchmark: 1.0,
    bookingHomeUrl: 'https://www.spirit.com/free-spirit'
  },
  livelo: {
    id: 'livelo',
    name: 'Livelo',
    shortName: 'Livelo',
    carrierCode: 'LV',
    alliance: 'Independent',
    color: '#D81B60',
    cppBenchmark: 1.0,
    bookingHomeUrl: 'https://www.livelo.com.br/'
  }
};

var CARD_PROGRAMS = {
  chaseus: {
    id: 'chaseus',
    name: 'Chase Ultimate Rewards',
    shortName: 'Chase UR',
    issuer: 'Chase',
    color: '#1155CC',
    defaultCpp: 2.0,
    region: 'US',
    popularCards: ['Sapphire Preferred', 'Sapphire Reserve', 'Ink Business Preferred']
  },
  amexus: {
    id: 'amexus',
    name: 'Amex Membership Rewards',
    shortName: 'Amex MR',
    issuer: 'American Express',
    color: '#006FCF',
    defaultCpp: 2.0,
    region: 'US',
    popularCards: ['Platinum Card', 'Gold Card', 'Business Platinum']
  },
  capitalone: {
    id: 'capitalone',
    name: 'Capital One Miles',
    shortName: 'Capital One',
    issuer: 'Capital One',
    color: '#D03027',
    defaultCpp: 1.85,
    region: 'US',
    popularCards: ['Venture X', 'Venture', 'Spark Miles']
  },
  citius: {
    id: 'citius',
    name: 'Citi ThankYou Points',
    shortName: 'Citi TYP',
    issuer: 'Citi',
    color: '#009FDF',
    defaultCpp: 1.8,
    region: 'US',
    popularCards: ['Strata Premier', 'Prestige', 'Custom Cash']
  },
  bilt: {
    id: 'bilt',
    name: 'Bilt Rewards',
    shortName: 'Bilt',
    issuer: 'Bilt',
    color: '#1F2937',
    defaultCpp: 2.05,
    region: 'US',
    popularCards: ['Bilt Mastercard']
  },
  wellsfargo: {
    id: 'wellsfargo',
    name: 'Wells Fargo Rewards',
    shortName: 'Wells Fargo',
    issuer: 'Wells Fargo',
    color: '#B91C1C',
    defaultCpp: 1.65,
    region: 'US',
    popularCards: ['Autograph Journey', 'Autograph']
  },
  rove: {
    id: 'rove',
    name: 'Rove Miles',
    shortName: 'Rove',
    issuer: 'Rove',
    color: '#7C3AED',
    defaultCpp: 1.6,
    region: 'US',
    popularCards: ['Rove Universal Miles']
  },
  usbank: {
    id: 'usbank',
    name: 'U.S. Bank Altitude Rewards',
    shortName: 'U.S. Bank',
    issuer: 'U.S. Bank',
    color: '#0C2340',
    defaultCpp: 1.5,
    region: 'US',
    popularCards: ['Altitude Reserve', 'Altitude Connect']
  },
  amexca: {
    id: 'amexca',
    name: 'Amex Membership Rewards (CA)',
    shortName: 'Amex CA',
    issuer: 'American Express CA',
    color: '#0284C7',
    defaultCpp: 1.8,
    region: 'CA',
    popularCards: ['Cobalt Card', 'Platinum Card Canada']
  },
  amexau: {
    id: 'amexau',
    name: 'Amex Membership Rewards (AU)',
    shortName: 'Amex AU',
    issuer: 'American Express AU',
    color: '#0369A1',
    defaultCpp: 1.6,
    region: 'AU',
    popularCards: ['Platinum Card Australia', 'Explorer']
  }
};

var META_CODES = [
  { code: 'NYC', label: 'New York City Area', airports: ['JFK', 'EWR', 'LGA'] },
  { code: 'WAS', label: 'Washington D.C. Area', airports: ['IAD', 'DCA', 'BWI'] },
  { code: 'CHI', label: 'Chicago Area', airports: ['ORD', 'MDW'] },
  { code: 'SFO', label: 'San Francisco Bay Area', airports: ['SFO', 'OAK', 'SJC'] },
  { code: 'LAX', label: 'Los Angeles Area', airports: ['LAX', 'BUR', 'SNA', 'ONT'] },
  { code: 'MIA', label: 'South Florida Area', airports: ['MIA', 'FLL', 'PBI'] },
  { code: 'DFW', label: 'Dallas / Fort Worth', airports: ['DFW', 'DAL'] },
  { code: 'HOU', label: 'Houston Area', airports: ['IAH', 'HOU'] },
  { code: 'BOS', label: 'Boston Area', airports: ['BOS'] },
  { code: 'LON', label: 'London Area', airports: ['LHR', 'LGW', 'LCY', 'STN'] },
  { code: 'PAR', label: 'Paris Area', airports: ['CDG', 'ORY'] },
  { code: 'TYO', label: 'Tokyo Area', airports: ['HND', 'NRT'] },
  { code: 'ROM', label: 'Rome Area', airports: ['FCO', 'CIA'] },
  { code: 'MIL', label: 'Milan Area', airports: ['MXP', 'LIN'] },
  { code: 'EUR', label: 'Europe - Major Hubs', airports: ['LHR', 'LGW', 'CDG', 'AMS', 'FRA', 'MUC', 'MAD', 'BCN', 'FCO', 'MXP', 'ZRH', 'DUB', 'LIS', 'VIE', 'CPH', 'ARN', 'ATH', 'IST', 'BRU', 'HEL'] },
  { code: 'ASA', label: 'Asia - Major Hubs', airports: ['HND', 'NRT', 'ICN', 'SIN', 'HKG', 'TPE', 'BKK', 'KUL', 'DEL', 'BOM', 'CGK', 'MNL', 'SGN'] },
  { code: 'USA', label: 'United States - Major Hubs', airports: ['JFK', 'EWR', 'BOS', 'IAD', 'ATL', 'MIA', 'ORD', 'DFW', 'IAH', 'DEN', 'LAX', 'SFO', 'SEA'] },
  { code: 'CAN', label: 'Canada - Major Hubs', airports: ['YYZ', 'YVR', 'YUL', 'YYC'] },
  { code: 'CAR', label: 'Caribbean & Mexico Resorts', airports: ['CUN', 'MBJ', 'PUJ', 'NAS', 'AUA', 'SJU', 'GCM', 'PLS', 'SXM', 'BGI'] },
  { code: 'SAM', label: 'South America - Major Hubs', airports: ['GRU', 'GIG', 'EZE', 'SCL', 'BOG', 'LIM'] },
  { code: 'OCE', label: 'Oceania - Major Hubs', airports: ['SYD', 'MEL', 'BNE', 'AKL', 'NAN'] },
  { code: 'MDE', label: 'Middle East - Major Hubs', airports: ['DXB', 'DOH', 'AUH', 'RUH', 'JED', 'AMM'] }
];

var POPULAR_AIRPORTS = [
  { iata: 'JFK', name: 'John F. Kennedy International Airport', city: 'New York', country: 'United States' },
  { iata: 'EWR', name: 'Newark Liberty International Airport', city: 'Newark / NYC', country: 'United States' },
  { iata: 'LGA', name: 'LaGuardia Airport', city: 'New York', country: 'United States' },
  { iata: 'LAX', name: 'Los Angeles International Airport', city: 'Los Angeles', country: 'United States' },
  { iata: 'SFO', name: 'San Francisco International Airport', city: 'San Francisco', country: 'United States' },
  { iata: 'ORD', name: "O'Hare International Airport", city: 'Chicago', country: 'United States' },
  { iata: 'DFW', name: 'Dallas/Fort Worth International Airport', city: 'Dallas', country: 'United States' },
  { iata: 'MIA', name: 'Miami International Airport', city: 'Miami', country: 'United States' },
  { iata: 'ATL', name: 'Hartsfield-Jackson Atlanta International Airport', city: 'Atlanta', country: 'United States' },
  { iata: 'BOS', name: 'Boston Logan International Airport', city: 'Boston', country: 'United States' },
  { iata: 'IAD', name: 'Washington Dulles International Airport', city: 'Washington D.C.', country: 'United States' },
  { iata: 'DCA', name: 'Ronald Reagan Washington National Airport', city: 'Washington D.C.', country: 'United States' },
  { iata: 'SEA', name: 'Seattle-Tacoma International Airport', city: 'Seattle', country: 'United States' },
  { iata: 'IAH', name: 'George Bush Intercontinental Airport', city: 'Houston', country: 'United States' },
  { iata: 'DEN', name: 'Denver International Airport', city: 'Denver', country: 'United States' },
  { iata: 'PHX', name: 'Phoenix Sky Harbor International Airport', city: 'Phoenix', country: 'United States' },
  { iata: 'CLT', name: 'Charlotte Douglas International Airport', city: 'Charlotte', country: 'United States' },
  { iata: 'MSP', name: 'Minneapolis-Saint Paul International Airport', city: 'Minneapolis', country: 'United States' },
  { iata: 'DTW', name: 'Detroit Metropolitan Wayne County Airport', city: 'Detroit', country: 'United States' },
  { iata: 'PHL', name: 'Philadelphia International Airport', city: 'Philadelphia', country: 'United States' },
  { iata: 'SAN', name: 'San Diego International Airport', city: 'San Diego', country: 'United States' },
  { iata: 'AUS', name: 'Austin-Bergstrom International Airport', city: 'Austin', country: 'United States' },
  { iata: 'HNL', name: 'Daniel K. Inouye International Airport', city: 'Honolulu', country: 'United States' },
  { iata: 'OGG', name: 'Kahului Airport', city: 'Maui', country: 'United States' },
  { iata: 'YYZ', name: 'Toronto Pearson International Airport', city: 'Toronto', country: 'Canada' },
  { iata: 'YVR', name: 'Vancouver International Airport', city: 'Vancouver', country: 'Canada' },
  { iata: 'YUL', name: 'Montreal-Trudeau International Airport', city: 'Montreal', country: 'Canada' },
  { iata: 'YYC', name: 'Calgary International Airport', city: 'Calgary', country: 'Canada' },
  { iata: 'MEX', name: 'Mexico City International Airport', city: 'Mexico City', country: 'Mexico' },
  { iata: 'CUN', name: 'Cancun International Airport', city: 'Cancun', country: 'Mexico' },
  { iata: 'SJD', name: 'Los Cabos International Airport', city: 'San Jose del Cabo', country: 'Mexico' },
  { iata: 'LHR', name: 'Heathrow Airport', city: 'London', country: 'United Kingdom' },
  { iata: 'LGW', name: 'Gatwick Airport', city: 'London', country: 'United Kingdom' },
  { iata: 'EDI', name: 'Edinburgh Airport', city: 'Edinburgh', country: 'United Kingdom' },
  { iata: 'MAN', name: 'Manchester Airport', city: 'Manchester', country: 'United Kingdom' },
  { iata: 'DUB', name: 'Dublin Airport', city: 'Dublin', country: 'Ireland' },
  { iata: 'CDG', name: 'Charles de Gaulle Airport', city: 'Paris', country: 'France' },
  { iata: 'ORY', name: 'Orly Airport', city: 'Paris', country: 'France' },
  { iata: 'NCE', name: 'Nice Cote d Azur Airport', city: 'Nice', country: 'France' },
  { iata: 'AMS', name: 'Amsterdam Airport Schiphol', city: 'Amsterdam', country: 'Netherlands' },
  { iata: 'FRA', name: 'Frankfurt Airport', city: 'Frankfurt', country: 'Germany' },
  { iata: 'MUC', name: 'Munich Airport', city: 'Munich', country: 'Germany' },
  { iata: 'BER', name: 'Berlin Brandenburg Airport', city: 'Berlin', country: 'Germany' },
  { iata: 'ZRH', name: 'Zurich Airport', city: 'Zurich', country: 'Switzerland' },
  { iata: 'GVA', name: 'Geneva Airport', city: 'Geneva', country: 'Switzerland' },
  { iata: 'MAD', name: 'Adolfo Suarez Madrid-Barajas Airport', city: 'Madrid', country: 'Spain' },
  { iata: 'BCN', name: 'Josep Tarradellas Barcelona-El Prat Airport', city: 'Barcelona', country: 'Spain' },
  { iata: 'LIS', name: 'Humberto Delgado Airport', city: 'Lisbon', country: 'Portugal' },
  { iata: 'FCO', name: 'Leonardo da Vinci-Fiumicino Airport', city: 'Rome', country: 'Italy' },
  { iata: 'MXP', name: 'Milan Malpensa Airport', city: 'Milan', country: 'Italy' },
  { iata: 'VCE', name: 'Venice Marco Polo Airport', city: 'Venice', country: 'Italy' },
  { iata: 'ATH', name: 'Athens International Airport', city: 'Athens', country: 'Greece' },
  { iata: 'VIE', name: 'Vienna International Airport', city: 'Vienna', country: 'Austria' },
  { iata: 'CPH', name: 'Copenhagen Airport', city: 'Copenhagen', country: 'Denmark' },
  { iata: 'ARN', name: 'Stockholm Arlanda Airport', city: 'Stockholm', country: 'Sweden' },
  { iata: 'HEL', name: 'Helsinki-Vantaa Airport', city: 'Helsinki', country: 'Finland' },
  { iata: 'BRU', name: 'Brussels Airport', city: 'Brussels', country: 'Belgium' },
  { iata: 'WAW', name: 'Warsaw Chopin Airport', city: 'Warsaw', country: 'Poland' },
  { iata: 'IST', name: 'Istanbul Airport', city: 'Istanbul', country: 'Turkey' },
  { iata: 'DXB', name: 'Dubai International Airport', city: 'Dubai', country: 'United Arab Emirates' },
  { iata: 'DOH', name: 'Hamad International Airport', city: 'Doha', country: 'Qatar' },
  { iata: 'AUH', name: 'Zayed International Airport', city: 'Abu Dhabi', country: 'United Arab Emirates' },
  { iata: 'HND', name: 'Haneda Airport', city: 'Tokyo', country: 'Japan' },
  { iata: 'NRT', name: 'Narita International Airport', city: 'Tokyo', country: 'Japan' },
  { iata: 'KIX', name: 'Kansai International Airport', city: 'Osaka', country: 'Japan' },
  { iata: 'ICN', name: 'Incheon International Airport', city: 'Seoul', country: 'South Korea' },
  { iata: 'SIN', name: 'Singapore Changi Airport', city: 'Singapore', country: 'Singapore' },
  { iata: 'HKG', name: 'Hong Kong International Airport', city: 'Hong Kong', country: 'Hong Kong' },
  { iata: 'TPE', name: 'Taiwan Taoyuan International Airport', city: 'Taipei', country: 'Taiwan' },
  { iata: 'BKK', name: 'Suvarnabhumi Airport', city: 'Bangkok', country: 'Thailand' },
  { iata: 'DEL', name: 'Indira Gandhi International Airport', city: 'New Delhi', country: 'India' },
  { iata: 'BOM', name: 'Chhatrapati Shivaji Maharaj International Airport', city: 'Mumbai', country: 'India' },
  { iata: 'SYD', name: 'Sydney Kingsford Smith Airport', city: 'Sydney', country: 'Australia' },
  { iata: 'MEL', name: 'Melbourne Airport', city: 'Melbourne', country: 'Australia' },
  { iata: 'AKL', name: 'Auckland Airport', city: 'Auckland', country: 'New Zealand' },
  { iata: 'GRU', name: 'Sao Paulo/Guarulhos International Airport', city: 'Sao Paulo', country: 'Brazil' },
  { iata: 'EZE', name: 'Ministro Pistarini International Airport', city: 'Buenos Aires', country: 'Argentina' },
  { iata: 'SCL', name: 'Arturo Merino Benitez International Airport', city: 'Santiago', country: 'Chile' },
  { iata: 'BOG', name: 'El Dorado International Airport', city: 'Bogota', country: 'Colombia' },
  { iata: 'LIM', name: 'Jorge Chavez International Airport', city: 'Lima', country: 'Peru' },
  { iata: 'MBJ', name: 'Sangster International Airport', city: 'Montego Bay', country: 'Jamaica' },
  { iata: 'PUJ', name: 'Punta Cana International Airport', city: 'Punta Cana', country: 'Dominican Republic' },
  { iata: 'NAS', name: 'Lynden Pindling International Airport', city: 'Nassau', country: 'Bahamas' },
  { iata: 'AUA', name: 'Queen Beatrix International Airport', city: 'Oranjestad', country: 'Aruba' },
  { iata: 'SJU', name: 'Luis Munoz Marin International Airport', city: 'San Juan', country: 'Puerto Rico' },
  { iata: 'JNB', name: 'O. R. Tambo International Airport', city: 'Johannesburg', country: 'South Africa' },
  { iata: 'CPT', name: 'Cape Town International Airport', city: 'Cape Town', country: 'South Africa' },
  { iata: 'CAI', name: 'Cairo International Airport', city: 'Cairo', country: 'Egypt' }
];

var FALLBACK_TRANSFER_MATRIX = {
  chaseus: [
    { mileage_program: 'aeroplan', friendly_name: 'Air Canada Aeroplan', base_ratio: 1 },
    { mileage_program: 'flyingblue', friendly_name: 'Air France/KLM Flying Blue', base_ratio: 1 },
    { mileage_program: 'british', friendly_name: 'British Airways Club', base_ratio: 1 },
    { mileage_program: 'emirates', friendly_name: 'Emirates Skywards', base_ratio: 1 },
    { mileage_program: 'iberia', friendly_name: 'Iberia Plus', base_ratio: 1 },
    { mileage_program: 'jetblue', friendly_name: 'JetBlue TrueBlue', base_ratio: 1 },
    { mileage_program: 'singapore', friendly_name: 'Singapore Airlines KrisFlyer', base_ratio: 1 },
    { mileage_program: 'united', friendly_name: 'United MileagePlus', base_ratio: 1 },
    { mileage_program: 'virginatlantic', friendly_name: 'Virgin Atlantic Flying Club', base_ratio: 1 }
  ],
  amexus: [
    { mileage_program: 'aeromexico', friendly_name: 'Aeromexico Rewards', base_ratio: 1.6 },
    { mileage_program: 'aeroplan', friendly_name: 'Air Canada Aeroplan', base_ratio: 1 },
    { mileage_program: 'flyingblue', friendly_name: 'Air France/KLM Flying Blue', base_ratio: 1 },
    { mileage_program: 'lifemiles', friendly_name: 'Avianca LifeMiles', base_ratio: 1 },
    { mileage_program: 'british', friendly_name: 'British Airways Club', base_ratio: 1 },
    { mileage_program: 'asiamiles', friendly_name: 'Cathay Pacific Asia Miles', base_ratio: 1 },
    { mileage_program: 'delta', friendly_name: 'Delta SkyMiles', base_ratio: 1 },
    { mileage_program: 'emirates', friendly_name: 'Emirates Skywards', base_ratio: 1 },
    { mileage_program: 'etihad', friendly_name: 'Etihad Guest', base_ratio: 1 },
    { mileage_program: 'iberia', friendly_name: 'Iberia Plus', base_ratio: 1 },
    { mileage_program: 'jetblue', friendly_name: 'JetBlue TrueBlue', base_ratio: 0.8 },
    { mileage_program: 'qantas', friendly_name: 'Qantas Frequent Flyer', base_ratio: 1 },
    { mileage_program: 'qatar', friendly_name: 'Qatar Airways Privilege Club', base_ratio: 1 },
    { mileage_program: 'singapore', friendly_name: 'Singapore Airlines KrisFlyer', base_ratio: 1 },
    { mileage_program: 'virginatlantic', friendly_name: 'Virgin Atlantic Flying Club', base_ratio: 1 }
  ],
  capitalone: [
    { mileage_program: 'aeromexico', friendly_name: 'Aeromexico Rewards', base_ratio: 1 },
    { mileage_program: 'aeroplan', friendly_name: 'Air Canada Aeroplan', base_ratio: 1 },
    { mileage_program: 'flyingblue', friendly_name: 'Air France/KLM Flying Blue', base_ratio: 1 },
    { mileage_program: 'lifemiles', friendly_name: 'Avianca LifeMiles', base_ratio: 1 },
    { mileage_program: 'british', friendly_name: 'British Airways Club', base_ratio: 1 },
    { mileage_program: 'asiamiles', friendly_name: 'Cathay Pacific Asia Miles', base_ratio: 1 },
    { mileage_program: 'emirates', friendly_name: 'Emirates Skywards', base_ratio: 1 },
    { mileage_program: 'etihad', friendly_name: 'Etihad Guest', base_ratio: 1 },
    { mileage_program: 'eva', friendly_name: 'EVA Air Infinity MileageLands', base_ratio: 0.75 },
    { mileage_program: 'finnair', friendly_name: 'Finnair Plus', base_ratio: 1 },
    { mileage_program: 'jetblue', friendly_name: 'JetBlue TrueBlue', base_ratio: 0.6 },
    { mileage_program: 'qantas', friendly_name: 'Qantas Frequent Flyer', base_ratio: 1 },
    { mileage_program: 'qatar', friendly_name: 'Qatar Airways Privilege Club', base_ratio: 1 },
    { mileage_program: 'singapore', friendly_name: 'Singapore Airlines KrisFlyer', base_ratio: 1 },
    { mileage_program: 'turkish', friendly_name: 'Turkish Airlines Miles&Smiles', base_ratio: 1 },
    { mileage_program: 'virginatlantic', friendly_name: 'Virgin Atlantic Flying Club', base_ratio: 1 }
  ],
  citius: [
    { mileage_program: 'aeromexico', friendly_name: 'Aeromexico Rewards', base_ratio: 1 },
    { mileage_program: 'flyingblue', friendly_name: 'Air France/KLM Flying Blue', base_ratio: 1 },
    { mileage_program: 'american', friendly_name: 'American Airlines AAdvantage', base_ratio: 1 },
    { mileage_program: 'lifemiles', friendly_name: 'Avianca LifeMiles', base_ratio: 1 },
    { mileage_program: 'asiamiles', friendly_name: 'Cathay Pacific Asia Miles', base_ratio: 1 },
    { mileage_program: 'emirates', friendly_name: 'Emirates Skywards', base_ratio: 0.8 },
    { mileage_program: 'etihad', friendly_name: 'Etihad Guest', base_ratio: 1 },
    { mileage_program: 'eva', friendly_name: 'EVA Air Infinity MileageLands', base_ratio: 1 },
    { mileage_program: 'jetblue', friendly_name: 'JetBlue TrueBlue', base_ratio: 1 },
    { mileage_program: 'qantas', friendly_name: 'Qantas Frequent Flyer', base_ratio: 1 },
    { mileage_program: 'qatar', friendly_name: 'Qatar Airways Privilege Club', base_ratio: 1 },
    { mileage_program: 'singapore', friendly_name: 'Singapore Airlines KrisFlyer', base_ratio: 1 },
    { mileage_program: 'turkish', friendly_name: 'Turkish Airlines Miles&Smiles', base_ratio: 1 },
    { mileage_program: 'virginatlantic', friendly_name: 'Virgin Atlantic Flying Club', base_ratio: 1 }
  ],
  bilt: [
    { mileage_program: 'aeroplan', friendly_name: 'Air Canada Aeroplan', base_ratio: 1 },
    { mileage_program: 'flyingblue', friendly_name: 'Air France/KLM Flying Blue', base_ratio: 1 },
    { mileage_program: 'alaska', friendly_name: 'Alaska Airlines Mileage Plan', base_ratio: 1 },
    { mileage_program: 'lifemiles', friendly_name: 'Avianca LifeMiles', base_ratio: 1 },
    { mileage_program: 'british', friendly_name: 'British Airways Club', base_ratio: 1 },
    { mileage_program: 'asiamiles', friendly_name: 'Cathay Pacific Asia Miles', base_ratio: 1 },
    { mileage_program: 'emirates', friendly_name: 'Emirates Skywards', base_ratio: 1 },
    { mileage_program: 'iberia', friendly_name: 'Iberia Plus', base_ratio: 1 },
    { mileage_program: 'jal', friendly_name: 'Japan Airlines Mileage Bank', base_ratio: 1 },
    { mileage_program: 'turkish', friendly_name: 'Turkish Airlines Miles&Smiles', base_ratio: 1 },
    { mileage_program: 'united', friendly_name: 'United MileagePlus', base_ratio: 1 },
    { mileage_program: 'virginatlantic', friendly_name: 'Virgin Atlantic Flying Club', base_ratio: 1 }
  ],
  wellsfargo: [
    { mileage_program: 'flyingblue', friendly_name: 'Air France/KLM Flying Blue', base_ratio: 1 },
    { mileage_program: 'lifemiles', friendly_name: 'Avianca LifeMiles', base_ratio: 1 },
    { mileage_program: 'british', friendly_name: 'British Airways Club', base_ratio: 1 },
    { mileage_program: 'iberia', friendly_name: 'Iberia Plus', base_ratio: 1 },
    { mileage_program: 'virginatlantic', friendly_name: 'Virgin Atlantic Flying Club', base_ratio: 1 }
  ]
};

/**
 * Constructs a deep-link to search/book an award flight on the airline's official portal.
 */
function buildAirlineBookingUrl(programId, origin, destination, dateStr, cabin, seats) {
  var orig = encodeURIComponent((origin || '').toUpperCase());
  var dest = encodeURIComponent((destination || '').toUpperCase());
  var dt = encodeURIComponent((dateStr || '').slice(0, 10));
  var pax = seats && seats > 0 ? seats : 1;
  var cab = (cabin || '').toLowerCase();

  if (programId === 'united') {
    return 'https://www.united.com/en/us/fsr/choose-flights?f=' + orig + '&t=' + dest + '&d=' + dt + '&tt=1&at=1&px=' + pax + '&taxng=1&newHP=True&clm=7';
  }
  if (programId === 'aeroplan') {
    return 'https://www.aircanada.com/aeroplan/redeem/availability/outbound?org0=' + orig + '&dest0=' + dest + '&departureDate0=' + dt + '&ADT=' + pax + '&YTH=0&CHD=0&INF=0&INS=0&lang=en-US&tripType=O';
  }
  if (programId === 'american') {
    return 'https://www.aa.com/booking/search?locale=en_US&pax=' + pax + '&adult=' + pax + '&type=OneWay&searchType=Award&slices=%5B%7B%22orig%22:%22' + orig + '%22,%22dest%22:%22' + dest + '%22,%22date%22:%22' + dt + '%22%7D%5D';
  }
  if (programId === 'alaska') {
    return 'https://www.alaskaair.com/search/results?O=' + orig + '&D=' + dest + '&OD=' + dt + '&A=' + pax + '&RT=false&ShoppingMethod=onlineaward';
  }
  if (programId === 'delta') {
    return 'https://www.delta.com/flight-search/search?action=findFlights&tripType=ONE_WAY&originCity=' + orig + '&destinationCity=' + dest + '&departureDate=' + dt + '&paxCount=' + pax + '&awardTravel=true';
  }
  if (programId === 'virginatlantic') {
    return 'https://www.virginatlantic.com/flight-search/search?action=findFlights&tripType=ONE_WAY&originCity=' + orig + '&destinationCity=' + dest + '&departureDate=' + dt + '&paxCount=' + pax + '&awardTravel=true';
  }
  if (programId === 'jetblue') {
    return 'https://www.jetblue.com/booking/flights?from=' + orig + '&to=' + dest + '&depart=' + dt + '&isMultiCity=false&noOfRoute=1&adults=' + pax + '&usePoints=true';
  }
  if (programId === 'lifemiles') {
    return 'https://www.lifemiles.com/fly/find?origin=' + orig + '&destination=' + dest + '&departureDate=' + dt + '&adults=' + pax;
  }
  if (programId === 'flyingblue') {
    return 'https://wwws.airfrance.us/search/offers?pax=' + pax + ':0:0:0:0:0:0:0&cabinClass=' + (cab === 'business' ? 'BUSINESS' : (cab === 'premium' ? 'PREMIUM' : 'ECONOMY')) + '&activeConnection=0&connections=' + orig + ':A>' + dest + ':A-' + dt.replace(/-/g, '') + '&bookingFlow=REWARD';
  }
  if (programId === 'british') {
    return 'https://www.britishairways.com/travel/redeem/execclub/_gf/en_us?eId=106019&from=' + orig + '&to=' + dest + '&depDate=' + dt + '&adults=' + pax;
  }
  if (programId === 'qatar') {
    return 'https://www.qatarairways.com/en-us/Privilege-Club/redeem-avios.html?from=' + orig + '&to=' + dest + '&departDate=' + dt;
  }
  if (programId === 'iberia') {
    return 'https://www.iberia.com/us/iberiaplus/use-avios/?origin=' + orig + '&destination=' + dest + '&departureDate=' + dt;
  }
  if (programId === 'singapore') {
    return 'https://www.singaporeair.com/en_UK/us/ppsclub-krisflyer/use-miles/redeem-miles/award-flights/?from=' + orig + '&to=' + dest;
  }
  if (programId === 'asiamiles') {
    return 'https://www.cathaypacific.com/cx/en_US/book-a-trip/redeem-flights/redeem-flight-awards.html?origin=' + orig + '&destination=' + dest;
  }
  if (programId === 'turkish') {
    return 'https://www.turkishairlines.com/en-int/miles-and-smiles/awards/?origin=' + orig + '&destination=' + dest;
  }
  if (programId === 'emirates') {
    return 'https://www.emirates.com/us/english/skywards/spending-miles/classic-rewards/?origin=' + orig + '&destination=' + dest;
  }
  if (programId === 'qantas') {
    return 'https://www.qantas.com/us/en/book-a-trip/flights.html?departureAirportCode=' + orig + '&arrivalAirportCode=' + dest + '&usePoints=true';
  }
  if (programId === 'jal') {
    return 'https://www.jal.co.jp/jp/en/jalmile/use/jal/';
  }

  var prog = AIRLINE_PROGRAMS[programId];
  return prog && prog.bookingHomeUrl ? prog.bookingHomeUrl : 'https://seats.aero';
}

/**
 * Generates free live web search links (Google Flights + free award search portals)
 * for instant cash price comparison and live calendar checks 61-365 days out.
 */
function buildFreeWebSearchLinks(origin, destination, startDate, endDate, cabin, seats) {
  var orig = (origin || 'JFK').toUpperCase();
  var dest = (destination || 'LHR').toUpperCase();
  var dt = (startDate || '').slice(0, 10);
  var cab = (cabin || '').toLowerCase();
  var cabinPhrase = '';
  if (cab === 'business') cabinPhrase = ' business class';
  else if (cab === 'first') cabinPhrase = ' first class';
  else if (cab === 'premium') cabinPhrase = ' premium economy';

  var gfQuery = 'Flights from ' + orig + ' to ' + dest + (dt ? (' on ' + dt) : '') + ' oneway' + cabinPhrase;
  return [
    {
      id: 'google_flights',
      label: 'Google Flights (Cash Fare & CPP)',
      url: 'https://www.google.com/travel/flights?q=' + encodeURIComponent(gfQuery),
      kind: 'cash'
    },
    {
      id: 'pointsyeah',
      label: 'PointsYeah Free Live Search',
      url: 'https://www.pointsyeah.com/',
      kind: 'award'
    },
    {
      id: 'awardtool',
      label: 'AwardTool Free Live Search',
      url: 'https://www.awardtool.com/flight',
      kind: 'award'
    },
    {
      id: 'roame',
      label: 'Roame.travel Live Search',
      url: 'https://roame.travel/',
      kind: 'award'
    }
  ];
}

function getMetaCodeMap() {
  var map = {};
  for (var i = 0; i < META_CODES.length; i++) {
    map[META_CODES[i].code] = META_CODES[i];
  }
  return map;
}

module.exports = {
  AIRLINE_PROGRAMS: AIRLINE_PROGRAMS,
  CARD_PROGRAMS: CARD_PROGRAMS,
  META_CODES: META_CODES,
  POPULAR_AIRPORTS: POPULAR_AIRPORTS,
  FALLBACK_TRANSFER_MATRIX: FALLBACK_TRANSFER_MATRIX,
  buildAirlineBookingUrl: buildAirlineBookingUrl,
  buildFreeWebSearchLinks: buildFreeWebSearchLinks,
  getMetaCodeMap: getMetaCodeMap
};
