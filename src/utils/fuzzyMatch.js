// Common name particles that should never count as a standalone match
const NAME_PARTICLES = new Set([
  'de', 'van', 'der', 'den', 'di', 'da', 'dos', 'das', 'del', 'della',
  'el', 'al', 'la', 'le', 'les', 'du', 'st', 'san', 'santa', 'sao',
  'jr', 'sr', 'von', 'ten', 'ter', 'te', 'op', 'ben', 'bin', 'ibn'
]);

function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Strip accents (é -> e, ñ -> n, ć -> c)
    .toLowerCase()
    .replace(/['’.-]/g, ' ')         // Treat apostrophes/hyphens/dots as spaces
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Levenshtein distance for fuzzy matching player names
function levenshteinDistance(s1, s2) {
  const m = s1.length;
  const n = s2.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  return dp[m][n];
}

export function findFuzzyPlayer(inputName, allPlayers) {
  const cleanInput = normalizeText(inputName);
  if (!cleanInput || !Array.isArray(allPlayers)) return null;

  // 1. Exact full-name match (works for any length, e.g. "R9", "Edu", "Pele")
  for (const player of allPlayers) {
    if (normalizeText(player.name) === cleanInput) {
      return { player, isExact: true };
    }
  }

  // Block standalone particles ("de", "van", etc.) and 1-2 letter fragments
  if (cleanInput.length < 3 || NAME_PARTICLES.has(cleanInput)) {
    return null;
  }

  // 2. Exact surname / compound surname match (e.g. "Salah", "Van Dijk", "De Bruyne")
  for (const player of allPlayers) {
    const targetName = normalizeText(player.name);
    const parts = targetName.split(' ');

    if (cleanInput.includes(' ')) {
      if (targetName.endsWith(` ${cleanInput}`)) {
        return { player, isExact: true };
      }
    } else {
      const hasExactPart = parts.some(
        (part) => !NAME_PARTICLES.has(part) && part.length >= 3 && part === cleanInput
      );
      if (hasExactPart) {
        return { player, isExact: true };
      }
    }
  }

  // 3. Fuzzy match (typos on full name or on a 4+ letter non-particle surname)
  let bestMatch = null;
  let highestSimilarity = 0;

  for (const player of allPlayers) {
    const targetName = normalizeText(player.name);

    // Full-name similarity
    const fullDist = levenshteinDistance(cleanInput, targetName);
    const fullMax = Math.max(cleanInput.length, targetName.length);
    let similarity = 1 - fullDist / fullMax;

    // Single-part typo similarity (only for 4+ letter inputs and non-particle parts)
    if (!cleanInput.includes(' ') && cleanInput.length >= 4) {
      const parts = targetName.split(' ');
      for (const part of parts) {
        if (NAME_PARTICLES.has(part) || part.length < 4) continue;
        const partDist = levenshteinDistance(cleanInput, part);
        const partMax = Math.max(cleanInput.length, part.length);
        const partSim = 1 - partDist / partMax;
        if (partSim >= 0.78 && partSim > similarity) {
          similarity = partSim;
        }
      }
    }

    if (similarity > highestSimilarity) {
      highestSimilarity = similarity;
      bestMatch = player;
    }
  }

  // Return as fuzzy match requiring confirmation if similarity >= 75%
  return highestSimilarity >= 0.75 ? { player: bestMatch, isExact: false } : null;
}