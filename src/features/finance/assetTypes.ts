import type { AssetType } from '../../database/schema'
export const ASSET_TYPES: Record<AssetType, string> = {
  stock: 'Stock',
  mutual_fund: 'Mutual fund',
  etf: 'ETF',
  fixed_deposit: 'Fixed deposit',
  other: 'Other',
}
