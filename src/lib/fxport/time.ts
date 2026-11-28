export function fromZonedTime(local: string, zone?: string | null) {
  if (/[zZ]$|[+-]\d\d:\d\d$/.test(local)) return Date.parse(local);
  if (!zone) return NaN;
  const nominal = Date.parse(local.slice(0, 16) + ":00Z");
  try {
    const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    let guess = nominal;
    for (let n = 0; n < 3; n++) {
      const p = Object.fromEntries(fmt.formatToParts(guess).map(x => [x.type, x.value]));
      const actual = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
      if (actual === nominal) return guess;
      guess += nominal - actual;
    }
  } catch {
    return NaN;
  }
  return NaN;
}
