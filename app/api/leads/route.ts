import { NextRequest, NextResponse } from "next/server";
import { insertLead, getLeads, updateLead } from "@/lib/admin-data";
import { getAdminFromRequest } from "@/lib/auth";

const CRM_USER_ID = process.env.CRM_ENQ_USER_ID || process.env.CRM_USER_ID || "";
const CRM_PASSWORD =
  process.env.CRM_ENQ_PASSWORD || process.env.CRM_PASSWORD || "";
const PUJARIWALA_API_KEY =
  process.env.CRM_ENQ_BOOKS_KEY ||
  process.env.ENQ_BOOKS_KEY ||
  process.env.PUJARIWALA_API_KEY ||
  "";
const PUJARIWALA_API_URL =
  process.env.PUJARIWALA_API_URL ||
  "https://pujariwala.in/bai_crm_api_integrate/bai_crm_website_lead_post";

const ENQBOOKS_API_URL =
  process.env.CRM_ENQ_API_URL ||
  "https://edukyu.enqbooks.com/enqbooks_api/api/Crm_leads_insert";
const ENQBOOKS_API_METHOD = (process.env.CRM_ENQ_API_METHOD || "POST").toUpperCase();
const ENQBOOKS_ENABLED = (process.env.CRM_ENQ_ENABLED || "false").toLowerCase() === "true";

// Comprehensive program name to CRM ID mapping from Edukyu CRM
const PROGRAM_MAPPING: Record<string, string> = {
  // Core IGNOU UG Programs
  "BCA": "P0039",
  "Bachelor of Computer Applications": "P0039",
  "Bachelor of Computer Applications (BCA)": "P0039",
  "BCA (Computer Applications)": "P0039",
  "BCOM": "P0038",
  "Bachelor of Commerce": "P0038",
  "BCom": "P0038",
  "B.Com": "P0038",
  "B.Com (Commerce)": "P0038",
  "B.Com (General)": "P0038",
  "BA": "P0062",
  "Bachelor of Arts": "P0062",
  "Bachelor of Arts (BA)": "P0062",
  "B.A": "P0062",
  "B.A. (Arts & Humanities)": "P0062",
  "B.A. (General)": "P0062",
  "BBA": "P0016",
  "Bachelor of Business Administration": "P0016",
  "BMS": "P0020",
  "Bachelor of Management Studies": "P0020",
  "BSC": "P0072",
  "B.Sc": "P0072",
  "BSc": "P0072",
  "Bachelor of Science": "P0072",
  "B.Sc (Bachelor of Science)": "P0072",
  "BLIS": "P0072",
  "BLISc": "P0072",
  "Bachelor of Library and Information Science": "P0072",
  "BLIS (Library Science)": "P0072",
  "BSW": "P0062",
  "Bachelor of Social Work": "P0062",
  "BSW (Social Work)": "P0062",
  "BTech": "P0072",
  "B.Tech": "P0072",

  // Core IGNOU PG Programs
  "MCA": "P0039",
  "Master of Computer Applications": "P0039",
  "Master of Computer Applications (MCA)": "P0039",
  "MCA (Master of Computer Applications)": "P0039",
  "MCOM": "P0034",
  "MCom": "P0034",
  "M.Com": "P0034",
  "Master of Commerce": "P0034",
  "M.Com (Master of Commerce)": "P0034",
  "MA": "P0330",
  "MEG": "P0330",
  "Master of Arts": "P0330",
  "M.A": "P0330",
  "M.A. English (MEG)": "P0330",
  "M.A. Hindi (MHD)": "P0330",
  "M.A. Political Science (MPS)": "P0330",
  "M.A. History (MAH)": "P0330",
  "M.A. Sociology (MSO)": "P0330",
  "M.A. Economics (MEC)": "P0330",
  "M.A. Public Administration (MPA)": "P0330",
  "MLIS": "P0068",
  "MLISc": "P0068",
  "Master of Library and Information Science": "P0068",
  "MLIS (Library Science)": "P0068",
  "MSW": "P0062",
  "Master of Social Work": "P0062",
  "MJMC": "P0035",
  "MAJMC": "P0035",
  "Master of Journalism and Mass Communication": "P0035",
  "MA (JMC)": "P0035",

  // Core IGNOU MBA & Specializations
  "MBA": "P0314",
  "Master of Business Administration": "P0314",
  "Master of Business Administration (MBA)": "P0314",
  "Distance MBA": "P0314",
  "Online MBA": "P0314",
  "100% Online MBA": "P0314",
  "MBA (General Management)": "P0040",
  "MBA in General Management": "P0040",
  "MBA in Banking & Finance (MPB)": "P0007",
  "MPB": "P0007",
  "MBA (Banking & Finance)": "P0007",
  "MBA in Finance": "P0007",
  "MBA (FM) Finance Management": "P0007",
  "MBA in Human Resource (HRM)": "P0006",
  "MBA (HRM) Human Resource Management": "P0006",
  "MBA in Marketing Management": "P0005",
  "MBA (MM) Marketing Management": "P0005",
  "MBA in Operations Management": "P0010",
  "MBA (OM) Operations Management": "P0010",
  "MBA in Information Technology": "P0008",
  "MBA (ITM) Information Technology": "P0008",
  "MBA in Business Analytics": "P0002",
  "MBA (BAM) Business Analytics Management": "P0002",
  "MBA (BA) Business Analytics": "P0043",
  "MBA in Project Management": "P0009",
  "MBA (PM) Project Management": "P0009",
  "MBA in International Business": "P0012",
  "MBA (IBM) International Business Management": "P0012",
  "MBA in Supply Chain Management": "P0028",
  "MBA (SCM) Supply Chain Management": "P0028",
  "MBA in Retail Management": "P0027",
  "MBA (RM) Retail Management": "P0027",
  "MBA in Hospital Administration": "P0281",
  "MBA (HM) Healthcare Management": "P0281",
};

