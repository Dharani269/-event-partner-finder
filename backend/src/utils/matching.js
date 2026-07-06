/**
 * Skill-based matching algorithm
 * Returns a score 0-100 representing compatibility
 */
const calculateMatchScore = (userSkills = [], eventSkills = [], experienceLevel = 'beginner') => {
  if (!eventSkills.length) return 50;

  const userSet = new Set(userSkills.map(s => s.toLowerCase()));
  const eventSet = new Set(eventSkills.map(s => s.toLowerCase()));

  const matched = [...eventSet].filter(s => userSet.has(s)).length;
  const skillScore = (matched / eventSet.size) * 70; // 70% weight on skills

  const expBonus = { beginner: 0, intermediate: 15, advanced: 30 }[experienceLevel] || 0;

  return Math.min(100, Math.round(skillScore + expBonus));
};

/**
 * Predict team success based on skill coverage and experience diversity
 */
const predictTeamSuccess = (members = [], requiredSkills = []) => {
  if (!members.length) return { score: 0, label: 'No Team' };

  const allSkills = new Set(members.flatMap(m => (m.skills || []).map(s => s.toLowerCase())));
  const required = new Set(requiredSkills.map(s => s.toLowerCase()));
  const coverage = required.size ? [...required].filter(s => allSkills.has(s)).length / required.size : 1;

  const expLevels = members.map(m => ({ beginner: 1, intermediate: 2, advanced: 3 }[m.experience_level] || 1));
  const avgExp = expLevels.reduce((a, b) => a + b, 0) / expLevels.length;
  const diversity = new Set(expLevels).size / 3;

  const score = Math.round((coverage * 60) + (avgExp / 3 * 25) + (diversity * 15));
  const label = score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : score >= 40 ? 'Fair' : 'Needs Work';

  return { score, label, coverage: Math.round(coverage * 100) };
};

/**
 * Find best teammate suggestions for an event
 */
const rankCandidates = (candidates, requiredSkills, availability) => {
  return candidates
    .map(c => ({
      ...c,
      matchScore: calculateMatchScore(c.skills, requiredSkills, c.experience_level),
      availabilityMatch: !availability || c.availability === availability
    }))
    .sort((a, b) => b.matchScore - a.matchScore);
};

module.exports = { calculateMatchScore, predictTeamSuccess, rankCandidates };
