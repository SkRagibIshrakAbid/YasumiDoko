/**
 * Countries with public-holiday data. Japan is computed locally; the rest come from
 * the free Nager.Date API (https://date.nager.at). Names are localised at runtime
 * with Intl.DisplayNames, so only ISO codes live here.
 */
export const HOLIDAY_COUNTRIES = [
  'JP', 'AD', 'AL', 'AR', 'AT', 'AU', 'BA', 'BB', 'BE', 'BG', 'BO', 'BR', 'BS', 'BW', 'BY', 'BZ', 'CA', 'CH',
  'CL', 'CN', 'CO', 'CR', 'CU', 'CY', 'CZ', 'DE', 'DK', 'DO', 'EC', 'EE', 'EG', 'ES', 'FI', 'FO', 'FR', 'GA',
  'GB', 'GD', 'GE', 'GI', 'GL', 'GM', 'GR', 'GT', 'GY', 'HK', 'HN', 'HR', 'HT', 'HU', 'ID', 'IE', 'IS', 'IT',
  'JM', 'KR', 'KZ', 'LI', 'LS', 'LT', 'LU', 'LV', 'MA', 'MC', 'MD', 'ME', 'MG', 'MK', 'MN', 'MT', 'MX', 'MZ',
  'NA', 'NE', 'NG', 'NI', 'NL', 'NO', 'NZ', 'PA', 'PE', 'PG', 'PH', 'PL', 'PR', 'PT', 'PY', 'RO', 'RS', 'RU',
  'SE', 'SG', 'SI', 'SK', 'SM', 'SR', 'SV', 'TN', 'TR', 'UA', 'US', 'UY', 'VA', 'VE', 'VN', 'ZA', 'ZW',
] as const

export type CountryCode = (typeof HOLIDAY_COUNTRIES)[number] | 'none'

export function isHolidayCountry(code: string): code is CountryCode {
  return code === 'none' || (HOLIDAY_COUNTRIES as readonly string[]).includes(code)
}
