import zlib from 'node:zlib';
import JSZip from 'jszip';
import PDFDocument from 'pdfkit';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';

// ============================================================================
// 1. GENERATOR PDF DUMMY (menggunakan PDFKit)
// ============================================================================
export function createDummyPdfBuffer({ title, bucket, folder, lines }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.rect(0, 0, doc.page.width, 80).fill('#16A34A');
    doc.fillColor('#FFFFFF').fontSize(18).font('Helvetica-Bold').text('DOKUMEN DUMMY AKADEMIK — BUCKET STORAGE', 50, 28);
    doc.moveDown(2);

    doc.fillColor('#0F172A').fontSize(16).font('Helvetica-Bold').text(title, 50, 110);
    doc.moveDown(0.5);
    doc.fillColor('#475569').fontSize(11).font('Helvetica').text(`Target Bucket: ${bucket}   |   Target Folder: ${folder}`);
    doc.moveTo(50, 155).lineTo(545, 155).strokeColor('#CBD5E1').stroke();

    let y = 175;
    doc.fillColor('#1E293B').fontSize(11).font('Helvetica');
    for (const line of lines) {
      doc.text(line, 50, y, { width: 495 });
      y += 22;
    }

    doc.fillColor('#64748B').fontSize(9).text('File dummy untuk keperluan praktikum & UAS Cloud Computing (Bucket Storage).', 50, 760);
    doc.end();
  });
}

// ============================================================================
// 2. GENERATOR DOCX DUMMY (menggunakan docx)
// ============================================================================
export async function createDummyDocxBuffer({ title, bucket, folder, paragraphs }) {
  const children = [
    new Paragraph({
      text: title,
      heading: HeadingLevel.HEADING_1,
    }),
    new Paragraph({
      children: [
        new TextRun({ text: `Target Bucket: ${bucket} | Folder: ${folder}`, italics: true, color: '475569' }),
      ],
      spacing: { after: 240 },
    }),
    ...paragraphs.map(
      (p) =>
        new Paragraph({
          text: p,
          spacing: { after: 160 },
        })
    ),
  ];

  const doc = new Document({
    sections: [{ children }],
  });

  return Packer.toBuffer(doc);
}

// ============================================================================
// 3. GENERATOR XLSX DUMMY (OpenXML valid dikemas dengan JSZip)
// ============================================================================
function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function colLetter(idx) {
  let s = '';
  let n = idx + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export async function createDummyXlsxBuffer({ sheetName, rows }) {
  const zip = new JSZip();

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
  );

  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${escapeXml(sheetName || 'Data')}" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`
  );

  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`
  );

  const rowXml = rows
    .map((row, rIdx) => {
      const cells = row
        .map((val, cIdx) => {
          const ref = `${colLetter(cIdx)}${rIdx + 1}`;
          if (typeof val === 'number') {
            return `<c r="${ref}"><v>${val}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(val)}</t></is></c>`;
        })
        .join('');
      return `<row r="${rIdx + 1}">${cells}</row>`;
    })
    .join('\n    ');

  zip.file(
    'xl/worksheets/sheet1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>
    ${rowXml}
  </sheetData>
</worksheet>`
  );

  return zip.generateAsync({ type: 'nodebuffer' });
}

