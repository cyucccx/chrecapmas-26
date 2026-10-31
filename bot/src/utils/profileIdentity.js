function getParticipantNames(profile) {
  return [...new Set([profile.participantName, profile.participantNames].flat(2)
    .filter((name) => typeof name === 'string' && name.trim())
    .map((name) => name.trim()))];
}
function profileEmails(id, data) {
  return [...new Set([data.email, ...(Array.isArray(data.emails) ? data.emails : []), id.includes('@') ? id : ''].filter((email) => typeof email === 'string' && email.trim()).map((email) => email.trim().toLowerCase()))];
}
module.exports = { profileEmails, getParticipantNames };
