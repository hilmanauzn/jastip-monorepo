const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let i = 0; i < 8; i++) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  return value;
});

function validCrc(data: Buffer, start: number, end: number): boolean {
  let crc = 0xffffffff;
  for (let i = start; i < end; i++) {
    crc = crcTable[(crc ^ data[i]) & 255] ^ (crc >>> 8);
  }
  return ((crc ^ 0xffffffff) >>> 0) === data.readUInt32BE(end);
}

function validPng(data: Buffer): boolean {
  if (data.length < 33 || !data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return false;
  const depth = data[24];
  const color = data[25];
  const depths: Record<number, number[]> = {
    0: [1, 2, 4, 8, 16], 2: [8, 16], 3: [1, 2, 4, 8], 4: [8, 16], 6: [8, 16],
  };
  if (!data.readUInt32BE(16) || !data.readUInt32BE(20) || !depths[color]?.includes(depth) ||
      data[26] || data[27] || data[28] > 1) return false;

  let palette = false;
  let imageBytes = 0;
  let endedImage = false;
  let zlibHeader = 0;
  for (let pos = 8; pos + 12 <= data.length;) {
    const size = data.readUInt32BE(pos);
    const start = pos + 8;
    const end = start + size;
    if (end + 4 > data.length || !validCrc(data, pos + 4, end)) return false;
    const type = data.toString('latin1', pos + 4, start);
    if (pos === 8 && type !== 'IHDR') return false;
    if (type === 'IHDR') {
      if (pos !== 8 || size !== 13) return false;
    } else if (type === 'PLTE') {
      if (palette || imageBytes || !size || size > 768 || size % 3 || color === 0 || color === 4) return false;
      palette = true;
    } else if (type === 'IDAT') {
      if (endedImage || (color === 3 && !palette)) return false;
      for (let i = 0; i < size && imageBytes + i < 2; i++) {
        zlibHeader = (zlibHeader << 8) | data[start + i];
      }
      imageBytes += size;
    } else if (type === 'IEND') {
      return size === 0 && end + 4 === data.length && imageBytes >= 8 &&
        (zlibHeader >> 8 & 15) === 8 && zlibHeader < 0x8000 && !(zlibHeader & 32) && zlibHeader % 31 === 0;
    } else {
      if (!/^[a-zA-Z]{2}[A-Z][a-zA-Z]$/.test(type) || !(data[pos + 4] & 32)) return false;
      endedImage = imageBytes > 0;
    }
    pos = end + 4;
  }
  return false;
}

function validJpeg(data: Buffer): boolean {
  let pos = 2;
  let components = 0;
  let frame = 0;
  let hasQuantization = false;
  let hasHuffman = false;
  let hasScan = false;
  while (pos < data.length) {
    if (data[pos++] !== 0xff) return false;
    while (data[pos] === 0xff) pos++;
    const marker = data[pos++];
    if (marker === 0xd9) return hasScan && pos === data.length;
    if (marker < 0xc0 || (marker >= 0xd0 && marker <= 0xd8) || pos + 2 > data.length) return false;
    const size = data.readUInt16BE(pos);
    if (size < 2 || pos + size > data.length) return false;
    if (marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      if (components || size < 11 || !data.readUInt16BE(pos + 3) || !data.readUInt16BE(pos + 5)) return false;
      frame = marker;
      components = data[pos + 7];
      if (size !== 8 + 3 * components) return false;
    }
    if (marker === 0xdb) {
      if (size < 67) return false;
      hasQuantization = true;
    }
    if (marker === 0xc4) {
      if (size < 20) return false;
      hasHuffman = true;
    }
    if (marker === 0xda) {
      const count = data[pos + 2];
      if (!count || count > components || size !== 6 + 2 * count) return false;
      if (frame <= 0xc2 && (!hasQuantization || !hasHuffman)) return false;
      pos += size;
      const start = pos;
      while (pos < data.length) {
        if (data[pos] !== 0xff) {
          pos++;
          continue;
        }
        let next = pos + 1;
        while (data[next] === 0xff) next++;
        if (data[next] !== 0 && !(data[next] >= 0xd0 && data[next] <= 0xd7)) break;
        pos = next + 1;
      }
      if (pos === start) return false;
      hasScan = true;
    } else {
      pos += size;
    }
  }
  return false;
}

function validWebpImage(data: Buffer, start: number, end: number): boolean {
  let image = false;
  let alpha = false;
  for (let pos = start; pos < end;) {
    if (pos + 8 > end) return false;
    const type = data.toString('latin1', pos, pos + 4);
    const size = data.readUInt32LE(pos + 4);
    pos += 8;
    if (pos + size + (size & 1) > end) return false;
    if (type === 'VP8 ') {
      if (image || size <= 10 || (data[pos] & 1) || data.readUIntBE(pos + 3, 3) !== 0x9d012a ||
          !(data.readUInt16LE(pos + 6) & 0x3fff) || !(data.readUInt16LE(pos + 8) & 0x3fff)) return false;
      const partition = data.readUIntLE(pos, 3) >>> 5;
      if (!partition || partition + 10 >= size) return false;
      image = true;
    } else if (type === 'VP8L') {
      if (image || alpha || size < 8 || data[pos] !== 0x2f || data[pos + 4] >> 5) return false;
      image = true;
    } else if (type === 'ALPH') {
      if (image || alpha || size < 2) return false;
      alpha = true;
    } else {
      return false;
    }
    pos += size + (size & 1);
  }
  return image;
}

function validWebp(data: Buffer): boolean {
  if (data.length < 20 || data.readUInt32LE(4) !== data.length - 8 || data.toString('latin1', 8, 12) !== 'WEBP') return false;
  if (data.toString('latin1', 12, 16) !== 'VP8X') return validWebpImage(data, 12, data.length);
  if (data.length < 30 || data.readUInt32LE(16) !== 10 || data.readUInt32LE(20) & 0xffffffc1) return false;
  const animated = Boolean(data[20] & 2);
  let animation = false;
  let image = false;
  let alphaStart = 0;
  for (let pos = 30; pos < data.length;) {
    if (pos + 8 > data.length) return false;
    const type = data.toString('latin1', pos, pos + 4);
    const size = data.readUInt32LE(pos + 4);
    const end = pos + 8 + size + (size & 1);
    if (end > data.length) return false;
    if (type === 'ANIM') {
      if (!animated || animation || size !== 6) return false;
      animation = true;
    } else if (type === 'ANMF') {
      if (!animation || size < 16 || !validWebpImage(data, pos + 24, pos + 8 + size)) return false;
      image = true;
    } else if (type === 'ALPH') {
      if (animated || image || alphaStart) return false;
      alphaStart = pos;
    } else if (type === 'VP8 ' || type === 'VP8L') {
      if (animated || image || !validWebpImage(data, alphaStart || pos, end)) return false;
      image = true;
    } else if (type === 'VP8X') {
      return false;
    }
    pos = end;
  }
  return image;
}

function validPdf(data: Buffer): boolean {
  if (!/^%PDF-(?:1\.[0-7]|2\.0)[\r\n]/.test(data.toString('latin1', 0, 9))) return false;
  const footer = data.lastIndexOf('startxref');
  if (footer < 0) return false;
  const match = /^startxref\s+(\d+)\s+%%EOF\s*$/.exec(data.toString('latin1', footer));
  if (!match) return false;
  const offset = Number(match[1]);
  if (offset < 9 || offset >= footer) return false;
  const xref = data.toString('latin1', offset, footer);
  if (/^xref\s+\d+\s+\d+\s+\d{10} \d{5} [nf]\s/.test(xref)) {
    const trailer = xref.lastIndexOf('trailer');
    if (trailer < 0) return false;
    const dictionary = xref.slice(trailer);
    const entry = /(\d{10}) \d{5} n\s/.exec(xref.slice(0, trailer));
    if (!entry) return false;
    const object = Number(entry[1]);
    if (object < 9 || object >= offset || !/^\d+\s+\d+\s+obj\b/.test(data.toString('latin1', object, object + 64))) return false;
    return /^trailer\s*<</.test(dictionary) && /\/Size\s+\d+\b/.test(dictionary) &&
      /\/(?:Root\s+\d+\s+\d+\s+R|Prev\s+\d+)\b/.test(dictionary) && />>\s*$/.test(dictionary);
  }
  const stream = /stream\r?\n/.exec(xref);
  const end = /endstream\s+endobj\s*$/.exec(xref);
  if (!stream || !end || end.index <= stream.index + stream[0].length) return false;
  const dictionary = xref.slice(0, stream.index);
  const length = /\/Length\s+(\d+)\b(?!\s+\d+\s+R)/.exec(dictionary);
  if (length) {
    const tail = stream.index + stream[0].length + Number(length[1]);
    if (tail > end.index || !/^(?:\r\n|\r|\n)?$/.test(xref.slice(tail, end.index))) return false;
  }
  return /^\d+\s+\d+\s+obj\s*<</.test(dictionary) && /\/Type\s*\/XRef\b/.test(dictionary) &&
    /\/Size\s+\d+\b/.test(dictionary) && /\/W\s*\[/.test(dictionary) &&
    /\/(?:Root\s+\d+\s+\d+\s+R|Prev\s+\d+)\b/.test(dictionary) && />>\s*$/.test(dictionary);
}

export function detectMime(data: Buffer): string | null {
  if (data[0] === 0xff && data[1] === 0xd8 && validJpeg(data)) return 'image/jpeg';
  if (data[0] === 0x89 && validPng(data)) return 'image/png';
  if (data.toString('latin1', 0, 4) === 'RIFF' && validWebp(data)) return 'image/webp';
  if (data.toString('latin1', 0, 4) === '%PDF' && validPdf(data)) return 'application/pdf';
  return null;
}
