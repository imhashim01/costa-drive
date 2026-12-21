import { env } from '../config/env.js';
import { Booking } from '../models/Booking.js';
import { addDays, todayInZone, zonedToUtc } from '../utils/time.js';

export async function dashboardStats(_req, res) {
  const tz = env.BUSINESS_TIMEZONE;
  const today = todayInZone(tz);
  const startToday = zonedToUtc(today, '00:00', tz);
  const startTomorrow = zonedToUtc(addDays(today, 1), '00:00', tz);
  const now = new Date();
  const last30 = zonedToUtc(addDays(today, -29), '00:00', tz);

  const [byStatus, todayCount, upcomingCount, upcoming, recent, daily] = await Promise.all([
    Booking.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Booking.countDocuments({ pickupAt: { $gte: startToday, $lt: startTomorrow }, status: { $in: ['pending', 'confirmed', 'completed'] } }),
    Booking.countDocuments({ pickupAt: { $gte: now }, status: { $in: ['pending', 'confirmed'] } }),
    Booking.find({ pickupAt: { $gte: now }, status: { $in: ['pending', 'confirmed'] } })
      .sort({ pickupAt: 1 })
      .limit(8)
      .select('reference status customer.name pickup destination date time passengers'),
    Booking.find().sort({ createdAt: -1 }).limit(6).select('reference status customer.name pickup destination date time createdAt'),
    Booking.aggregate([
      { $match: { createdAt: { $gte: last30 } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: tz } }, n: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const counts = Object.fromEntries(['pending', 'confirmed', 'rejected', 'cancelled', 'completed'].map((s) => [s, 0]));
  for (const r of byStatus) counts[r._id] = r.n;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  const dailyMap = Object.fromEntries(daily.map((d) => [d._id, d.n]));
  const last30Days = Array.from({ length: 30 }, (_, i) => {
    const d = addDays(today, i - 29);
    return { date: d, count: dailyMap[d] || 0 };
  });

  res.json({ total, ...counts, today: todayCount, upcoming: upcomingCount, nextBookings: upcoming, recentBookings: recent, last30Days });
}
