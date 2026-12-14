/**
 * Minimal, dependency-free ZIP writer. Entries are stored uncompressed (method 0):
 * the content it is used for (PDFs) is already compressed. No ZIP64, so the archive
 * is limited to 65 535 entries and 4 GiB.
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** MS-DOS date/time as stored in ZIP headers (local time, 2-second resolution). */
function dosDateTime(date: Date) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, day };
}

type Entry = { name: Uint8Array<ArrayBuffer>; crc: number; size: number; offset: number };

export class ZipWriter {
  private parts: BlobPart[] = [];
  private entries: Entry[] = [];
  private offset = 0;
  private names = new Set<string>();
  private readonly stamp = dosDateTime(new Date());

  get size() {
    return this.entries.length;
  }

  /** Adds a file; a name already in the archive gets " (2)", " (3)", … before its extension. */
  async add(name: string, data: Blob) {
    if (this.entries.length >= 0xffff) throw new Error('ZIP: zu viele Dateien');
    const bytes = new Uint8Array(await data.arrayBuffer());
    const uniqueName = this.uniqueName(name);
    const nameBytes = new TextEncoder().encode(uniqueName);
    const crc = crc32(bytes);
    if (this.offset + 30 + nameBytes.length + bytes.length > 0xffffffff) {
      throw new Error('ZIP: Archiv grösser als 4 GB');
    }

    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true); // local file header signature
    header.setUint16(4, 20, true); // version needed
    header.setUint16(6, 0x0800, true); // flags: UTF-8 names
    header.setUint16(8, 0, true); // method: stored
    header.setUint16(10, this.stamp.time, true);
    header.setUint16(12, this.stamp.day, true);
    header.setUint32(14, crc, true);
    header.setUint32(18, bytes.length, true);
    header.setUint32(22, bytes.length, true);
    header.setUint16(26, nameBytes.length, true);
    header.setUint16(28, 0, true);

    this.parts.push(header.buffer, nameBytes, bytes);
    this.entries.push({ name: nameBytes, crc, size: bytes.length, offset: this.offset });
    this.offset += 30 + nameBytes.length + bytes.length;
  }

  toBlob() {
    const central: BlobPart[] = [];
    let centralSize = 0;
    for (const entry of this.entries) {
      const header = new DataView(new ArrayBuffer(46));
      header.setUint32(0, 0x02014b50, true); // central directory signature
      header.setUint16(4, 20, true); // version made by
      header.setUint16(6, 20, true); // version needed
      header.setUint16(8, 0x0800, true);
      header.setUint16(10, 0, true);
      header.setUint16(12, this.stamp.time, true);
      header.setUint16(14, this.stamp.day, true);
      header.setUint32(16, entry.crc, true);
      header.setUint32(20, entry.size, true);
      header.setUint32(24, entry.size, true);
      header.setUint16(28, entry.name.length, true);
      // extra, comment, disk, internal attrs, external attrs: 0
      header.setUint32(42, entry.offset, true);
      central.push(header.buffer, entry.name);
      centralSize += 46 + entry.name.length;
    }

    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); // end of central directory signature
    end.setUint16(8, this.entries.length, true);
    end.setUint16(10, this.entries.length, true);
    end.setUint32(12, centralSize, true);
    end.setUint32(16, this.offset, true);

    return new Blob([...this.parts, ...central, end.buffer], { type: 'application/zip' });
  }

  private uniqueName(name: string) {
    let candidate = name;
    const dot = name.lastIndexOf('.');
    const [base, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
    for (let i = 2; this.names.has(candidate); i++) candidate = `${base} (${i})${ext}`;
    this.names.add(candidate);
    return candidate;
  }
}
