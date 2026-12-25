export const KHU_PHO = [
  "Bình Đức 1",
  "Bình Đức 2",
  "Bình Đức",
  "Bình Hòa",
  "Bình Nhâm",
  "Bình Phước",
  "Bình Thuận",
  "Chợ",
  "Đông Nhì",
  "Đông Tư",
  "Hòa Long",
  "Long Thới",
  "Nguyễn Trãi",
  "Tây",
  "Vĩnh Phú",
] as const;

export function normalizeKhuPho(value?: string | null) {
  const raw = (value || '').trim();
  if (!raw) return '';
  const folded = foldKhuPho(raw);
  return KHU_PHO.find((item) => foldKhuPho(item) === folded) || '';
}

function foldKhuPho(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/^khu pho\s+/, '')
    .trim();
}
