export type CountryOption = {
  code: string;
  name: string;
  dial: string;
  currency: string;
  locale: string;
  language: "pt" | "en" | "es" | "fr";
  states?: string[];
};

export const COUNTRIES: CountryOption[] = [
  { code: "AO", name: "Angola", dial: "+244", currency: "AOA", locale: "pt-AO", language: "pt", states: ["Bengo","Benguela","Bié","Cabinda","Cuando Cubango","Cuanza Norte","Cuanza Sul","Cunene","Huambo","Huíla","Luanda","Lunda Norte","Lunda Sul","Malanje","Moxico","Namibe","Uíge","Zaire"] },
  { code: "BR", name: "Brasil", dial: "+55", currency: "BRL", locale: "pt-BR", language: "pt", states: ["Acre","Alagoas","Amapá","Amazonas","Bahia","Ceará","Distrito Federal","Espírito Santo","Goiás","Maranhão","Mato Grosso","Mato Grosso do Sul","Minas Gerais","Pará","Paraíba","Paraná","Pernambuco","Piauí","Rio de Janeiro","Rio Grande do Norte","Rio Grande do Sul","Rondônia","Roraima","Santa Catarina","São Paulo","Sergipe","Tocantins"] },
  { code: "PT", name: "Portugal", dial: "+351", currency: "EUR", locale: "pt-PT", language: "pt", states: ["Aveiro","Beja","Braga","Bragança","Castelo Branco","Coimbra","Évora","Faro","Guarda","Leiria","Lisboa","Portalegre","Porto","Santarém","Setúbal","Viana do Castelo","Vila Real","Viseu","Açores","Madeira"] },
  { code: "MZ", name: "Moçambique", dial: "+258", currency: "MZN", locale: "pt-MZ", language: "pt", states: ["Cabo Delgado","Gaza","Inhambane","Manica","Maputo","Maputo Cidade","Nampula","Niassa","Sofala","Tete","Zambézia"] },
  { code: "CV", name: "Cabo Verde", dial: "+238", currency: "CVE", locale: "pt-CV", language: "pt", states: ["Boa Vista","Brava","Fogo","Maio","Sal","Santiago","Santo Antão","São Nicolau","São Vicente"] },
  { code: "GW", name: "Guiné-Bissau", dial: "+245", currency: "XOF", locale: "pt-GW", language: "pt" },
  { code: "ST", name: "São Tomé e Príncipe", dial: "+239", currency: "STN", locale: "pt-ST", language: "pt" },
  { code: "TL", name: "Timor-Leste", dial: "+670", currency: "USD", locale: "pt-TL", language: "pt" },
  { code: "US", name: "United States", dial: "+1", currency: "USD", locale: "en-US", language: "en", states: ["Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa","Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan","Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia","Wisconsin","Wyoming","District of Columbia"] },
  { code: "GB", name: "United Kingdom", dial: "+44", currency: "GBP", locale: "en-GB", language: "en", states: ["England","Scotland","Wales","Northern Ireland"] },
  { code: "CA", name: "Canada", dial: "+1", currency: "CAD", locale: "en-CA", language: "en", states: ["Alberta","British Columbia","Manitoba","New Brunswick","Newfoundland and Labrador","Nova Scotia","Ontario","Prince Edward Island","Quebec","Saskatchewan"] },
  { code: "ZA", name: "South Africa", dial: "+27", currency: "ZAR", locale: "en-ZA", language: "en", states: ["Eastern Cape","Free State","Gauteng","KwaZulu-Natal","Limpopo","Mpumalanga","Northern Cape","North West","Western Cape"] },
  { code: "NG", name: "Nigeria", dial: "+234", currency: "NGN", locale: "en-NG", language: "en" },
  { code: "KE", name: "Kenya", dial: "+254", currency: "KES", locale: "en-KE", language: "en" },
  { code: "NA", name: "Namibia", dial: "+264", currency: "NAD", locale: "en-NA", language: "en" },
  { code: "IN", name: "India", dial: "+91", currency: "INR", locale: "en-IN", language: "en" },
  { code: "AE", name: "United Arab Emirates", dial: "+971", currency: "AED", locale: "en-AE", language: "en" },
  { code: "ES", name: "España", dial: "+34", currency: "EUR", locale: "es-ES", language: "es" },
  { code: "MX", name: "México", dial: "+52", currency: "MXN", locale: "es-MX", language: "es" },
  { code: "AR", name: "Argentina", dial: "+54", currency: "ARS", locale: "es-AR", language: "es" },
  { code: "CO", name: "Colombia", dial: "+57", currency: "COP", locale: "es-CO", language: "es" },
  { code: "CL", name: "Chile", dial: "+56", currency: "CLP", locale: "es-CL", language: "es" },
  { code: "FR", name: "France", dial: "+33", currency: "EUR", locale: "fr-FR", language: "fr" },
  { code: "BE", name: "Belgium", dial: "+32", currency: "EUR", locale: "fr-BE", language: "fr" },
  { code: "CH", name: "Switzerland", dial: "+41", currency: "CHF", locale: "de-CH", language: "fr" },
  { code: "DE", name: "Germany", dial: "+49", currency: "EUR", locale: "de-DE", language: "en" },
  { code: "NL", name: "Netherlands", dial: "+31", currency: "EUR", locale: "nl-NL", language: "en" },
  { code: "IT", name: "Italy", dial: "+39", currency: "EUR", locale: "it-IT", language: "en" },
  { code: "PL", name: "Poland", dial: "+48", currency: "PLN", locale: "pl-PL", language: "en" },
  { code: "SE", name: "Sweden", dial: "+46", currency: "SEK", locale: "sv-SE", language: "en" },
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

export function getStatesForCountry(code?: string | null) {
  return getCountryByCode(code)?.states ?? [];
}
