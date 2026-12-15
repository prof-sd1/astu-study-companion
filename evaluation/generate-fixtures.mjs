import { readFile, writeFile, mkdir } from "node:fs/promises";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const lectures = JSON.parse(
  await readFile(
    new URL("./datasets/lectures.json", import.meta.url),
    "utf8"
  )
);

const outputDirectory = new URL(
  "./fixtures/",
  import.meta.url
);

await mkdir(outputDirectory, { recursive: true });

for (const lecture of lectures) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);

  const regular = await pdf.embedFont(
    StandardFonts.Helvetica
  );

  const bold = await pdf.embedFont(
    StandardFonts.HelveticaBold
  );

  pdf.setTitle(lecture.fileName);
  pdf.setAuthor("ASTU Study Companion Evaluation");

  page.drawText(
    lecture.fileName.replace(".pdf", ""),
    {
      x: 45,
      y: 780,
      size: 18,
      font: bold,
      color: rgb(0.08, 0.15, 0.25),
    }
  );

  page.drawText(lecture.content, {
    x: 45,
    y: 730,
    size: 12,
    font: regular,
    maxWidth: 505,
    lineHeight: 19,
    color: rgb(0.1, 0.1, 0.1),
  });

  page.drawText("Synthetic academic evaluation material", {
    x: 45,
    y: 45,
    size: 9,
    font: regular,
    color: rgb(0.4, 0.4, 0.4),
  });

  const bytes = await pdf.save();

  await writeFile(
    new URL(`${lecture.id}.pdf`, outputDirectory),
    bytes
  );

  console.log(`Created: ${lecture.id}.pdf`);
}

console.log(`Generated ${lectures.length} benchmark PDFs.`);
