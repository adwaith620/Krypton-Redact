import fs from "node:fs";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

interface SampleSpec {
  fileName: string;
  title: string;
  author: string;
  creator: string;
  lines: string[];
}

const SAMPLES: SampleSpec[] = [
  {
    fileName: "hr-offer-packet.pdf",
    title: "Confidential Executive Offer Packet",
    author: "HR Compensation Committee",
    creator: "Internal HR Portal v4.2",
    lines: [
      "CONFIDENTIAL HUMAN RESOURCES OFFER PACKET",
      "Date: 2026-03-14 | Record ID: HR-8841",
      "",
      "Candidate Name: Elena Rostova",
      "Email Address: elena.rostova@example.org",
      "Direct Phone: 555-014-8821",
      "Taxpayer SSN: 123-45-6789",
      "Home Address: 418 Mercer Street, Seattle, WA 98109",
      "",
      "Position: Principal Cryptography Auditor",
      "Base Compensation: $215,000 annually",
      "Portal Access IP: 192.0.2.15",
    ],
  },
  {
    fileName: "medical-intake-note.pdf",
    title: "Outpatient Clinical Intake Summary",
    author: "Dr. Clara Oswald",
    creator: "Metro Health EHR Exporter",
    lines: [
      "OUTPATIENT CLINICAL INTAKE SUMMARY",
      "Visit Date: 2026-04-19 | Medical Record: MRN-882410",
      "",
      "Patient Name: Arthur Pendelton",
      "Date of Birth: 1978-04-19",
      "Contact Phone: 555-015-2291",
      "Patient Email: arthur.pendelton@example.org",
      "Residence: 112 Willow Creek Rd, Madison, WI 53703",
      "",
      "Attending Physician: Dr. Clara Oswald",
      "Telehealth Gateway IP: 198.51.100.42",
      "Notes: Follow-up blood panel scheduled in 14 days.",
    ],
  },
  {
    fileName: "legal-incident-memo.pdf",
    title: "Privileged Incident Witness Memorandum",
    author: "Litigation Counsel",
    creator: "Legal Case Management System",
    lines: [
      "ATTORNEY-CLIENT PRIVILEGED INCIDENT MEMORANDUM",
      "Filing Date: 2026-05-25 | Docket: CASE-2026-119",
      "",
      "Witness Name: Jonathan Mercer",
      "Witness Email: j.mercer@example.org",
      "Contact Number: 555-011-9043",
      "SSN (Verified): 789-01-2345",
      "Address: 401 Liberty Plaza, Newark, NJ 07102",
      "",
      "Observed Source IP: 203.0.113.88",
      "Summary: Witness confirmed audit log export prior to rotation.",
    ],
  },
];

async function main() {
  const outDir = path.join(process.cwd(), "public", "samples");
  fs.mkdirSync(outDir, { recursive: true });

  for (const spec of SAMPLES) {
    const doc = await PDFDocument.create();
    doc.setTitle(spec.title);
    doc.setAuthor(spec.author);
    doc.setCreator(spec.creator);
    doc.setProducer("Synthetic Sample Generator");
    doc.setSubject("Synthetic PII and Metadata Test Document");

    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
    const page = doc.addPage([612, 792]);

    let y = 730;
    spec.lines.forEach((line, idx) => {
      if (!line) {
        y -= 14;
        return;
      }
      const isHeader = idx === 0;
      page.drawText(line, {
        x: 54,
        y,
        size: isHeader ? 14 : 11,
        font: isHeader ? fontBold : fontRegular,
        color: rgb(0.07, 0.08, 0.09),
      });
      y -= isHeader ? 24 : 20;
    });

    const bytes = await doc.save();
    fs.writeFileSync(path.join(outDir, spec.fileName), bytes);
    console.log(`Generated public/samples/${spec.fileName} (${bytes.byteLength} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
