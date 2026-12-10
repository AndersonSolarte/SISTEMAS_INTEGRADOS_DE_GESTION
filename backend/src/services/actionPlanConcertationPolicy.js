const CONCERTATION_TYPES = ['formulation', 'concertation'];
const isConcertationMeeting = (meeting) => Boolean(meeting)
  && (CONCERTATION_TYPES.includes(meeting.type || meeting.meeting_type)
    || (!meeting.type && !meeting.meeting_type && !meeting.monitoring_period_id));

const latestConcertationMeeting = (meetings = []) => meetings.filter(isConcertationMeeting)
  .sort((a, b) => new Date(b.starts_at || b.created_at || 0) - new Date(a.starts_at || a.created_at || 0))[0] || null;

module.exports = { CONCERTATION_TYPES, isConcertationMeeting, latestConcertationMeeting };