function resolveProgramId(courseName?: string): string {
  if (!courseName) return "SD00000002";
  const trimmed = courseName.trim();
  if (PROGRAM_MAPPING[trimmed]) return PROGRAM_MAPPING[trimmed];

  const lower = trimmed.toLowerCase();
  for (const [key, code] of Object.entries(PROGRAM_MAPPING)) {
    if (lower === key.toLowerCase() || lower.includes(key.toLowerCase())) {
      return code;
    }
  }
  return "SD00000002";
}

function sanitizeText(val: unknown): string {
  if (typeof val !== "string") return String(val || "").trim();
  return val.replace(/[\r\n\t]+/g, " ").trim().substring(0, 250);
}

function withTimeout<T>(promise: Promise<T>, ms: number = 2000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms)
    ),
  ]);
}

// ---------------- GET /api/leads ----------------
export async function GET(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const limit = Number(searchParams.get("limit")) || 100;
    const search = searchParams.get("search") || undefined;
    const course = searchParams.get("course") || undefined;

    const leads = await getLeads({ limit, search, course });
    return NextResponse.json({ success: true, count: leads.length, leads });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Failed to retrieve leads.",
      },
      { status: 500 }
    );
  }
}

async function parseLeadRequestBody(req: NextRequest): Promise<Record<string, unknown>> {
  const contentType = (req.headers.get("content-type") || "").toLowerCase();

  if (
    contentType.includes("application/x-www-form-urlencoded") ||
    contentType.includes("multipart/form-data")
  ) {
    try {
      const formData = await req.formData();
      const parsed: Record<string, unknown> = {};
      for (const [key, value] of formData.entries()) {
        if (typeof value === "string") {
          parsed[key] = value;
        }
      }
      return parsed;
    } catch {
      return {};
    }
  }

  return await req.json().catch(() => ({}));
}

