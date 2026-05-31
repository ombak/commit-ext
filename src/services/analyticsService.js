const POSITIVE_KEYWORDS = [
  "bagus", "keren", "mantap", "suka", "love", "like", "good", "great",
  "awesome", "thanks", "terima kasih", "luar biasa", "top", "jos", "gas",
  "makasih", "helpful", "nice", "amazing", "excellent", "perfect", "best",
  "super", "oke", "setuju", "agree", "wow", "kece", "gokil", "bermanfaat",
  "informatif", "menginspirasi", "sukses", "semangat", "recommended", "recommend",
];

const NEGATIVE_KEYWORDS = [
  "jelek", "buruk", "benci", "hate", "boring", "membosankan", "kecewa",
  "disappointed", "bad", "worst", "terrible", "awful", "stupid", "bodoh",
  "payah", "menyebalkan", "annoying", "gak suka", "ga suka", "tidak suka",
  "tidak bagus", "buang waktu", "waste", "sampah", "bohong", "tipu", "rugi",
];

export const analyzeSentiment = (comments) => {
  let positive = 0, negative = 0, neutral = 0;
  for (const c of comments) {
    const text = (c.snippet?.topLevelComment?.snippet?.textDisplay || "").toLowerCase();
    if (NEGATIVE_KEYWORDS.some((kw) => text.includes(kw))) negative++;
    else if (POSITIVE_KEYWORDS.some((kw) => text.includes(kw))) positive++;
    else neutral++;
  }
  return { positive, negative, neutral, total: comments.length };
};

export const getHourlyActivity = (comments) => {
  const hours = Array(24).fill(0);
  for (const c of comments) {
    const publishedAt = c.snippet?.topLevelComment?.snippet?.publishedAt;
    if (publishedAt) {
      hours[new Date(publishedAt).getHours()]++;
    }
  }
  return hours;
};

export const getPeakHour = (hourlyActivity) => {
  const max = Math.max(...hourlyActivity);
  if (max === 0) return null;
  return { hour: hourlyActivity.indexOf(max), count: max };
};

export const getCategoryDistribution = (comments, categories, commentCategories) => {
  const counts = {};
  for (const cat of categories) counts[cat.id] = 0;
  for (const c of comments) {
    const catId = commentCategories[c.id];
    if (catId && counts[catId] !== undefined) counts[catId]++;
  }
  return categories
    .map((cat) => ({ ...cat, count: counts[cat.id] || 0 }))
    .filter((cat) => cat.count > 0)
    .sort((a, b) => b.count - a.count);
};
