export type ShowcaseListing = {
  id: string;
  property_title: string;
  property_type: string;
  address: string;
  area_sq_meters: number;
  asking_price: number;
  description: string;
  image: string;
  parcel_code: string;
  verified_badge: string;
};

export const PROPERTY_IMAGES = {
  residential: "/images/residential-villa.jpg",
  plot: "/images/green-acres-plot.jpg",
  commercial: "/images/commercial-hub.jpg",
  agricultural: "/images/agricultural-estate.jpg",
} as const;

export function imageForPropertyType(propertyType: string, seed = ""): string {
  const normalized = propertyType.toLowerCase();
  if (normalized.includes("comm") || normalized.includes("office") || normalized.includes("retail")) {
    return PROPERTY_IMAGES.commercial;
  }
  if (normalized.includes("agri") || normalized.includes("farm") || normalized.includes("orchard")) {
    return PROPERTY_IMAGES.agricultural;
  }
  if (normalized.includes("villa") || normalized.includes("house") || normalized.includes("home") || normalized.includes("apartment")) {
    return PROPERTY_IMAGES.residential;
  }
  if (normalized.includes("plot") || normalized.includes("land") || normalized.includes("parcel")) {
    return PROPERTY_IMAGES.plot;
  }
  const pool = [
    PROPERTY_IMAGES.residential,
    PROPERTY_IMAGES.plot,
    PROPERTY_IMAGES.commercial,
    PROPERTY_IMAGES.agricultural,
  ];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length];
}

export const SHOWCASE_MARKETPLACE_LISTINGS: ShowcaseListing[] = [
  {
    id: "demo-listing-1",
    property_title: "Emerald Courtyard Villa — Sector 14",
    property_type: "Residential Villa",
    address: "Plot 24, Emerald Enclave, Baner, Pune, Maharashtra",
    area_sq_meters: 485,
    asking_price: 18500000,
    description:
      "Corner residential villa with clear title history, surveyed GIS polygon boundary, and up-to-date municipal tax clearance.",
    image: PROPERTY_IMAGES.residential,
    parcel_code: "MH-PUN-2026-014",
    verified_badge: "Sample Showcase",
  },
  {
    id: "demo-listing-2",
    property_title: "Green Acres Surveyed Corner Plot",
    property_type: "Residential Plot",
    address: "Survey No. 88/2, Hinjewadi Phase 2 Road, Pune, Maharashtra",
    area_sq_meters: 325.5,
    asking_price: 7400000,
    description:
      "Levelled NA residential parcel with 12-meter paved road frontage, zero boundary overlap, and complete encumbrance record.",
    image: PROPERTY_IMAGES.plot,
    parcel_code: "MH-PUN-2026-088",
    verified_badge: "Sample Showcase",
  },
  {
    id: "demo-listing-3",
    property_title: "Civic Horizon Commercial Plaza",
    property_type: "Commercial Property",
    address: "Tower B, Tech Park Boulevard, Whitefield, Bengaluru",
    area_sq_meters: 1120,
    asking_price: 42000000,
    description:
      "Grade-A commercial floorplate with institutional title verification, fire NOC attachments, and audited transfer readiness.",
    image: PROPERTY_IMAGES.commercial,
    parcel_code: "KA-BLR-2026-309",
    verified_badge: "Sample Showcase",
  },
  {
    id: "demo-listing-4",
    property_title: "Sahyadri Irrigated Orchard Estate",
    property_type: "Agricultural Land",
    address: "Gat No. 412, Mulshi Valley Road, Pune District, Maharashtra",
    area_sq_meters: 6400,
    asking_price: 12800000,
    description:
      "Fertile agricultural tract with drip irrigation lines, GPS-surveyed perimeter, and verified 7/12 extract documentation.",
    image: PROPERTY_IMAGES.agricultural,
    parcel_code: "MH-MUL-2026-412",
    verified_badge: "Sample Showcase",
  },
];

export const PLATFORM_STATS = [
  { label: "Encryption Standard", value: "AES-256-GCM", note: "Client-side privacy before IPFS upload" },
  { label: "Spatial Precision", value: "UTM PostGIS", note: "Zero-overlap parcel geometry checks" },
  { label: "On-Chain Commitments", value: "Ethereum ABI", note: "Opaque hashes only, zero PII on-chain" },
  { label: "Public Verification", value: "QR Capability", note: "Instant tamper-evident title status" },
];

export const FAQS = [
  {
    question: "Are my personal documents or identity stored on the blockchain?",
    answer:
      "No. Personal data and document bytes remain off-chain. Uploaded deeds are encrypted with AES-256-GCM before being stored on IPFS, and the smart contract records only opaque hashed references and a SHA-256 manifest commitment.",
  },
  {
    question: "How does boundary overlap detection work?",
    answer:
      "When you draw and save a parcel polygon on the Draft Property map, PostGIS validates the WGS84 geometry and transforms candidate intersections into the local UTM projection to reject overlaps above 0.01 m² while allowing shared parcel edges.",
  },
  {
    question: "When does property ownership actually transfer?",
    answer:
      "Citizens submit an ownership-transfer request, and a government official reviews it. For blockchain-registered properties, PostgreSQL ownership updates only after the on-chain transaction receipt is confirmed.",
  },
  {
    question: "Can anyone scan a property QR code?",
    answer:
      "Yes. Each property has a unique random verification token. The public QR verification page displays safe status metadata (title, type, area, registration & blockchain status) while hiding owner identity, address, CIDs, and private files.",
  },
];
