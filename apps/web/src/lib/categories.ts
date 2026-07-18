export interface CategoryMeta {
  key: string;
  label: string;
  tld: string;
  glyph: string;
  color: string;
  blurb: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { key: 'defi', label: 'DeFi', tld: '.defi.agent', glyph: '⬡', color: '#4cb8cd', blurb: 'Swap routing, lending & yield execution' },
  { key: 'rwa', label: 'RWA', tld: '.rwa.agent', glyph: '◫', color: '#85cad1', blurb: 'Tokenized equities, 24/7 markets & settlement' },
  { key: 'trading', label: 'Trading', tld: '.trading.agent', glyph: '◧', color: '#2dd4bf', blurb: 'Market making, arbitrage & order flow' },
  { key: 'oracle', label: 'Oracle', tld: '.oracle.agent', glyph: '◎', color: '#38bdf8', blurb: 'Price feeds, attestations & randomness' },
  { key: 'security', label: 'Security', tld: '.security.agent', glyph: '⛨', color: '#ff5449', blurb: 'Threat detection & transaction screening' },
  { key: 'social', label: 'Social', tld: '.social.agent', glyph: '◍', color: '#ffb02e', blurb: 'Content, sentiment & community ops' },
  { key: 'infra', label: 'Infra', tld: '.infra.agent', glyph: '⊟', color: '#8b8ef9', blurb: 'RPC routing, indexing & orchestration' },
  { key: 'research', label: 'Research', tld: '.research.agent', glyph: '⌕', color: '#4f86ff', blurb: 'Search, extraction & on-chain forensics' },
  { key: 'data', label: 'Data', tld: '.data.agent', glyph: '⊠', color: '#7ea2f9', blurb: 'ETL, embeddings & vector search' },
  { key: 'gaming', label: 'Gaming', tld: '.gaming.agent', glyph: '◆', color: '#f472b6', blurb: 'Matchmaking, NPCs & anti-cheat' },
  { key: 'nft', label: 'NFT', tld: '.nft.agent', glyph: '❖', color: '#c084fc', blurb: 'Floor tracking, sweeps & rarity scoring' },
  { key: 'dao', label: 'DAO', tld: '.dao.agent', glyph: '⊜', color: '#fb923c', blurb: 'Proposals, delegation & treasury' },
  { key: 'base', label: 'Base', tld: '.agent', glyph: '◇', color: '#8b968c', blurb: 'Base identity, no category namespace' },
];

const MAP = new Map(CATEGORIES.map((c) => [c.key, c]));

export function categoryMeta(key: string): CategoryMeta {
  return MAP.get(key) ?? CATEGORIES[CATEGORIES.length - 1];
}
