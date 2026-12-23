// A ZIP file without a library: the files are put in as they are, with their checksums.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipFile {
  /** Path inside the ZIP, with "/" between folders. */
  name: string;
  data: string | Uint8Array;
}

/** Little numbers, lowest byte first. */
const bytesOf = (...numbers: readonly [value: number, bytes: number][]): Uint8Array => Uint8Array.from(numbers.flatMap(([value, size]) => Array.from({ length: size }, (_, i) => Math.floor(value / 256 ** i) & 255)));

export function makeZip(files: readonly ZipFile[], when = new Date()): Uint8Array<ArrayBuffer> {
  const text = new TextEncoder();
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1);
  const date = (Math.max(0, when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  const parts: Uint8Array[] = [];
  const list: Uint8Array[] = [];
  let at = 0;
  for (const file of files) {
    const name = text.encode(file.name);
    const data = typeof file.data === "string" ? text.encode(file.data) : file.data;
    // Version 2.0, names in UTF-8, stored without compression.
    const facts = [[20, 2], [0x0800, 2], [0, 2], [time, 2], [date, 2], [crc32(data), 4], [data.length, 4], [data.length, 4], [name.length, 2], [0, 2]] as const;
    const local = bytesOf([0x04034b50, 4], ...facts.map(([value, size]): [number, number] => [value, size]));
    list.push(bytesOf([0x02014b50, 4], [20, 2], ...facts.map(([value, size]): [number, number] => [value, size]), [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), name);
    parts.push(local, name, data);
    at += local.length + name.length + data.length;
  }
  const size = list.reduce((sum, one) => sum + one.length, 0);
  const all = [...parts, ...list, bytesOf([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2])];
  const out = new Uint8Array(all.reduce((sum, one) => sum + one.length, 0));
  let place = 0;
  for (const one of all) {
    out.set(one, place);
    place += one.length;
  }
  return out;
}
