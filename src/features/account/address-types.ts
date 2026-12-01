export type AddressLabel = 'home' | 'work' | 'other';

export interface Address {
  id: string;
  label: AddressLabel;
  recipient_name: string;
  phone: string;
  province_id: number;
  district_id: number;
  municipality_id: number | null;
  municipality_name: string;
  ward: number;
  street: string;
  landmark: string | null;
  is_default: boolean;
  districts: { name: string } | null;
  provinces: { name: string } | null;
}

export type AddressInput = Omit<Address, 'id' | 'is_default' | 'districts' | 'provinces'>;

export const ADDRESS_COLUMNS =
  'id, label, recipient_name, phone, province_id, district_id, municipality_id, municipality_name, ward, street, landmark, is_default, districts(name), provinces(name)';
