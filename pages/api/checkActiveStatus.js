export default async function handler(req, res) {
  try {
    const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;
    const ACTIVE_MEMBER_SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID_ACTIVE;

    if (!GOOGLE_API_KEY || !ACTIVE_MEMBER_SPREADSHEET_ID) {
      return res.status(500).json({ error: "Missing required environment variables." });
    }

    // --- Helper: Normalize names for consistent matching ---
    const normalize = (str) =>
      str
        ?.trim()
        .replace(/\s+/g, " ") // collapse multiple spaces
        .replace(/[\u00A0\u200B\u200C\u200D\uFEFF]/g, "") // remove invisible chars
        .toLowerCase();

    // --- Fetch entire sheet ---
    const fetchSheet = async (spreadsheetId, range) => {
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}?key=${GOOGLE_API_KEY}`;
      const response = await fetch(url);
      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Failed to fetch sheet ${spreadsheetId}: ${text}`);
      }
      const data = await response.json();
      return data.values || [];
    };

    // Active members sheet: A1=Month(s), A2+=names, C=avg classes, D=status
    const sheetData = await fetchSheet(ACTIVE_MEMBER_SPREADSHEET_ID, "A:D");

    if (!sheetData.length) {
      return res.status(500).json({ error: "Active members sheet is empty." });
    }

    // --- Format months for message ---
    const monthCell = sheetData[0][0] || "";
    const months = monthCell.split(",").map(m => m.trim()).filter(Boolean);
    let formattedMonths = "";
    if (months.length > 1) {
      const lastMonth = months.pop();
      formattedMonths =
        months
          .map(m => m.charAt(0).toUpperCase() + m.slice(1))
          .join(", ") + ", and " + lastMonth.charAt(0).toUpperCase() + lastMonth.slice(1);
    } else if (months.length === 1) {
      formattedMonths = months[0].charAt(0).toUpperCase() + months[0].slice(1);
    } else {
      formattedMonths = "the period";
    }

    // --- Build student map for case-insensitive lookup ---
    const students = sheetData.slice(1).map(row => ({
      name: row[0] || "",
      avg: row[2] || "0",
      status: row[3] || "NOT ACTIVE",
    }));

    const studentMap = {};
    students.forEach(s => {
      studentMap[normalize(s.name)] = s;
    });

    // --- Accept name query param from frontend ---
    const queryName = normalize(req.query.name || "");
    if (!queryName) {
      return res.status(400).json({ error: "No name provided." });
    }

    const student = studentMap[queryName];
    if (!student) {
      return res.status(404).json({ message: "Student not found." });
    }

    // --- Parse status & avg classes ---
    const displayStatus = student.status.toUpperCase() === "ACTIVE" ? "ACTIVE" : "NOT ACTIVE";
    const avgClasses = parseFloat(student.avg.toString().replace(/,/g, "")) || 0;

    // --- Build message with "discounted" only for ACTIVE students ---
    const message = displayStatus === "ACTIVE"
      ? `Your status is ${displayStatus}. You averaged ${avgClasses.toFixed(
          2
        )} classes/month between ${formattedMonths}. The discounted performance series payment will be X.`
      : `Your status is ${displayStatus}. You averaged ${avgClasses.toFixed(
          2
        )} classes/month between ${formattedMonths}. The performance series payment will be X.`;

    // --- Return structured data for frontend ---
    return res.status(200).json({
      status: displayStatus,
      avgClasses,
      months: formattedMonths,
      message,
    });
  } catch (err) {
    console.error("checkActiveStatus error:", err);
    return res.status(500).json({ error: err.message || "Something went wrong." });
  }
}