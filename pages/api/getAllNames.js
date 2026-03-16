// pages/api/getAllNames.js
export default async function handler(req, res) {
  try {
    const API_KEY = process.env.GOOGLE_API_KEY;
    const SHEET_ID = process.env.GOOGLE_SHEET_ID_REGISTRATION;
    const RANGE = 'alphabetized registration names!A2:A1000';

    if (!API_KEY || !SHEET_ID) {
      return res.status(500).json({ error: 'Missing Google Sheets API key or Sheet ID' });
    }

    const response = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${encodeURIComponent(RANGE)}?key=${API_KEY}`
    );

    if (!response.ok) {
      const text = await response.text();
      console.error('Sheets API error:', response.status, text);
      return res.status(500).json({ error: 'Failed to fetch names from Google Sheets', details: text });
    }

    const data = await response.json();

    if (!data.values) {
      return res.status(200).json({ students: [] }); // No rows found
    }

    // Helper function to convert string to title case
    const toTitleCase = (str) =>
      str
        .toLowerCase()
        .split(' ')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');

    // Flatten the values, remove empty strings, and convert to title case
    const names = data.values
      .flat()
      .filter(Boolean)
      .map(toTitleCase);

    return res.status(200).json({ students: names });
  } catch (err) {
    console.error('Unexpected error in getAllNames API:', err);
    return res.status(500).json({ error: 'Unexpected server error', details: err.message });
  }
}