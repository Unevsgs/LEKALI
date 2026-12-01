export type KycStatus = 'not_submitted' | 'submitted' | 'approved' | 'rejected';

export interface SellerProfile {
  user_id: string;
  store_name: string;
  store_slug: string;
  seller_type: 'individual' | 'business';
  pan_vat_number: string | null;
  business_address: string | null;
  kyc_status: KycStatus;
  verified: boolean;
  facebook_url: string | null;
  facebook_verified: boolean;
  bio: string | null;
  created_at: string;
}

export const SELLER_COLUMNS = 'user_id, store_name, store_slug, seller_type, pan_vat_number, business_address, kyc_status, verified, facebook_url, facebook_verified, bio, created_at';

export type DocType = 'citizenship_front' | 'citizenship_back' | 'pan_certificate' | 'vat_certificate' | 'company_registration';

export const docLabels: Record<DocType, string> = {
  citizenship_front: 'Citizenship (front)',
  citizenship_back: 'Citizenship (back)',
  pan_certificate: 'PAN certificate',
  vat_certificate: 'VAT certificate',
  company_registration: 'Company registration',
};

export interface KycDocument {
  id: string;
  user_id: string;
  doc_type: DocType;
  storage_path: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewer_note: string | null;
  created_at: string;
}

export const KYC_COLUMNS = 'id, user_id, doc_type, storage_path, status, reviewer_note, created_at';

export function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}
