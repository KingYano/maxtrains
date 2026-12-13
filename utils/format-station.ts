const LOWERCASE_WORDS = ['la', 'le', 'les', 'des', 'de', 'du', 'en', 'sur', 'sous']

// Met en forme un nom de gare SNCF en majuscules pour l'affichage ("AIX EN PROVENCE TGV" devient "Aix en Provence TGV").
// La valeur d'origine reste la clé utilisée pour les données et la carte.
export function formatStationName(name: string): string {
  if (!name) return ''
  return name
    .replace(/\s*\(intramuros\)/i, '')
    .toLowerCase()
    .split(' ')
    .map((word, index) => {
      if (word === 'tgv') return 'TGV'
      if (index > 0 && LOWERCASE_WORDS.includes(word)) return word
      return word.replace(/^\(?\p{L}/u, c => c.toUpperCase())
    })
    .join(' ')
}
