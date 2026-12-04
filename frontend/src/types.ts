export type Role = "citizen" | "government";
export type AuthMode = "citizen-login" | "citizen-register" | "government-login";

export type User = {
  id: string;
  full_name: string;
  email: string;
  role: Role;
};

export type Session = {
  access_token: string;
  token_type?: string;
  user: User;
};

export type DocumentType =
  | "sale_deed"
  | "title_deed"
  | "encumbrance_certificate"
  | "tax_receipt"
  | "survey_map"
  | "identity_document"
  | "other";

export type PropertyDocument = {
  id: string;
  property_id: string;
  document_type: DocumentType;
  original_filename: string;
  mime_type: string;
  size_bytes: number;
  ipfs_cid: string;
  encrypted_document_hash: string;
  uploaded_at: string;
};

export type ApplicationStatus = "draft" | "submitted" | "approved" | "rejected";
export type BlockchainStatus = "pending" | "confirmed" | "failed";

export type Property = {
  id: string;
  title: string;
  property_type: string;
  address: string;
  area_sq_meters: number;
  description: string | null;
  application_status: ApplicationStatus;
  decision_remark: string | null;
  created_at: string;
  updated_at: string;
  documents: PropertyDocument[];
  blockchain_status: BlockchainStatus | null;
  blockchain_transaction_hash: string | null;
  verification_token: string;
};

export type Boundary = {
  type: "Polygon";
  coordinates: number[][][];
};

export type MapProperty = {
  id: string;
  title: string;
  property_type: string;
  address: string;
  area_sq_meters: number;
  application_status: ApplicationStatus;
  boundary: Boundary | null;
  owner_name: string | null;
};

export type GovernmentApplication = {
  id: string;
  property_id: string;
  property_title: string;
  status: ApplicationStatus;
  submitted_at: string | null;
  decision_remark: string | null;
  decided_at: string | null;
  created_at: string;
  owner_name: string;
  owner_email: string;
  property_type: string;
  address: string;
  area_sq_meters: number;
  description: string | null;
  documents: PropertyDocument[];
};

export type BlockchainTransaction = {
  id: string;
  property_id: string;
  property_title: string;
  application_id: string | null;
  transaction_type: "registration" | "ownership_transfer" | "document_hash_update";
  status: BlockchainStatus;
  transaction_hash: string | null;
  block_number: number | null;
  signer_address: string;
  contract_address: string;
  document_hash: string | null;
  previous_owner_name: string | null;
  target_owner_name: string | null;
  error_message: string | null;
  created_at: string;
  confirmed_at: string | null;
};

export type RegisteredPropertyOption = {
  id: string;
  title: string;
  current_owner_name: string;
};

export type BlockchainVerification = {
  property_id: string;
  registered: boolean;
  document_hash: string | null;
  integrity_verified: boolean;
};

export type BlockchainHistory = {
  property_id: string;
  owner_references: string[];
};

export type MarketplaceListing = {
  id: string;
  property_id: string;
  property_title: string;
  property_type: string;
  address: string;
  area_sq_meters: number;
  description: string | null;
  asking_price: number;
  created_at: string;
};

export type PurchaseInterest = {
  id: string;
  listing_id: string;
  property_title: string;
  buyer_name: string;
  buyer_email: string;
  message: string | null;
  status: "pending";
  created_at: string;
};

export type TransferRequest = {
  id: string;
  property_id: string;
  property_title: string;
  property_type: string;
  address: string;
  requester_name: string;
  target_owner_name: string;
  target_owner_email: string;
  status: "pending" | "approved" | "rejected" | "completed" | "failed";
  decision_remark: string | null;
  blockchain_transaction_status: BlockchainStatus | null;
  blockchain_transaction_hash: string | null;
  blockchain_error: string | null;
  created_at: string;
  reviewed_at: string | null;
  completed_at: string | null;
};

export type TaxRecord = {
  id: string;
  property_id: string;
  property_title: string;
  tax_year: number;
  amount: number;
  payment_status: "unpaid" | "paid" | "overdue";
  created_at: string;
};

export type Notice = {
  id: string;
  property_id: string | null;
  property_title: string | null;
  title: string;
  body: string;
  created_at: string;
};

export type AuditLog = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, string>;
  created_at: string;
};

export type UserPreferences = {
  compactCards: boolean;
  emailAlerts: boolean;
  mapDefaultStyle: "street" | "high-contrast";
  currencyDisplay: "INR" | "USD";
};
