import { NextResponse } from "next/server";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  VerticalAlign,
  ImageRun,
  ShadingType,
  PageBreak,
} from "docx";
// Lightweight PNG/JPEG dimension reader (no extra dependency needed).
function getImageDimensions(buffer) {
  // PNG signature
  if (
    buffer.length > 24 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }

  // JPEG signature
  if (buffer.length > 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset < buffer.length) {
      if (buffer[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buffer[offset + 1];
      // SOF markers that carry width/height (exclude DHT/JPG ext markers)
      const isSOF =
        marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isSOF) {
        const height = buffer.readUInt16BE(offset + 5);
        const width = buffer.readUInt16BE(offset + 7);
        return { width, height };
      }
      const segmentLength = buffer.readUInt16BE(offset + 2);
      offset += 2 + segmentLength;
    }
  }

  return null;
}

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

const CELL_NO_BORDER = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

const THIN_BORDER = { style: BorderStyle.SINGLE, size: 4, color: "999999" };
const CELL_BORDER = {
  top: THIN_BORDER,
  bottom: THIN_BORDER,
  left: THIN_BORDER,
  right: THIN_BORDER,
};

const FONT = "Times New Roman";

function safe(value, fallback = "\u2014") {
  const v = (value ?? "").toString().trim();
  return v.length ? v : fallback;
}

function labelValueCell(label, value, { span = 1, width } = {}) {
  return new TableCell({
    borders: CELL_NO_BORDER,
    columnSpan: span,
    width: width ? { size: width, type: WidthType.DXA } : undefined,
    margins: { top: 60, bottom: 120, left: 40, right: 40 },
    children: [
      new Paragraph({
        spacing: { after: 20 },
        children: [
          new TextRun({ text: label, bold: true, font: FONT, size: 24 }),
        ],
      }),
      new Paragraph({
        children: [new TextRun({ text: safe(value), font: FONT, size: 24 })],
      }),
    ],
  });
}

function headerCell(text, width) {
  return new TableCell({
    borders: CELL_BORDER,
    width: { size: width, type: WidthType.DXA },
    shading: { type: ShadingType.CLEAR, fill: "E4E9F2" },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 80, bottom: 80, left: 60, right: 60 },
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ text, bold: true, font: FONT, size: 20 }),
        ],
      }),
    ],
  });
}

function dataCell(text, width) {
  return new TableCell({
    borders: CELL_BORDER,
    width: { size: width, type: WidthType.DXA },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 80, bottom: 80, left: 60, right: 60 },
    children: [
      new Paragraph({
        children: [new TextRun({ text: safe(text), font: FONT, size: 20 })],
      }),
    ],
  });
}