// ---------------- POST /api/leads ----------------
export async function POST(req: NextRequest) {
  try {
    const body = await parseLeadRequestBody(req);
    const name = sanitizeText(body.name || body.fullName || body.full_name);
    const rawMobile = String(body.mobile || body.phone || body.phone_number || "");
    const mobile = rawMobile.replace(/\D/g, "").slice(-10);
    const email = sanitizeText(body.email).toLowerCase();
    const course = sanitizeText(
      body.course || body.programme || body.program || "IGNOU Admission"
    );
    const city = sanitizeText(body.city || body.state || "Delhi (NCR)");
    const state = sanitizeText(body.state || body.city || "Delhi (NCR)");
    const university_name = sanitizeText(
      body.university_name || "Indira Gandhi National Open University (IGNOU)"
    );
    const university_code = sanitizeText(body.university_code || "IGNOU");
    const leadSource = sanitizeText(
      body.source && body.source !== "website_form"
        ? body.source
        : body.source_name || "Website Form"
    );
    const source_name = sanitizeText(body.source_name || "WS_IGNOU_EDU");
    const source_id = sanitizeText(body.source_id || "517");
    const supplier_id = sanitizeText(body.supplier_id || "");

    const referer = req.headers.get("referer") || "";
    const page_url = sanitizeText(
      body.page_url ||
        body.pageUrl ||
        referer ||
        (req.headers.get("host") ? `https://${req.headers.get("host")}` : "")
    );

    // Form Validation
    if (!name || name.length < 2) {
      return NextResponse.json(
        { success: false, message: "Please provide a valid full name." },
        { status: 400 }
      );
    }
    if (!mobile || mobile.length !== 10) {
      return NextResponse.json(
        { success: false, message: "Please provide a valid 10-digit mobile number." },
        { status: 400 }
      );
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, message: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    const prog_id = resolveProgramId(course);

    // 1. Prepare CRM Payload
    const crmPayload = {
      user_id: CRM_USER_ID,
      password: CRM_PASSWORD,
      name,
      mobile,
      email,
      city,
      university_name,
      university_code,
      prog_id,
      prog_name: course,
      enquiry_product: course,
      source_name,
      source_id,
      supplier_id,
      data_from: page_url,
      page_url,
      selected_challenges: body.selected_challenges || "",
    };

    // 2. Insert into Firestore First (Guarantees zero lead loss)
    let leadId = "";
    try {
      const res = await insertLead({
        name,
        mobile,
        email,
        city,
        state,
        course,
        programme: course,
        prog_id,
        university_name,
        university_code,
        source: leadSource,
        source_name,
        source_id,
        supplier_id,
        page_url,
        data_from: page_url,
        crm_status: "pending",
        status: "new",
      });
      leadId = res.id;
    } catch (fsErr) {
      console.error("[leads API] Failed to save lead locally/firestore:", fsErr);
    }

    // Also write to legacy enquiries collection in Firestore for dashboard compatibility
    try {
      const { getDb } = await import("@/lib/firebase-admin");
      const db = getDb();
      if (db) {
        await withTimeout(
          db.collection("enquiries").add({
            fullName: name,
            mobile,
            email,
            course,
            state,
            source: leadSource,
            status: "pending",
            createdAt: new Date().toISOString(),
          }),
          2000
        );
      }
    } catch {
      // Non-blocking
    }

    // 3. Forward to Pujariwala CRM API (Bai CRM)
    let crmSuccess = false;
    let crmLeadId = "";
    let crmMsg = "";

    if (CRM_USER_ID && CRM_PASSWORD && PUJARIWALA_API_KEY) {
      try {
        const crmRes = await fetch(PUJARIWALA_API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "ENQ-BOOKS-KEY": PUJARIWALA_API_KEY,
          },
          body: JSON.stringify(crmPayload),
        });

        const crmText = await crmRes.text();
        let crmData: { status?: string; lead_id?: string; message?: string } | null = null;
        try {
          crmData = JSON.parse(crmText) as {
            status?: string;
            lead_id?: string;
            message?: string;
          };
        } catch {}

        if (crmRes.ok && (crmData?.status === "success" || crmRes.status === 200)) {
          crmSuccess = true;
          crmLeadId = crmData?.lead_id || "";
          crmMsg = crmData?.message || "Lead data inserted successfully into CRM";
        } else {
          crmMsg = crmData?.message || crmText || `HTTP ${crmRes.status}`;
        }
      } catch (crmErr: unknown) {
        console.error("[leads API] Pujariwala CRM dispatch error:", crmErr);
        crmMsg =
          crmErr instanceof Error ? crmErr.message : "Network error while connecting to CRM";
      }
    } else {
      console.warn("[leads API] CRM credentials not configured in environment; skipping CRM dispatch.");
      crmMsg = "CRM credentials not configured";
    }

    // 4. Optional Enqbooks secondary forward
    if (ENQBOOKS_ENABLED) {
      try {
        await fetch(ENQBOOKS_API_URL, {
          method: ENQBOOKS_API_METHOD,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(crmPayload),
        });
      } catch (enqErr) {
        console.error("[leads API] Enqbooks CRM error:", enqErr);
      }
    }

    // 5. Update Firestore and local lead record with sync result
    if (leadId) {
      try {
        await updateLead(leadId, {
          crm_status: crmSuccess ? "synced" : "failed",
          crm_lead_id: crmLeadId || undefined,
          crm_response: crmMsg || undefined,
          synced_at: new Date().toISOString(),
        });
      } catch (uErr) {
        console.error("[leads API] Could not update sync status:", uErr);
      }
    }

    if (!leadId && !crmSuccess) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Unable to save your enquiry right now. Please try again or call our helpline.",
        },
        {
          status: 502,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
    }

    console.log(
      `[IGNOU Lead Captured] Name: ${name}, Mobile: ${mobile}, Course: ${course}, Source: ${leadSource}, CRM Synced: ${crmSuccess}`
    );

    return NextResponse.json(
      {
        success: true,
        message:
          "Enquiry submitted successfully. An academic advisor from our team will connect with you shortly.",
        leadId,
        crmSynced: crmSuccess,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error: unknown) {
    console.error("[leads API] Unhandled exception:", error);
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to process lead submission.",
      },
      { status: 500 }
    );
  }
}
