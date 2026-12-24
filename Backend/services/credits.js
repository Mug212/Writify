import mongoose from 'mongoose';
import User, { STARTING_CREDITS } from '../models/User.js';

// Must be longer than the AI timeout, or a request still in progress could be refunded
export const STALE_AFTER_MS = 5 * 60 * 1000;

/**
 * Holds one credit. Returns { id, credits }, or null if the user has none left.
 *
 * The balance check and the subtraction are one MongoDB operation, so two
 * requests can never both spend the last credit. The reservation lives in the
 * same document, so the balance and the record of it always change together.
 */
export const reserveCredit = async (userId) => {
  const id = new mongoose.Types.ObjectId();
  const user = await User.findOneAndUpdate(
    { _id: userId, credits: { $gte: 1 } },
    { $inc: { credits: -1 }, $push: { reservations: { _id: id, createdAt: new Date() } } },
    { new: true }
  );
  return user && { id, credits: user.credits };
};

/** Makes the charge final. Returns false if the reservation was already settled. */
export const chargeCredit = async (userId, reservationId) => {
  const result = await User.updateOne(
    { _id: userId, 'reservations._id': reservationId },
    { $pull: { reservations: { _id: reservationId } } }
  );
  return result.modifiedCount === 1;
};

/**
 * Gives the credit back. Safe to repeat: only the call that removes the
 * reservation also adds the credit. Returns whether this call did it.
 */
export const releaseCredit = async (userId, reservationId) => {
  const result = await User.updateOne(
    { _id: userId, 'reservations._id': reservationId },
    { $inc: { credits: 1 }, $pull: { reservations: { _id: reservationId } } }
  );
  return result.modifiedCount === 1;
};

/** Refunds reservations left behind when the server stopped in the middle of a request. */
export const releaseStaleCredits = async (userId, now = Date.now()) => {
  const user = await User.findById(userId).select('reservations');
  const stale = (user?.reservations ?? []).filter(
    (reservation) => now - reservation.createdAt.getTime() > STALE_AFTER_MS
  );
  for (const reservation of stale) {
    await releaseCredit(userId, reservation._id);
  }
};

/** Gives accounts created before credits existed their starting balance. */
export const backfillCredits = () =>
  User.updateMany({ credits: { $exists: false } }, { $set: { credits: STARTING_CREDITS } });
