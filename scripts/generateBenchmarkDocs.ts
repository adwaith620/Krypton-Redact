import fs from "node:fs";
import path from "node:path";

type Domain = "HR" | "Medical" | "Legal" | "Customer Support";

interface GroundTruthSpan {
  text: string;
  category: string;
  startOffset: number;
  endOffset: number;
}

interface SyntheticDoc {
  id: string;
  domain: Domain;
  title: string;
  text: string;
  groundTruth: GroundTruthSpan[];
}

interface RawTemplate {
  domain: Domain;
  title: string;
  text: string;
  entities: Array<{ text: string; category: string }>;
}

const TEMPLATES: RawTemplate[] = [
  // HR (8)
  {
    domain: "HR",
    title: "Executive Compensation Offer",
    text: "Offer prepared for Elena Rostova on 2026-03-14. Send signed copy to elena.rostova@example.org or call 555-014-8821. SSN 123-45-6789 required for payroll. Address: 418 Mercer Street, Seattle, WA 98109. Role: Principal Cryptography Auditor (Badge HR-8841).",
    entities: [
      { text: "Elena Rostova", category: "PERSON" },
      { text: "2026-03-14", category: "DATE" },
      { text: "elena.rostova@example.org", category: "EMAIL" },
      { text: "555-014-8821", category: "PHONE" },
      { text: "123-45-6789", category: "SSN" },
      { text: "418 Mercer Street, Seattle, WA 98109", category: "ADDRESS" },
      { text: "Badge HR-8841", category: "QUASI_ID" },
    ],
  },
  {
    domain: "HR",
    title: "Performance Improvement Memo",
    text: "Employee Marcus Vance (marcus.vance@example.com, 555-019-3310) met with HR on 2026-01-22 regarding Q4 attendance. Home address on file: 77 Oakridge Ave, Austin, TX 78701. Employee ID EMP-40291.",
    entities: [
      { text: "Marcus Vance", category: "PERSON" },
      { text: "marcus.vance@example.com", category: "EMAIL" },
      { text: "555-019-3310", category: "PHONE" },
      { text: "2026-01-22", category: "DATE" },
      { text: "77 Oakridge Ave, Austin, TX 78701", category: "ADDRESS" },
      { text: "EMP-40291", category: "QUASI_ID" },
    ],
  },
  {
    domain: "HR",
    title: "Background Screening Clearance",
    text: "Candidate Priya Nair cleared screening on 2026-02-11. Contact: priya.nair@example.net, phone (555) 012-7745. Tax ID 234-56-7890. Resides at 902 Cedar Lane, Boston, MA 02116.",
    entities: [
      { text: "Priya Nair", category: "PERSON" },
      { text: "2026-02-11", category: "DATE" },
      { text: "priya.nair@example.net", category: "EMAIL" },
      { text: "(555) 012-7745", category: "PHONE" },
      { text: "234-56-7890", category: "SSN" },
      { text: "902 Cedar Lane, Boston, MA 02116", category: "ADDRESS" },
    ],
  },
  {
    domain: "HR",
    title: "Relocation Reimbursement Form",
    text: "Submitted by David Kowalski (d.kowalski@example.org) on 2026-04-05. Moving from 15 Pine Court, Denver, CO 80202. Direct phone 555-018-4490. Cost center badge CC-9102.",
    entities: [
      { text: "David Kowalski", category: "PERSON" },
      { text: "d.kowalski@example.org", category: "EMAIL" },
      { text: "2026-04-05", category: "DATE" },
      { text: "15 Pine Court, Denver, CO 80202", category: "ADDRESS" },
      { text: "555-018-4490", category: "PHONE" },
      { text: "CC-9102", category: "QUASI_ID" },
    ],
  },
  {
    domain: "HR",
    title: "Parental Leave Approval",
    text: "Leave approved for Hannah Abbott starting 2026-05-01. Emergency contact: 555-016-9087, email hannah.abbott@example.com. Mailing address: 640 Elmwood Drive, Chicago, IL 60614. Record HR-3190.",
    entities: [
      { text: "Hannah Abbott", category: "PERSON" },
      { text: "2026-05-01", category: "DATE" },
      { text: "555-016-9087", category: "PHONE" },
      { text: "hannah.abbott@example.com", category: "EMAIL" },
      { text: "640 Elmwood Drive, Chicago, IL 60614", category: "ADDRESS" },
      { text: "HR-3190", category: "QUASI_ID" },
    ],
  },
  {
    domain: "HR",
    title: "Contractor Onboarding Packet",
    text: "Independent contractor Lucas Meyer (lucas.meyer@example.org, 555-011-6234) onboarded 2026-06-18. SSN 345-67-8901. Office access from 192.0.2.15. Resides at 210 Birch St, Portland, OR 97205.",
    entities: [
      { text: "Lucas Meyer", category: "PERSON" },
      { text: "lucas.meyer@example.org", category: "EMAIL" },
      { text: "555-011-6234", category: "PHONE" },
      { text: "2026-06-18", category: "DATE" },
      { text: "345-67-8901", category: "SSN" },
      { text: "192.0.2.15", category: "IP_ADDRESS" },
      { text: "210 Birch St, Portland, OR 97205", category: "ADDRESS" },
    ],
  },
  {
    domain: "HR",
    title: "Exit Interview Summary",
    text: "Departing Lead Security Architect Victor Chen completed exit interview on 2026-07-09. Forwarding email: victor.chen@example.net, mobile 555-013-5521. Address: 88 Harbor Blvd, San Diego, CA 92101.",
    entities: [
      { text: "Victor Chen", category: "PERSON" },
      { text: "2026-07-09", category: "DATE" },
      { text: "victor.chen@example.net", category: "EMAIL" },
      { text: "555-013-5521", category: "PHONE" },
      { text: "88 Harbor Blvd, San Diego, CA 92101", category: "ADDRESS" },
    ],
  },
  {
    domain: "HR",
    title: "Payroll Direct Deposit Update",
    text: "Request from Nadia Al-Mansoor (nadia.mansoor@example.org) dated 2026-08-12. SSN 456-78-9012, phone 555-017-8104. Address: 305 Sycamore Way, Atlanta, GA 30308. Payroll ID PAY-7721.",
    entities: [
      { text: "Nadia Al-Mansoor", category: "PERSON" },
      { text: "nadia.mansoor@example.org", category: "EMAIL" },
      { text: "2026-08-12", category: "DATE" },
      { text: "456-78-9012", category: "SSN" },
      { text: "555-017-8104", category: "PHONE" },
      { text: "305 Sycamore Way, Atlanta, GA 30308", category: "ADDRESS" },
      { text: "PAY-7721", category: "QUASI_ID" },
    ],
  },
  // Medical (8)
  {
    domain: "Medical",
    title: "Outpatient Intake Note",
    text: "Patient: Arthur Pendelton. DOB: 1978-04-19. MRN-882410. Phone: 555-015-2291, email arthur.p@example.org. Address: 112 Willow Creek Rd, Madison, WI 53703. Attending: Dr. Clara Oswald.",
    entities: [
      { text: "Arthur Pendelton", category: "PERSON" },
      { text: "1978-04-19", category: "DATE" },
      { text: "MRN-882410", category: "QUASI_ID" },
      { text: "555-015-2291", category: "PHONE" },
      { text: "arthur.p@example.org", category: "EMAIL" },
      { text: "112 Willow Creek Rd, Madison, WI 53703", category: "ADDRESS" },
      { text: "Clara Oswald", category: "PERSON" },
    ],
  },
  {
    domain: "Medical",
    title: "Radiology Referral Order",
    text: "Referred patient Sofia Alvarez on 2026-03-28. Contact (555) 014-9932 or sofia.alvarez@example.com. SSN 567-89-0123. Home: 49 Maple Terrace, Miami, FL 33131. Chart ID CHT-5519.",
    entities: [
      { text: "Sofia Alvarez", category: "PERSON" },
      { text: "2026-03-28", category: "DATE" },
      { text: "(555) 014-9932", category: "PHONE" },
      { text: "sofia.alvarez@example.com", category: "EMAIL" },
      { text: "567-89-0123", category: "SSN" },
      { text: "49 Maple Terrace, Miami, FL 33131", category: "ADDRESS" },
      { text: "CHT-5519", category: "QUASI_ID" },
    ],
  },
  {
    domain: "Medical",
    title: "Cardiology Discharge Summary",
    text: "Patient Samuel Okafor discharged 2026-02-17. Follow-up via 555-018-7712, samuel.okafor@example.net. Residence: 820 Beacon Street, Brookline, MA 02446. MRN-449012.",
    entities: [
      { text: "Samuel Okafor", category: "PERSON" },
      { text: "2026-02-17", category: "DATE" },
      { text: "555-018-7712", category: "PHONE" },
      { text: "samuel.okafor@example.net", category: "EMAIL" },
      { text: "820 Beacon Street, Brookline, MA 02446", category: "ADDRESS" },
      { text: "MRN-449012", category: "QUASI_ID" },
    ],
  },
  {
    domain: "Medical",
    title: "Allergy Clinic Consultation",
    text: "Consultation for Mei-Ling Zhou on 2026-05-14. Email mei.zhou@example.org, phone 555-012-3349. Address: 710 Sunset Blvd, Los Angeles, CA 90028. Insurance Member ID INS-99204.",
    entities: [
      { text: "Mei-Ling Zhou", category: "PERSON" },
      { text: "2026-05-14", category: "DATE" },
      { text: "mei.zhou@example.org", category: "EMAIL" },
      { text: "555-012-3349", category: "PHONE" },
      { text: "710 Sunset Blvd, Los Angeles, CA 90028", category: "ADDRESS" },
      { text: "INS-99204", category: "QUASI_ID" },
    ],
  },
  {
    domain: "Medical",
    title: "Physical Therapy Progress Log",
    text: "Client Benjamin Carter seen on 2026-06-03. Phone 555-019-4418, ben.carter@example.com. Resides at 332 Chestnut St, Philadelphia, PA 19106. Case PT-6041.",
    entities: [
      { text: "Benjamin Carter", category: "PERSON" },
      { text: "2026-06-03", category: "DATE" },
      { text: "555-019-4418", category: "PHONE" },
      { text: "ben.carter@example.com", category: "EMAIL" },
      { text: "332 Chestnut St, Philadelphia, PA 19106", category: "ADDRESS" },
      { text: "PT-6041", category: "QUASI_ID" },
    ],
  },
  {
    domain: "Medical",
    title: "Laboratory Specimen Report",
    text: "Specimen collected for Evelyn Brooks on 2026-07-21. SSN 678-90-1234. Contact 555-016-1189 or evelyn.brooks@example.org. Address: 18 Highland Ave, Columbus, OH 43215. Lab ID LAB-3088.",
    entities: [
      { text: "Evelyn Brooks", category: "PERSON" },
      { text: "2026-07-21", category: "DATE" },
      { text: "678-90-1234", category: "SSN" },
      { text: "555-016-1189", category: "PHONE" },
      { text: "evelyn.brooks@example.org", category: "EMAIL" },
      { text: "18 Highland Ave, Columbus, OH 43215", category: "ADDRESS" },
      { text: "LAB-3088", category: "QUASI_ID" },
    ],
  },
  {
    domain: "Medical",
    title: "Telehealth Visit Transcript",
    text: "Patient Gabriel Silva connected from 198.51.100.42 on 2026-09-02. Email gabriel.silva@example.net, phone 555-013-8876. Address: 520 Riverfront Dr, Phoenix, AZ 85004.",
    entities: [
      { text: "Gabriel Silva", category: "PERSON" },
      { text: "198.51.100.42", category: "IP_ADDRESS" },
      { text: "2026-09-02", category: "DATE" },
      { text: "gabriel.silva@example.net", category: "EMAIL" },
      { text: "555-013-8876", category: "PHONE" },
      { text: "520 Riverfront Dr, Phoenix, AZ 85004", category: "ADDRESS" },
    ],
  },
  {
    domain: "Medical",
    title: "Pharmacy Prior Authorization",
    text: "Authorization for Grace Kim dated 2026-10-11. Phone (555) 017-5501, email grace.kim@example.com. Address: 94 Magnolia St, Charlotte, NC 28202. Rx Group RX-7740.",
    entities: [
      { text: "Grace Kim", category: "PERSON" },
      { text: "2026-10-11", category: "DATE" },
      { text: "(555) 017-5501", category: "PHONE" },
      { text: "grace.kim@example.com", category: "EMAIL" },
      { text: "94 Magnolia St, Charlotte, NC 28202", category: "ADDRESS" },
      { text: "RX-7740", category: "QUASI_ID" },
    ],
  },
  // Legal (7)
  {
    domain: "Legal",
    title: "Incident Witness Deposition",
    text: "Witness Jonathan Mercer deposed on 2026-03-07. Contact: j.mercer@example.org, 555-011-9043. Residence: 401 Liberty Plaza, Newark, NJ 07102. Docket CASE-2026-119.",
    entities: [
      { text: "Jonathan Mercer", category: "PERSON" },
      { text: "2026-03-07", category: "DATE" },
      { text: "j.mercer@example.org", category: "EMAIL" },
      { text: "555-011-9043", category: "PHONE" },
      { text: "401 Liberty Plaza, Newark, NJ 07102", category: "ADDRESS" },
      { text: "CASE-2026-119", category: "QUASI_ID" },
    ],
  },
  {
    domain: "Legal",
    title: "Non-Disclosure Agreement",
    text: "Executed between Krypton Labs and Rachel Green on 2026-04-16. Notice email: rachel.green@example.com, phone 555-015-7731. Address: 255 Park Row, New York, NY 10038. SSN 789-01-2345.",
    entities: [
      { text: "Rachel Green", category: "PERSON" },
      { text: "2026-04-16", category: "DATE" },
      { text: "rachel.green@example.com", category: "EMAIL" },
      { text: "555-015-7731", category: "PHONE" },
      { text: "255 Park Row, New York, NY 10038", category: "ADDRESS" },
      { text: "789-01-2345", category: "SSN" },
    ],
  },
  {
    domain: "Legal",
    title: "Subpoena Compliance Notice",
    text: "Issued to Daniel Cho on 2026-05-25 regarding server access from 203.0.113.88. Email daniel.cho@example.net, tel 555-018-2210. Address: 612 Market St, San Francisco, CA 94105.",
    entities: [
      { text: "Daniel Cho", category: "PERSON" },
      { text: "2026-05-25", category: "DATE" },
      { text: "203.0.113.88", category: "IP_ADDRESS" },
      { text: "daniel.cho@example.net", category: "EMAIL" },
      { text: "555-018-2210", category: "PHONE" },
      { text: "612 Market St, San Francisco, CA 94105", category: "ADDRESS" },
    ],
  },
  {
    domain: "Legal",
    title: "Settlement Release Agreement",
    text: "Claimant Olivia Bennett (olivia.bennett@example.org, 555-012-6640) signed on 2026-06-30. Address: 140 Beacon Hill Rd, Richmond, VA 23219. Claim Ref CLM-8832.",
    entities: [
      { text: "Olivia Bennett", category: "PERSON" },
      { text: "olivia.bennett@example.org", category: "EMAIL" },
      { text: "555-012-6640", category: "PHONE" },
      { text: "2026-06-30", category: "DATE" },
      { text: "140 Beacon Hill Rd, Richmond, VA 23219", category: "ADDRESS" },
      { text: "CLM-8832", category: "QUASI_ID" },
    ],
  },
  {
    domain: "Legal",
    title: "Data Breach Notification",
    text: "Affected individual Thomas Wright notified on 2026-08-04. Email thomas.wright@example.com, phone 555-014-3198. SSN 890-12-3456. Mailing: 890 Elm Street, Dallas, TX 75201.",
    entities: [
      { text: "Thomas Wright", category: "PERSON" },
      { text: "2026-08-04", category: "DATE" },
      { text: "thomas.wright@example.com", category: "EMAIL" },
      { text: "555-014-3198", category: "PHONE" },
      { text: "890-12-3456", category: "SSN" },
      { text: "890 Elm Street, Dallas, TX 75201", category: "ADDRESS" },
    ],
  },
  {
    domain: "Legal",
    title: "Trademark Assignment Deed",
    text: "Assignor Laura Martinez (laura.martinez@example.org) executed deed on 2026-09-15. Phone 555-019-7705. Address: 55 Congress Ave, Austin, TX 78701. Filing TM-4410.",
    entities: [
      { text: "Laura Martinez", category: "PERSON" },
      { text: "laura.martinez@example.org", category: "EMAIL" },
      { text: "2026-09-15", category: "DATE" },
      { text: "555-019-7705", category: "PHONE" },
      { text: "55 Congress Ave, Austin, TX 78701", category: "ADDRESS" },
      { text: "TM-4410", category: "QUASI_ID" },
    ],
  },
  {
    domain: "Legal",
    title: "Power of Attorney Filing",
    text: "Principal Henry Wallace appointed agent on 2026-10-20. Contact 555-016-4092, henry.wallace@example.net. Address: 310 Peachtree St, Atlanta, GA 30303. Docket POA-9021.",
    entities: [
      { text: "Henry Wallace", category: "PERSON" },
      { text: "2026-10-20", category: "DATE" },
      { text: "555-016-4092", category: "PHONE" },
      { text: "henry.wallace@example.net", category: "EMAIL" },
      { text: "310 Peachtree St, Atlanta, GA 30303", category: "ADDRESS" },
      { text: "POA-9021", category: "QUASI_ID" },
    ],
  },
  // Customer Support (7)
  {
    domain: "Customer Support",
    title: "Billing Dispute Ticket",
    text: "Customer Kevin Patel reported duplicate charge on 2026-03-19. Email kevin.patel@example.com, phone 555-011-3829. Ship-to: 224 Broadway, Seattle, WA 98101. Ticket TKT-5510.",
    entities: [
      { text: "Kevin Patel", category: "PERSON" },
      { text: "2026-03-19", category: "DATE" },
      { text: "kevin.patel@example.com", category: "EMAIL" },
      { text: "555-011-3829", category: "PHONE" },
      { text: "224 Broadway, Seattle, WA 98101", category: "ADDRESS" },
      { text: "TKT-5510", category: "QUASI_ID" },
    ],
  },
  {
    domain: "Customer Support",
    title: "Account Recovery Escalation",
    text: "User Amanda Foster requested MFA reset on 2026-04-22 from IP 192.0.2.99. Email amanda.foster@example.org, tel (555) 018-6102. Address: 78 Oak St, Chicago, IL 60611.",
    entities: [
      { text: "Amanda Foster", category: "PERSON" },
      { text: "2026-04-22", category: "DATE" },
      { text: "192.0.2.99", category: "IP_ADDRESS" },
      { text: "amanda.foster@example.org", category: "EMAIL" },
      { text: "(555) 018-6102", category: "PHONE" },
      { text: "78 Oak St, Chicago, IL 60611", category: "ADDRESS" },
    ],
  },
  {
    domain: "Customer Support",
    title: "Warranty Replacement Claim",
    text: "Claimant Carlos Mendez (carlos.mendez@example.net, 555-015-9940) filed on 2026-05-08. Return address: 509 Cedar St, Houston, TX 77002. Serial SN-88410.",
    entities: [
      { text: "Carlos Mendez", category: "PERSON" },
      { text: "carlos.mendez@example.net", category: "EMAIL" },
      { text: "555-015-9940", category: "PHONE" },
      { text: "2026-05-08", category: "DATE" },
      { text: "509 Cedar St, Houston, TX 77002", category: "ADDRESS" },
      { text: "SN-88410", category: "QUASI_ID" },
    ],
  },
  {
    domain: "Customer Support",
    title: "Subscription Cancellation Log",
    text: "Subscriber Rebecca Lin cancelled on 2026-06-14. Email rebecca.lin@example.com, phone 555-013-2041. Billing address: 915 Lincoln Rd, Miami Beach, FL 33139. Account ACCT-3109.",
    entities: [
      { text: "Rebecca Lin", category: "PERSON" },
      { text: "2026-06-14", category: "DATE" },
      { text: "rebecca.lin@example.com", category: "EMAIL" },
      { text: "555-013-2041", category: "PHONE" },
      { text: "915 Lincoln Rd, Miami Beach, FL 33139", category: "ADDRESS" },
      { text: "ACCT-3109", category: "QUASI_ID" },
    ],
  },
  {
    domain: "Customer Support",
    title: "Fraud Alert Investigation",
    text: "Alert triggered for Steven Baker on 2026-07-29. Login IP 198.51.100.77. Phone 555-017-4430, email steven.baker@example.org. Address: 44 State St, Albany, NY 12207.",
    entities: [
      { text: "Steven Baker", category: "PERSON" },
      { text: "2026-07-29", category: "DATE" },
      { text: "198.51.100.77", category: "IP_ADDRESS" },
      { text: "555-017-4430", category: "PHONE" },
      { text: "steven.baker@example.org", category: "EMAIL" },
      { text: "44 State St, Albany, NY 12207", category: "ADDRESS" },
    ],
  },
  {
    domain: "Customer Support",
    title: "Shipping Address Correction",
    text: "Order updated for Emily Watson on 2026-08-19. Email emily.watson@example.net, phone 555-012-8854. New destination: 180 Pearl St, Boulder, CO 80302. Order ORD-6623.",
    entities: [
      { text: "Emily Watson", category: "PERSON" },
      { text: "2026-08-19", category: "DATE" },
      { text: "emily.watson@example.net", category: "EMAIL" },
      { text: "555-012-8854", category: "PHONE" },
      { text: "180 Pearl St, Boulder, CO 80302", category: "ADDRESS" },
      { text: "ORD-6623", category: "QUASI_ID" },
    ],
  },
  {
    domain: "Customer Support",
    title: "Enterprise Onboarding Ticket",
    text: "Primary admin Robert Taylor (robert.taylor@example.com, 555-019-1127) onboarded 2026-09-25. Office: 700 Congress Ave, Austin, TX 78701. Tenant ID TNT-2094.",
    entities: [
      { text: "Robert Taylor", category: "PERSON" },
      { text: "robert.taylor@example.com", category: "EMAIL" },
      { text: "555-019-1127", category: "PHONE" },
      { text: "2026-09-25", category: "DATE" },
      { text: "700 Congress Ave, Austin, TX 78701", category: "ADDRESS" },
      { text: "TNT-2094", category: "QUASI_ID" },
    ],
  },
];

const docs: SyntheticDoc[] = TEMPLATES.map((tpl, index) => {
  const groundTruth: GroundTruthSpan[] = [];
  for (const ent of tpl.entities) {
    const startOffset = tpl.text.indexOf(ent.text);
    if (startOffset === -1) {
      throw new Error(`Entity "${ent.text}" not found in "${tpl.title}"`);
    }
    groundTruth.push({
      text: ent.text,
      category: ent.category,
      startOffset,
      endOffset: startOffset + ent.text.length,
    });
  }
  return {
    id: `doc-${String(index + 1).padStart(2, "0")}`,
    domain: tpl.domain,
    title: tpl.title,
    text: tpl.text,
    groundTruth,
  };
});

const outDir = path.join(process.cwd(), "data");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "synthetic_docs.json"),
  JSON.stringify(docs, null, 2),
  "utf8"
);
console.log(`Generated ${docs.length} synthetic benchmark documents.`);
