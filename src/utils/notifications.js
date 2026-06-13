import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';

export async function createNotification(userId, type, title, message) {
  if (!userId) return;
  await addDoc(collection(db, 'notifications'), {
    userId,
    type,
    title,
    message,
    read: false,
    createdAt: new Date(),
  });
}
