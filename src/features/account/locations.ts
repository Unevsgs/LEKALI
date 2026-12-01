import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export interface Province { id: number; name: string; name_ne: string }
export interface District { id: number; province_id: number; name: string }
export interface Municipality { id: number; district_id: number; name: string; kind: string; wards: number }

interface Result<T> { data: T[]; loading: boolean; error: boolean }

function useLookup<T>(table: string, column: string | null, value: number | null, columns: string): Result<T> {
  const [state, setState] = useState<Result<T>>({ data: [], loading: false, error: false });

  useEffect(() => {
    if (column && value == null) {
      setState({ data: [], loading: false, error: false });
      return;
    }
    let active = true;
    setState((s) => ({ ...s, loading: true, error: false }));
    let query = supabase.from(table).select(columns).order('name');
    if (column && value != null) query = query.eq(column, value);
    query.then(({ data, error }) => {
      if (!active) return;
      if (error) console.error(`${table} load failed`, error);
      setState({ data: (data ?? []) as T[], loading: false, error: Boolean(error) });
    });
    return () => {
      active = false;
    };
  }, [table, column, value, columns]);

  return state;
}

export const useProvinces = () => useLookup<Province>('provinces', null, null, 'id, name, name_ne');
export const useDistricts = (provinceId: number | null) => useLookup<District>('districts', 'province_id', provinceId, 'id, province_id, name');
export const useMunicipalities = (districtId: number | null) =>
  useLookup<Municipality>('municipalities', 'district_id', districtId, 'id, district_id, name, kind, wards');
