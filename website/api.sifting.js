
export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const key = process.env.SIFTING_API_KEY;

  if (!key) {
    return res.status(500).json({ error: "Missing API key" });
  }

  const symbol = String(req.query.symbol || "XAUUSD").toUpperCase();
  const interval = String(req.query.interval || "1m");

  const markets = {
    XAUUSD: "commodities",
    XAGUSD: "commodities",
    EURUSD: "forex",
    GBPUSD: "forex",
    USDJPY: "forex",
    BTCUSD: "crypto",
    ETHUSD: "crypto"
  };

  const venue = markets[symbol];

  if (!venue) {
    return res.status(400).json({ error: "Unsupported symbol" });
  }

  const intervals = [
    "1m", "5m", "15m", "30m",
    "1h", "1d", "1w", "1mo"
  ];

  if (!intervals.includes(interval)) {
    return res.status(400).json({
      error: "Historical interval not supported"
    });
  }

  try {
    const url = new URL(
      `https://api.sifting.io/v1/hist/${venue}/${symbol}/bars`
    );

    url.searchParams.set("interval", interval);
    url.searchParams.set("limit", "300");

    const response = await fetch(url, {
      headers: {
        "X-API-Key": key,
        "Accept-Encoding": "gzip"
      }
    });

    const result = await response.json();

    if (!response.ok) {
      return res.status(response.status).json(result);
    }

    const candles = (result.data || [])
      .map(bar => ({
        time: Math.floor(Number(bar.t) / 1000),
        open: Number(bar.o),
        high: Number(bar.h),
        low: Number(bar.l),
        close: Number(bar.c)
      }))
      .filter(bar =>
        Number.isFinite(bar.time) &&
        Number.isFinite(bar.open) &&
        Number.isFinite(bar.high) &&
        Number.isFinite(bar.low) &&
        Number.isFinite(bar.close)
      );

    return res.status(200).json({
      success: true,
      symbol,
      interval,
      candles
    });

  } catch (error) {
    return res.status(500).json({
      error: "Market data connection failed"
    });
  }
}