// ============================================================================
// 4. GENERATOR JPG VALID MINIMAL (Baseline JFIF Grayscale/Pattern 160x120)
// ============================================================================
export function createDummyJpgBuffer({ pattern = 'banner' } = {}) {
  const width = 160;
  const height = 120;
  const blocksX = width / 8;
  const blocksY = height / 8;

  // Standard JPEG Luminance DC Huffman table
  const dcBits = [0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0];
  const dcVals = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const dcCodes = [
    [0b00, 2],
    [0b010, 3],
    [0b011, 3],
    [0b100, 3],
    [0b101, 3],
    [0b110, 3],
    [0b1110, 4],
    [0b11110, 5],
    [0b111110, 6],
    [0b1111110, 7],
    [0b11111110, 8],
    [0b111111110, 9],
  ];

  // Minimal AC Huffman table containing EOB (0x00 -> 0b0, len 1)
  const acBits = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const acVals = [0x00];

  // Quantization table: Q[0] = 8 so DC coeff = (pixel - 128)
  const qTable = new Array(64).fill(16);
  qTable[0] = 8;

  const out = [];
  const pushBytes = (...arr) => out.push(...arr);
  const pushU16 = (v) => out.push((v >> 8) & 0xff, v & 0xff);

  // SOI
  pushBytes(0xff, 0xd8);

  // APP0 JFIF
  pushBytes(0xff, 0xe0);
  pushU16(16);
  pushBytes(0x4a, 0x46, 0x49, 0x46, 0x00, 1, 1, 0, 0, 1, 0, 1, 0, 0);

  // DQT (id=0)
  pushBytes(0xff, 0xdb);
  pushU16(67);
  pushBytes(0x00, ...qTable);

  // SOF0 (8-bit, 1 component grayscale)
  pushBytes(0xff, 0xc0);
  pushU16(11);
  pushBytes(8);
  pushU16(height);
  pushU16(width);
  pushBytes(1, 1, 0x11, 0);

  // DHT DC (class 0, id 0)
  pushBytes(0xff, 0xc4);
  pushU16(19 + dcVals.length);
  pushBytes(0x00, ...dcBits, ...dcVals);

  // DHT AC (class 1, id 0)
  pushBytes(0xff, 0xc4);
  pushU16(19 + acVals.length);
  pushBytes(0x10, ...acBits, ...acVals);

  // SOS
  pushBytes(0xff, 0xda);
  pushU16(8);
  pushBytes(1, 1, 0x00, 0, 63, 0);

  // Bit writer dengan byte-stuffing 0xFF -> 0xFF 0x00
  let bitBuf = 0;
  let bitCount = 0;
  function writeBits(val, len) {
    for (let i = len - 1; i >= 0; i--) {
      bitBuf = (bitBuf << 1) | ((val >> i) & 1);
      bitCount++;
      if (bitCount === 8) {
        out.push(bitBuf);
        if (bitBuf === 0xff) out.push(0x00);
        bitBuf = 0;
        bitCount = 0;
      }
    }
  }

  let prevDc = 0;
  for (let by = 0; by < blocksY; by++) {
    for (let bx = 0; bx < blocksX; bx++) {
      let lum = 235;
      if (pattern === 'card') {
        if (by < 3) lum = 90;
        else if (bx >= 2 && bx <= 5 && by >= 4 && by <= 8) lum = 140;
        else if (bx >= 7 && bx <= 13 && (by === 5 || by === 7)) lum = 110;
      } else {
        if (by === 0 || by === blocksY - 1 || bx === 0 || bx === blocksX - 1) lum = 100;
        else if ((bx + by) % 2 === 0 && by > 2 && by < blocksY - 3) lum = 205;
      }

      const dc = lum - 128;
      const diff = dc - prevDc;
      prevDc = dc;

      let cat = 0;
      let absD = Math.abs(diff);
      while (absD > 0) {
        cat++;
        absD >>= 1;
      }

      const [code, codeLen] = dcCodes[cat];
      writeBits(code, codeLen);
      if (cat > 0) {
        const encoded = diff > 0 ? diff : (1 << cat) - 1 + diff;
        writeBits(encoded, cat);
      }

      // EOB for AC (code 0, len 1)
      writeBits(0, 1);
    }
  }

  if (bitCount > 0) {
    bitBuf = (bitBuf << (8 - bitCount)) | ((1 << (8 - bitCount)) - 1);
    out.push(bitBuf);
    if (bitBuf === 0xff) out.push(0x00);
  }

  // EOI
  pushBytes(0xff, 0xd9);
  return Buffer.from(out);
}

// ============================================================================
// 5. GENERATOR PNG DIAGRAM ARSITEKTUR (untuk disematkan di DOCX)
// ============================================================================
const FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

