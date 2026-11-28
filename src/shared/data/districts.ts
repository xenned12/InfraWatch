import { DistrictOffice } from '../types';

export const DPWH_DISTRICTS: DistrictOffice[] = [
  // REGION III — CENTRAL LUZON
  {
    id: 'R3-ZAM-2',
    regionId: 'R3',
    region: 'Region III — Central Luzon',
    name: 'Zambales 2nd District Engineering Office (Iba)',
    shortName: 'Zambales 2nd DEO (Iba)',
    hq: 'Palanginan, Iba, Zambales',
    code: 'R3-Z2',
    lat: 15.3274,
    lng: 119.9781,
    municipalities: ['Iba', 'Botolan', 'Cabangan', 'Candelaria', 'Masinloc', 'Palauig', 'Santa Cruz']
  },
  {
    id: 'R3-ZAM-1',
    regionId: 'R3',
    region: 'Region III — Central Luzon',
    name: 'Zambales 1st District Engineering Office (Castillejos)',
    shortName: 'Zambales 1st DEO (Castillejos)',
    hq: 'Balaybay, Castillejos, Zambales',
    code: 'R3-Z1',
    lat: 14.9312,
    lng: 120.1995,
    municipalities: ['Castillejos', 'San Antonio', 'San Felipe', 'San Marcelino', 'San Narciso', 'Subic', 'Olongapo City']
  },
  {
    id: 'R3-PAM-1',
    regionId: 'R3',
    region: 'Region III — Central Luzon',
    name: 'Pampanga 1st District Engineering Office (San Fernando)',
    shortName: 'Pampanga 1st DEO',
    hq: 'Sindalan, City of San Fernando, Pampanga',
    code: 'R3-P1',
    lat: 15.0343,
    lng: 120.6844,
    municipalities: ['City of San Fernando', 'Angeles City', 'Mexico', 'Arayat', 'Magalang', 'San Fernando']
  },
  {
    id: 'R3-BAT-2',
    regionId: 'R3',
    region: 'Region III — Central Luzon',
    name: 'Bataan 2nd District Engineering Office (Balanga)',
    shortName: 'Bataan 2nd DEO',
    hq: 'Vicarville Subd., Balanga City, Bataan',
    code: 'R3-B2',
    lat: 14.676,
    lng: 120.5363,
    municipalities: ['Balanga City', 'Pilar', 'Orion', 'Limay', 'Mariveles', 'Bagac']
  },
  {
    id: 'R3-BUL-1',
    regionId: 'R3',
    region: 'Region III — Central Luzon',
    name: 'Bulacan 1st District Engineering Office (Malolos)',
    shortName: 'Bulacan 1st DEO',
    hq: 'Tikay, City of Malolos, Bulacan',
    code: 'R3-BU1',
    lat: 14.8433,
    lng: 120.8114,
    municipalities: ['City of Malolos', 'Malolos', 'Calumpit', 'Hagonoy', 'Plaridel', 'Pulilan']
  },
  {
    id: 'R3-NUE-2',
    regionId: 'R3',
    region: 'Region III — Central Luzon',
    name: 'Nueva Ecija 2nd District Engineering Office (Cabanatuan)',
    shortName: 'Nueva Ecija 2nd DEO',
    hq: 'San Isidro, Cabanatuan City, Nueva Ecija',
    code: 'R3-N2',
    lat: 15.4865,
    lng: 120.9734,
    municipalities: ['Cabanatuan City', 'San Jose City', 'Gapan City', 'Santa Rosa']
  },
  {
    id: 'R3-TAR-1',
    regionId: 'R3',
    region: 'Region III — Central Luzon',
    name: 'Tarlac 1st District Engineering Office (Tarlac City)',
    shortName: 'Tarlac 1st DEO',
    hq: 'Parsolingan, Gerona, Tarlac',
    code: 'R3-T1',
    lat: 15.4755,
    lng: 120.5963,
    municipalities: ['Tarlac City', 'Gerona', 'Paniqui', 'Camiling', 'Moncada']
  },

  // NCR — NATIONAL CAPITAL REGION
  {
    id: 'NCR-QC-1',
    regionId: 'NCR',
    region: 'NCR — National Capital Region',
    name: 'Quezon City 1st District Engineering Office',
    shortName: 'Quezon City 1st DEO',
    hq: 'Sta. Catalina St., Brgy. Holy Spirit, Quezon City',
    code: 'NCR-QC1',
    lat: 14.676,
    lng: 121.0437,
    municipalities: ['Quezon City', 'Novaliches', 'Fairview', 'Commonwealth', 'Diliman']
  },
  {
    id: 'NCR-MNL-N',
    regionId: 'NCR',
    region: 'NCR — National Capital Region',
    name: 'North Manila District Engineering Office',
    shortName: 'North Manila DEO',
    hq: 'Nagtahan, Sta. Mesa, Manila',
    code: 'NCR-MNL',
    lat: 14.5995,
    lng: 120.9842,
    municipalities: ['Manila', 'Tondo', 'Binondo', 'Sampaloc', 'Sta. Cruz Manila']
  },
  {
    id: 'NCR-MM-1',
    regionId: 'NCR',
    region: 'NCR — National Capital Region',
    name: 'Metro Manila 1st District Engineering Office (Pasig/Taguig)',
    shortName: 'Metro Manila 1st DEO',
    hq: 'West Bank Road, Manggahan Floodway, Pasig City',
    code: 'NCR-MM1',
    lat: 14.5764,
    lng: 121.0851,
    municipalities: ['Pasig City', 'Taguig City', 'Mandaluyong City', 'San Juan City', 'Pateros']
  },

  // CAR — CORDILLERA ADMINISTRATIVE REGION
  {
    id: 'CAR-BAG',
    regionId: 'CAR',
    region: 'CAR — Cordillera Administrative Region',
    name: 'Baguio City District Engineering Office',
    shortName: 'Baguio City DEO',
    hq: 'Engineer’s Hill, Baguio City, Benguet',
    code: 'CAR-BAG',
    lat: 16.4023,
    lng: 120.596,
    municipalities: ['Baguio City', 'Baguio', 'La Trinidad', 'Itogon', 'Tuba']
  },
  {
    id: 'CAR-KLA',
    regionId: 'CAR',
    region: 'CAR — Cordillera Administrative Region',
    name: 'Lower Kalinga District Engineering Office (Tabuk)',
    shortName: 'Lower Kalinga DEO',
    hq: 'Bulanao, Tabuk City, Kalinga',
    code: 'CAR-KLA',
    lat: 17.4485,
    lng: 121.4443,
    municipalities: ['Tabuk City', 'Pinukpuk', 'Rizal Kalinga']
  },

  // REGION I — ILOCOS REGION
  {
    id: 'R1-ILN-1',
    regionId: 'R1',
    region: 'Region I — Ilocos Region',
    name: 'Ilocos Norte 1st District Engineering Office (Laoag)',
    shortName: 'Ilocos Norte 1st DEO',
    hq: 'Airport Avenue, Brgy. Cavit, Laoag City',
    code: 'R1-IN1',
    lat: 18.196,
    lng: 120.5927,
    municipalities: ['Laoag City', 'Bacarra', 'Pasuquin', 'Burgos', 'Bangui', 'Pagudpud']
  },
  {
    id: 'R1-PAN-2',
    regionId: 'R1',
    region: 'Region I — Ilocos Region',
    name: 'Pangasinan 2nd District Engineering Office (Lingayen)',
    shortName: 'Pangasinan 2nd DEO',
    hq: 'Alvear St., Lingayen, Pangasinan',
    code: 'R1-PG2',
    lat: 16.0217,
    lng: 120.2319,
    municipalities: ['Lingayen', 'Dagupan City', 'Binmaley', 'Bugallon', 'Mangaldan']
  },

  // REGION II — CAGAYAN VALLEY
  {
    id: 'R2-CAG-3',
    regionId: 'R2',
    region: 'Region II — Cagayan Valley',
    name: 'Cagayan 3rd District Engineering Office (Tuguegarao)',
    shortName: 'Cagayan 3rd DEO',
    hq: 'Nursery Compound, Tuguegarao City, Cagayan',
    code: 'R2-CG3',
    lat: 17.6132,
    lng: 121.727,
    municipalities: ['Tuguegarao City', 'Peñablanca', 'Solana', 'Enrile', 'Iguig']
  },
  {
    id: 'R2-ISA-1',
    regionId: 'R2',
    region: 'Region II — Cagayan Valley',
    name: 'Isabela 1st District Engineering Office (Ilagan)',
    shortName: 'Isabela 1st DEO',
    hq: 'Osmeña, City of Ilagan, Isabela',
    code: 'R2-IS1',
    lat: 17.1485,
    lng: 121.8892,
    municipalities: ['City of Ilagan', 'Tumauini', 'Cabagan', 'Santa Maria Isabela']
  },

  // REGION IV-A — CALABARZON
  {
    id: 'R4A-BAT-2',
    regionId: 'R4A',
    region: 'Region IV-A — CALABARZON',
    name: 'Batangas 2nd District Engineering Office (Batangas City)',
    shortName: 'Batangas 2nd DEO',
    hq: 'Kumintang Ilaya, Batangas City, Batangas',
    code: 'R4A-BT2',
    lat: 13.7565,
    lng: 121.0583,
    municipalities: ['Batangas City', 'Bauan', 'San Pascual', 'Mabini', 'Lobo']
  },
  {
    id: 'R4A-CAV-1',
    regionId: 'R4A',
    region: 'Region IV-A — CALABARZON',
    name: 'Cavite 1st District Engineering Office (Trece Martires)',
    shortName: 'Cavite 1st DEO',
    hq: 'Brgy. De Ocampo, Trece Martires City, Cavite',
    code: 'R4A-CV1',
    lat: 14.282,
    lng: 120.8675,
    municipalities: ['Trece Martires City', 'Cavite City', 'Noveleta', 'Rosario', 'Tanza', 'General Trias']
  },
  {
    id: 'R4A-LAG-2',
    regionId: 'R4A',
    region: 'Region IV-A — CALABARZON',
    name: 'Laguna 2nd District Engineering Office (Los Baños)',
    shortName: 'Laguna 2nd DEO',
    hq: 'Brgy. Bambang, Los Baños, Laguna',
    code: 'R4A-LG2',
    lat: 14.1703,
    lng: 121.2436,
    municipalities: ['Los Baños', 'Calamba City', 'Cabuyao City', 'Bay', 'Biñan City']
  },

  // REGION IV-B — MIMAROPA
  {
    id: 'R4B-PAL-3',
    regionId: 'R4B',
    region: 'Region IV-B — MIMAROPA',
    name: 'Palawan 3rd District Engineering Office (Puerto Princesa)',
    shortName: 'Palawan 3rd DEO',
    hq: 'Puerto Princesa City, Palawan',
    code: 'R4B-PL3',
    lat: 9.7392,
    lng: 118.7353,
    municipalities: ['Puerto Princesa City', 'Aborlan']
  },
  {
    id: 'R4B-ORM',
    regionId: 'R4B',
    region: 'Region IV-B — MIMAROPA',
    name: 'Mindoro Oriental District Engineering Office (Calapan)',
    shortName: 'Mindoro Oriental DEO',
    hq: 'Masipit, Calapan City, Oriental Mindoro',
    code: 'R4B-OM1',
    lat: 13.4117,
    lng: 121.1803,
    municipalities: ['Calapan City', 'Puerto Galera', 'Naujan', 'Victoria']
  },

  // REGION V — BICOL REGION
  {
    id: 'R5-ALB-2',
    regionId: 'R5',
    region: 'Region V — Bicol Region',
    name: 'Albay 2nd District Engineering Office (Legazpi)',
    shortName: 'Albay 2nd DEO',
    hq: 'Airport Site, Legazpi City, Albay',
    code: 'R5-AL2',
    lat: 13.1391,
    lng: 123.7438,
    municipalities: ['Legazpi City', 'Daraga', 'Camalig', 'Manito', 'Rapu-Rapu']
  },
  {
    id: 'R5-CAS-3',
    regionId: 'R5',
    region: 'Region V — Bicol Region',
    name: 'Camarines Sur 3rd District Engineering Office (Naga)',
    shortName: 'Camarines Sur 3rd DEO',
    hq: 'Baras, Canaman, Camarines Sur',
    code: 'R5-CS3',
    lat: 13.6218,
    lng: 123.1948,
    municipalities: ['Naga City', 'Canaman', 'Camaligan', 'Magarao', 'Pili']
  },

  // REGION VI — WESTERN VISAYAS
  {
    id: 'R6-ILO-C',
    regionId: 'R6',
    region: 'Region VI — Western Visayas',
    name: 'Iloilo City District Engineering Office',
    shortName: 'Iloilo City DEO',
    hq: 'Fort San Pedro Road, Iloilo City',
    code: 'R6-ILC',
    lat: 10.7202,
    lng: 122.5621,
    municipalities: ['Iloilo City', 'Jaro', 'Mandurriao', 'Molo', 'La Paz Iloilo']
  },
  {
    id: 'R6-NEG-C',
    regionId: 'R6',
    region: 'Region VI — Western Visayas',
    name: 'Bacolod City District Engineering Office',
    shortName: 'Bacolod City DEO',
    hq: 'Zardonyx St., Brgy. Taculing, Bacolod City',
    code: 'R6-BCD',
    lat: 10.6765,
    lng: 122.9509,
    municipalities: ['Bacolod City', 'Talisay City Negros', 'Silay City']
  },

  // REGION VII — CENTRAL VISAYAS
  {
    id: 'R7-CEB-C',
    regionId: 'R7',
    region: 'Region VII — Central Visayas',
    name: 'Cebu City District Engineering Office',
    shortName: 'Cebu City DEO',
    hq: 'V. Sotto St., Pier 3 Area, Cebu City',
    code: 'R7-CEB',
    lat: 10.3157,
    lng: 123.8854,
    municipalities: ['Cebu City', 'Mandaue City', 'Lapu-Lapu City', 'Talisay City Cebu']
  },
  {
    id: 'R7-BOH-1',
    regionId: 'R7',
    region: 'Region VII — Central Visayas',
    name: 'Bohol 1st District Engineering Office (Tagbilaran)',
    shortName: 'Bohol 1st DEO',
    hq: 'Dao District, Tagbilaran City, Bohol',
    code: 'R7-BH1',
    lat: 9.65,
    lng: 123.85,
    municipalities: ['Tagbilaran City', 'Panglao', 'Dauis', 'Baclayon']
  },

  // REGION VIII — EASTERN VISAYAS
  {
    id: 'R8-LEY-1',
    regionId: 'R8',
    region: 'Region VIII — Eastern Visayas',
    name: 'Leyte 1st District Engineering Office (Tacloban)',
    shortName: 'Leyte 1st DEO',
    hq: 'Pawing, Palo, Leyte',
    code: 'R8-LY1',
    lat: 11.2543,
    lng: 125.0045,
    municipalities: ['Tacloban City', 'Palo', 'Tanauan', 'Tolosa', 'Santa Fe Leyte']
  },
  {
    id: 'R8-SAM-2',
    regionId: 'R8',
    region: 'Region VIII — Eastern Visayas',
    name: 'Samar 2nd District Engineering Office (Catbalogan)',
    shortName: 'Samar 2nd DEO',
    hq: 'Brgy. Guindapunan, Catbalogan City, Samar',
    code: 'R8-SM2',
    lat: 11.7753,
    lng: 124.8861,
    municipalities: ['Catbalogan City', 'Jiabong', 'Motiong', 'Basey']
  },

  // REGION IX — ZAMBOANGA PENINSULA
  {
    id: 'R9-ZAM-C',
    regionId: 'R9',
    region: 'Region IX — Zamboanga Peninsula',
    name: 'Zamboanga City District Engineering Office',
    shortName: 'Zamboanga City DEO',
    hq: 'MCLL Highway, Divisoria, Zamboanga City',
    code: 'R9-ZMC',
    lat: 6.9214,
    lng: 122.079,
    municipalities: ['Zamboanga City', 'Tetuan', 'Divisoria Zamboanga']
  },
  {
    id: 'R9-ZDN-1',
    regionId: 'R9',
    region: 'Region IX — Zamboanga Peninsula',
    name: 'Zamboanga del Norte 1st DEO (Dipolog)',
    shortName: 'Zamboanga del Norte 1st DEO',
    hq: 'Sta. Isabel, Dipolog City, Zamboanga del Norte',
    code: 'R9-ZN1',
    lat: 8.5872,
    lng: 123.3409,
    municipalities: ['Dipolog City', 'Dapitan City', 'Polanco', 'Katipunan']
  },

  // REGION X — NORTHERN MINDANAO
  {
    id: 'R10-CDO-1',
    regionId: 'R10',
    region: 'Region X — Northern Mindanao',
    name: 'Cagayan de Oro City 1st District Engineering Office',
    shortName: 'Cagayan de Oro 1st DEO',
    hq: '10th-2nd St., Nazareth, Cagayan de Oro City',
    code: 'R10-CDO',
    lat: 8.4542,
    lng: 124.6319,
    municipalities: ['Cagayan de Oro City', 'Cagayan de Oro', 'Opol', 'El Salvador']
  },
  {
    id: 'R10-LDN-2',
    regionId: 'R10',
    region: 'Region X — Northern Mindanao',
    name: 'Iligan City District Engineering Office',
    shortName: 'Iligan City DEO',
    hq: 'Seminary Drive, Del Carmen, Iligan City',
    code: 'R10-ILG',
    lat: 8.228,
    lng: 124.2452,
    municipalities: ['Iligan City', 'Linamon', 'Kauswagan']
  },

  // REGION XI — DAVAO REGION
  {
    id: 'R11-DVO-C',
    regionId: 'R11',
    region: 'Region XI — Davao Region',
    name: 'Davao City District Engineering Office',
    shortName: 'Davao City DEO',
    hq: 'L. Ma. Guerrero St., Davao City',
    code: 'R11-DVO',
    lat: 7.0731,
    lng: 125.6128,
    municipalities: ['Davao City', 'Toril', 'Talomo', 'Buhangin', 'Bunawan']
  },
  {
    id: 'R11-DDN',
    regionId: 'R11',
    region: 'Region XI — Davao Region',
    name: 'Davao del Norte District Engineering Office (Tagum)',
    shortName: 'Davao del Norte DEO',
    hq: 'Km. 48, Canocotan, Tagum City, Davao del Norte',
    code: 'R11-DDN',
    lat: 7.4479,
    lng: 125.8078,
    municipalities: ['Tagum City', 'Panabo City', 'Carmen Davao']
  },

  // REGION XII — SOCCSKSARGEN
  {
    id: 'R12-SOC-2',
    regionId: 'R12',
    region: 'Region XII — SOCCSKSARGEN',
    name: 'South Cotabato 2nd District Engineering Office (Koronadal/GenSan)',
    shortName: 'South Cotabato 2nd DEO',
    hq: 'Alunan Avenue, Koronadal City, South Cotabato',
    code: 'R12-SC2',
    lat: 6.1164,
    lng: 125.1716,
    municipalities: ['General Santos City', 'Koronadal City', 'Polomolok', 'Tupi']
  },

  // REGION XIII — CARAGA
  {
    id: 'R13-BUT-C',
    regionId: 'R13',
    region: 'Region XIII — Caraga',
    name: 'Butuan City District Engineering Office',
    shortName: 'Butuan City DEO',
    hq: 'R. Palma St., Butuan City, Agusan del Norte',
    code: 'R13-BUT',
    lat: 8.9475,
    lng: 125.5406,
    municipalities: ['Butuan City', 'Buenavista Agusan', 'Cabadbaran City']
  },
  {
    id: 'R13-SDN-1',
    regionId: 'R13',
    region: 'Region XIII — Caraga',
    name: 'Surigao del Norte 1st District Engineering Office (Surigao City)',
    shortName: 'Surigao del Norte 1st DEO',
    hq: 'Gov. Jose C. Sering Rd., Surigao City',
    code: 'R13-SN1',
    lat: 9.789,
    lng: 125.495,
    municipalities: ['Surigao City', 'Sison', 'Placer']
  },

  // BARMM — MINISTRY OF PUBLIC WORKS (MPW)
  {
    id: 'BARMM-COT',
    regionId: 'BARMM',
    region: 'BARMM — Ministry of Public Works',
    name: 'MPW Cotabato City / Maguindanao del Norte DEO',
    shortName: 'MPW Cotabato City DEO',
    hq: 'BARMM Compound, Gov. Gutierrez Ave., Cotabato City',
    code: 'BARMM-COT',
    lat: 7.2047,
    lng: 124.231,
    municipalities: ['Cotabato City', 'Datu Odin Sinsuat', 'Sultan Kudarat Maguindanao']
  }
];
