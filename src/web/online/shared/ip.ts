/**
 * İstemci IP'sini hız sınırı anahtarı için normalleştirir. IPv6'da bir kullanıcıya genellikle /64 verilir:
 * tam adres kullanılırsa saldırgan aynı bloktan sınırsız "farklı IP" üretip tüm IP sınırlarını aşar.
 * IPv4 ve IPv4-eşlemeli IPv6 (::ffff:a.b.c.d) olduğu gibi (IPv4 olarak) kalır; tanınmayan değer değişmeden döner.
 */
export function normalizeClientIp(raw: string): string {
  const ip = raw.trim();
  if (!ip.includes(":")) return ip || "local";
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(ip);
  if (mapped) return mapped[1];
  const zone = ip.split("%")[0];
  const halves = zone.split("::");
  if (halves.length > 2) return ip;
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  if (halves.length === 1 && head.length !== 8) return ip;
  const missing = 8 - head.length - tail.length;
  if (halves.length === 2 && missing < 1) return ip;
  const groups = halves.length === 1 ? head : [...head, ...Array(missing).fill("0"), ...tail];
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/i.test(g))) return ip;
  return `${groups.slice(0, 4).map((g) => g.toLowerCase().padStart(4, "0")).join(":")}::/64`;
}
