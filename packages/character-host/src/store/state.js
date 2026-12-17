export function initialLifeState() {
  return {
    schema: 1,
    activity: 'idle',
    location: '自己的小屋',
    mood: {
      valence: 0.1, energy: 0.6, social: 0.5,
      attachment: 0.5, irritation: 0.1, boredom: 0.3, hunger: 0.4
    },
    baseline: {
      valence: 0.1, energy: 0.6, social: 0.5,
      attachment: 0.5, irritation: 0.1, boredom: 0.3, hunger: 0.4
    },
    lastPublicActionAt: null,
    dailyPublicActions: 0,
    processedEvents: []
  }
}

export function initialUserProfile(uid) {
  return {
    schema: 1, uid, affinity: 55, trust: 0.5, familiarity: 0,
    tier: 'neutral', interactions: 0, strikes: 0, ignoreUntil: null,
    boundaries: [], topics: [], dialogue: [], lastSeen: null,
    dmDay: '', dmRepliesToday: 0
  }
}
