export type CountryOption = { code: string; name: string; dial: string; currency: string; locale: string };

export const COUNTRIES: CountryOption[] = [
  { code: "AO", name: "Angola", dial: "+244", currency: "AOA", locale: "pt-AO" },
  { code: "BR", name: "Brasil", dial: "+55", currency: "BRL", locale: "pt-BR" },
  { code: "PT", name: "Portugal", dial: "+351", currency: "EUR", locale: "pt-PT" },
  { code: "MZ", name: "Moçambique", dial: "+258", currency: "MZN", locale: "pt-MZ" },
  { code: "CV", name: "Cabo Verde", dial: "+238", currency: "CVE", locale: "pt-CV" },
  { code: "GW", name: "Guiné-Bissau", dial: "+245", currency: "XOF", locale: "pt-GW" },
  { code: "ST", name: "São Tomé e Príncipe", dial: "+239", currency: "STN", locale: "pt-ST" },
  { code: "TL", name: "Timor-Leste", dial: "+670", currency: "USD", locale: "pt-TL" },
  { code: "US", name: "United States", dial: "+1", currency: "USD", locale: "en-US" },
  { code: "GB", name: "United Kingdom", dial: "+44", currency: "GBP", locale: "en-GB" },
  { code: "ES", name: "España", dial: "+34", currency: "EUR", locale: "es-ES" },
  { code: "FR", name: "France", dial: "+33", currency: "EUR", locale: "fr-FR" },
  { code: "DE", name: "Germany", dial: "+49", currency: "EUR", locale: "de-DE" },
  { code: "ZA", name: "South Africa", dial: "+27", currency: "ZAR", locale: "en-ZA" },
  { code: "NG", name: "Nigeria", dial: "+234", currency: "NGN", locale: "en-NG" },
  { code: "KE", name: "Kenya", dial: "+254", currency: "KES", locale: "en-KE" },
  { code: "NA", name: "Namibia", dial: "+264", currency: "NAD", locale: "en-NA" },
  { code: "IN", name: "India", dial: "+91", currency: "INR", locale: "en-IN" },
  { code: "AE", name: "United Arab Emirates", dial: "+971", currency: "AED", locale: "en-AE" },
  { code: "CA", name: "Canada", dial: "+1", currency: "CAD", locale: "en-CA" },
  { code: "MX", name: "México", dial: "+52", currency: "MXN", locale: "es-MX" },
  { code: "AR", name: "Argentina", dial: "+54", currency: "ARS", locale: "es-AR" },
  { code: "CO", name: "Colombia", dial: "+57", currency: "COP", locale: "es-CO" },
  { code: "CL", name: "Chile", dial: "+56", currency: "CLP", locale: "es-CL" },
  { code: "CH", name: "Switzerland", dial: "+41", currency: "CHF", locale: "de-CH" },
  { code: "NL", name: "Netherlands", dial: "+31", currency: "EUR", locale: "nl-NL" },
  { code: "BE", name: "Belgium", dial: "+32", currency: "EUR", locale: "fr-BE" },
  { code: "IT", name: "Italy", dial: "+39", currency: "EUR", locale: "it-IT" },
  { code: "PL", name: "Poland", dial: "+48", currency: "PLN", locale: "pl-PL" },
  { code: "SE", name: "Sweden", dial: "+46", currency: "SEK", locale: "sv-SE" },
];

export function getCountryByCode(code?: string | null) {
  if (!code) return undefined;
  return COUNTRIES.find((c) => c.code === code);
}

export function getCountryByName(name?: string | null) {
  if (!name) return undefined;
  const n = name.toLowerCase().trim();
  return COUNTRIES.find((c) => c.name.toLowerCase() === n || c.code.toLowerCase() === n);
}
