import Notification from '../models/Notification.js';

/** Fire-and-forget notification creation — never blocks the main request. */
export async function notify({ user, type, title, message = '', link = '' }) {
  try {
    return await Notification.create({ user, type, title, message, link });
  } catch (err) {
    console.error('Notification failed:', err.message);
    return null;
  }
}

export async function notifyMany(users, payload) {
  return Promise.all(users.map((user) => notify({ ...payload, user })));
}