export async function POST(request) {
  try {
    const formData = await request.formData();
    const payloadRaw = formData.get("payload");
    if (!payloadRaw) {
      return NextResponse.json(
        { error: "Ma'lumotlar topilmadi" },
        { status: 400 }
      );
    }
    const data = JSON.parse(payloadRaw);
    const photo = formData.get("photo");

    let imageParagraphChildren = [];
    if (photo && typeof photo === "object" && "arrayBuffer" in photo) {
      const arrayBuffer = await photo.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      let width = 140;
      let height = 180;
      try {
        const dims = getImageDimensions(buffer);
        if (dims?.width && dims?.height) {
          const maxW = 150;
          const maxH = 190;
          const ratio = Math.min(maxW / dims.width, maxH / dims.height);
          width = Math.round(dims.width * ratio);
          height = Math.round(dims.height * ratio);
        }
      } catch (e) {
        // fall back to default box size if dimensions can't be read
      }

      const typeGuess = (photo.type || "").includes("png") ? "png" : "jpg";

      imageParagraphChildren = [
        new ImageRun({
          data: buffer,
          type: typeGuess,
          transformation: { width, height },
        }),
      ];
    }

    const fullName = safe(data.fullName, "");

    // ---- Outer layout table: left = info, right = photo ----
    const leftColWidth = 7406;
    const rightColWidth = 2500;
    const halfWidth = Math.floor(leftColWidth / 2);

    const infoTable = new Table({
      width: { size: leftColWidth, type: WidthType.DXA },
      columnWidths: [halfWidth, leftColWidth - halfWidth],
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            labelValueCell("Tug'ilgan yili:", data.birthDate, {
              width: halfWidth,
            }),
            labelValueCell("Tug'ilgan joyi:", data.birthPlace, {
              width: leftColWidth - halfWidth,
            }),
          ],
        }),
        new TableRow({
          children: [
            labelValueCell("Millati:", data.nationality, { width: halfWidth }),
            labelValueCell("Partiyaviyligi:", data.party, {
              width: leftColWidth - halfWidth,
            }),
          ],
        }),
        new TableRow({
          children: [
            labelValueCell("Ma'lumoti:", data.education, {
              width: halfWidth,
            }),
            labelValueCell("Tamomlagan:", data.graduatedFrom, {
              width: leftColWidth - halfWidth,
            }),
          ],
        }),
        new TableRow({
          children: [
            labelValueCell(
              "Ma'lumoti bo'yicha mutaxassisligi:",
              data.specialty,
              { span: 2, width: leftColWidth }
            ),
          ],
        }),
        new TableRow({
          children: [
            labelValueCell("Ilmiy darajasi:", data.degree, {
              width: halfWidth,
            }),
            labelValueCell("Ilmiy unvoni:", data.title, {
              width: leftColWidth - halfWidth,
            }),
          ],
        }),
        new TableRow({
          children: [
            labelValueCell(
              "Qaysi chet tillarini biladi:",
              data.languages,
              { span: 2, width: leftColWidth }
            ),
          ],
        }),
        new TableRow({
          children: [
            labelValueCell(
              "Davlat mukofoti bilan taqdirlanganmi:",
              data.award,
              { span: 2, width: leftColWidth }
            ),
          ],
        }),
        new TableRow({
          children: [
            labelValueCell(
              "Xalq deputatlari respublika, viloyat, shahar va tuman Kengashi deputatimi yoki boshqa saylanadigan organlarning a'zosimi:",
              data.electedMember,
              { span: 2, width: leftColWidth }
            ),
          ],
        }),
      ],
    });

    const dateAndPositionParagraphs = [
      new Paragraph({
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: `${safe(data.infoDate, "")}:`,
            font: FONT,
            size: 24,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 200 },
        children: [
          new TextRun({
            text: safe(data.currentInfo, ""),
            bold: true,
            font: FONT,
            size: 24,
          }),
        ],
      }),
    ];

    const outerTable = new Table({
      width: { size: leftColWidth + rightColWidth, type: WidthType.DXA },
      columnWidths: [leftColWidth, rightColWidth],
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              borders: CELL_NO_BORDER,
              width: { size: leftColWidth, type: WidthType.DXA },
              margins: { top: 0, bottom: 0, left: 0, right: 60 },
              children: [...dateAndPositionParagraphs, infoTable],
            }),
            new TableCell({
              borders: CELL_NO_BORDER,
              width: { size: rightColWidth, type: WidthType.DXA },
              verticalAlign: VerticalAlign.TOP,
              margins: { top: 0, bottom: 0, left: 60, right: 0 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children:
                    imageParagraphChildren.length
                      ? imageParagraphChildren
                      : [new TextRun({ text: "", font: FONT })],
                }),
              ],
            }),
          ],
        }),
      ],
    });

    // ---- Mehnat faoliyati paragraphs ----
    const workHistory = Array.isArray(data.workHistory) ? data.workHistory : [];
    const workParagraphs =
      workHistory.length > 0
        ? workHistory.map(
            (row) =>
              new Paragraph({
                spacing: { after: 100 },
                children: [
                  new TextRun({
                    text: `${safe(row.year, "")} \u2014 `,
                    bold: true,
                    font: FONT,
                    size: 24,
                  }),
                  new TextRun({
                    text: safe(row.description, ""),
                    font: FONT,
                    size: 24,
                  }),
                ],
              })
          )
        : [
            new Paragraph({
              children: [
                new TextRun({ text: "\u2014", font: FONT, size: 24 }),
              ],
            }),
          ];

    // ---- Relatives table ----
    const relatives = Array.isArray(data.relatives) ? data.relatives : [];
    const relColWidths = [1100, 2300, 1800, 2500, 2206];

    const relativesHeaderRow = new TableRow({
      tableHeader: true,
      children: [
        headerCell("Qarindoshligi", relColWidths[0]),
        headerCell("Familyasi, ismi va otasining ismi", relColWidths[1]),
        headerCell("Tug'ilgan yili va joyi", relColWidths[2]),
        headerCell("Ish joyi va lavozimi", relColWidths[3]),
        headerCell("Turar joyi", relColWidths[4]),
      ],
    });

    const relativesDataRows = (relatives.length > 0
      ? relatives
      : [{ relation: "", fullName: "", birth: "", workplace: "", address: "" }]
    ).map(
      (r) =>
        new TableRow({
          children: [
            dataCell(r.relation, relColWidths[0]),
            dataCell(r.fullName, relColWidths[1]),
            dataCell(r.birth, relColWidths[2]),
            dataCell(r.workplace, relColWidths[3]),
            dataCell(r.address, relColWidths[4]),
          ],
        })
    );

    const relativesTable = new Table({
      width: {
        size: relColWidths.reduce((a, b) => a + b, 0),
        type: WidthType.DXA,
      },
      columnWidths: relColWidths,
      rows: [relativesHeaderRow, ...relativesDataRows],
    });

    const possessiveName = fullName ? `${fullName}ning` : "";

    const doc = new Document({
      sections: [
        {
          properties: {
            page: {
              margin: { top: 1600, bottom: 850, left: 1000, right: 1000 },
            },
          },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 120 },
              children: [
                new TextRun({
                  text: "MA'LUMOTNOMA",
                  bold: true,
                  font: FONT,
                  size: 30,
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 220 },
              children: [
                new TextRun({
                  text: fullName || " ",
                  bold: true,
                  font: FONT,
                  size: 30,
                }),
              ],
            }),
            outerTable,
            new Paragraph({ spacing: { before: 260, after: 140 }, children: [] }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 160 },
              children: [
                new TextRun({
                  text: "MEHNAT FAOLIYATI",
                  bold: true,
                  font: FONT,
                  size: 24,
                }),
              ],
            }),
            ...workParagraphs,
            new Paragraph({ children: [new PageBreak()] }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 20 },
              children: [
                new TextRun({
                  text: `${possessiveName} yaqin qarindoshlari haqida`,
                  bold: true,
                  font: FONT,
                  size: 24,
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 220 },
              children: [
                new TextRun({
                  text: "MA'LUMOT",
                  bold: true,
                  font: FONT,
                  size: 24,
                }),
              ],
            }),
            relativesTable,
          ],
        },
      ],
    });

    const buffer = await Packer.toBuffer(doc);
    const fileName = `${(fullName || "malumotnoma").replace(/\s+/g, "_")}_malumotnoma.docx`;

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(
          fileName
        )}"`,
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Hujjat yaratishda xatolik: " + (err?.message || "") },
      { status: 500 }
    );
  }
}
