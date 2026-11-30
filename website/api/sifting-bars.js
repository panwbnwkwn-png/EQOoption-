
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const API_KEY = process.env.SIFTING_API_KEY;

  if (!API_KEY) {
    return res.status(500).json({
      error: "SIFTING_API_KEY is missing in Vercel"
    });
  }

  const allowedSymbols = [
    "XAUUSD",
    "XAGUSD",
    "WTIUSD",
    "UKOUSD",
    "NATGAS"
  ];

  const allowedIntervals = [
    "1m",
    "5m",
    "15m",
    "30m",
    "1h",
    "1d"
  ];

  const symbol = String(req.query.symbol || "XAUUSD").toUpperCase();
  const interval = String(req.query.interval || "1m");

  if (!allowedSymbols.includes(symbol)) {
    return res.status(400).json({ error: "Unsupported symbol" });
  }

  if (!allowedIntervals.includes(interval)) {
    return res.status(400).json({ error: "Unsupported interval" });
  }

  try {
    const end = new Date();
    const start = new Date(end.getTime() - 48 * 60 * 60 * 1000);

    const url = new URL(
      `https://api.sifting.io/v1/hist/commodities/${symbol}/bars`
    );

    url.searchParams.set("start", start.toISOString());
    url.searchParams.set("end", end.toISOString());
    url.searchParams.set("interval", interval);
    url.searchParams.set("limit", "1000");

    const response = await fetch(url, {
      headers: {
        "X-API-Key": API_KEY,
        "Accept": "application/json"
      }
    });

    const body = await response.text();

    if (!response.ok) {
      return res.status(response.status).json({
        error: "SiftingIO request failed",
        details: body.slice(0, 1000)
      });
    }

    const result = JSON.parse(body);

    return res.status(200).json({
      data: result.data || result,
      source: "SiftingIO",
      symbol,
      interval,
      live: false
    });

  } catch (error) {
    return res.status(500).json({
      error: "Market data request failed",
      details: error.message
    });
  }
}