export function createArchitecturePngBuffer() {
  const W = 820;
  const H = 310;
  const buf = Buffer.alloc(W * H * 3);

  function setPixel(x, y, r, g, b) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    buf[i] = r;
    buf[i + 1] = g;
    buf[i + 2] = b;
  }

  function fillRect(x, y, w, h, rgb) {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        setPixel(xx, yy, rgb[0], rgb[1], rgb[2]);
      }
    }
  }

  function strokeRect(x, y, w, h, t, rgb) {
    fillRect(x, y, w, t, rgb);
    fillRect(x, y + h - t, w, t, rgb);
    fillRect(x, y, t, h, rgb);
    fillRect(x + w - t, y, t, h, rgb);
  }

  function drawText(text, x, y, scale, rgb) {
    const upper = text.toUpperCase();
    let cx = x;
    for (const ch of upper) {
      const glyph = FONT_5X7[ch] || FONT_5X7[' '];
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 5; c++) {
          if (glyph[r][c] === '1') {
            fillRect(cx + c * scale, y + r * scale, scale, scale, rgb);
          }
        }
      }
      cx += 6 * scale;
    }
  }

  // Background
  fillRect(0, 0, W, H, [248, 250, 252]);
  strokeRect(0, 0, W, H, 2, [203, 213, 225]);
  drawText('ARSITEKTUR SISTEM CLOUD COMPUTING - BUCKET STORAGE', 110, 18, 2, [15, 23, 42]);

  // Box 1: Frontend
  fillRect(30, 62, 220, 180, [255, 255, 255]);
  strokeRect(30, 62, 220, 180, 2, [22, 163, 74]);
  fillRect(30, 62, 220, 34, [22, 163, 74]);
  drawText('1. FRONTEND WEB', 48, 72, 2, [255, 255, 255]);
  drawText('HTML / CSS / JS', 52, 114, 2, [51, 65, 85]);
  drawText('DASHBOARD BUCKET', 46, 146, 1, [100, 116, 139]);
  drawText('UPLOAD DRAG AND DROP', 46, 162, 1, [100, 116, 139]);
  drawText('PENCARIAN & PREVIEW', 46, 178, 1, [100, 116, 139]);
  drawText('PAKAI ANON KEY', 46, 210, 1, [21, 128, 61]);

  // Box 2: Vercel / API
  fillRect(300, 62, 220, 180, [255, 255, 255]);
  strokeRect(300, 62, 220, 180, 2, [15, 23, 42]);
  fillRect(300, 62, 220, 34, [15, 23, 42]);
  drawText('2. VERCEL API', 330, 72, 2, [255, 255, 255]);
  drawText('NODE.JS SERVERLESS', 316, 114, 2, [51, 65, 85]);
  drawText('/API/CONFIG', 318, 146, 1, [100, 116, 139]);
  drawText('/API/BUCKETS (POST)', 318, 162, 1, [100, 116, 139]);
  drawText('/API/BUCKETS (DELETE)', 318, 178, 1, [100, 116, 139]);
  drawText('SERVICE ROLE KEY DI SERVER', 318, 210, 1, [220, 38, 38]);

  // Box 3: Supabase
  fillRect(570, 62, 220, 180, [255, 255, 255]);
  strokeRect(570, 62, 220, 180, 2, [21, 128, 61]);
  fillRect(570, 62, 220, 34, [21, 128, 61]);
  drawText('3. CLOUD SUPABASE', 584, 72, 2, [255, 255, 255]);
  drawText('SUPABASE STORAGE', 588, 114, 2, [15, 23, 42]);
  drawText('5 BUCKET + FILE PDF/DOCX', 588, 138, 1, [100, 116, 139]);
  drawText('SUPABASE POSTGRESQL', 586, 168, 2, [15, 23, 42]);
  drawText('TABEL BUCKETS/FOLDERS/FILES', 588, 192, 1, [100, 116, 139]);
  drawText('RLS & STORAGE POLICY AKTIF', 588, 214, 1, [21, 128, 61]);

  // Arrows 1->2 and 2->3
  fillRect(250, 144, 46, 3, [15, 23, 42]);
  fillRect(290, 140, 8, 11, [15, 23, 42]);
  fillRect(520, 144, 46, 3, [15, 23, 42]);
  fillRect(560, 140, 8, 11, [15, 23, 42]);

  // Direct SDK arrow 1->3 below
  fillRect(140, 242, 3, 30, [22, 163, 74]);
  fillRect(140, 270, 540, 3, [22, 163, 74]);
  fillRect(678, 244, 3, 28, [22, 163, 74]);
  drawText('UPLOAD / DOWNLOAD / PENCARIAN LANGSUNG VIA SUPABASE SDK', 200, 282, 1, [21, 128, 61]);

  // Encode PNG scanlines
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    const rowStart = y * (1 + W * 3);
    raw[rowStart] = 0; // filter None
    buf.copy(raw, rowStart + 1, y * W * 3, (y + 1) * W * 3);
  }
  const compressed = zlib.deflateSync(raw);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}
