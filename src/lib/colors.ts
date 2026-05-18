export const colors = {
  cream: '#FDF6E3',
  creamDark: '#F5ECD7',
  amber: '#D4A056',
  amberLight: '#F0D9A0',
  forest: '#2D5A3F',
  forestLight: '#3D7A55',
  indigo: '#3B4F7A',
  indigoLight: '#5A6FA0',
  coral: '#E07A5F',
  textPrimary: '#2C2C2C',
  textSecondary: '#5A5A5A',
  textMuted: '#8A8A8A',
  border: 'rgba(0,0,0,0.06)',
  borderLight: 'rgba(0,0,0,0.04)',
} as const;

export type ColorToken = keyof typeof colors;

export const subjectColors: Record<string, string> = {
  science: colors.forest,
  math: colors.indigo,
  english: colors.amber,
};

export const subjectMap: Record<string, 'Science' | 'Math' | 'English'> = {
  'water-cycle': 'Science',
  ecosystems: 'Science',
  weather: 'Science',
  matter: 'Science',
  fractions: 'Math',
  decimals: 'Math',
  geometry: 'Math',
  'reading-comp': 'English',
  grammar: 'English',
  writing: 'English',
};
