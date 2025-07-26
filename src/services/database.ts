
'use server';

import { db } from '@/lib/firebase-config';
import type { DailyResult } from '@/lib/types';
import { collection, query, where, getDocs, writeBatch, doc } from 'firebase/firestore';
import { format, parseISO } from 'date-fns';

const HISTORICAL_DATA_COLLECTION = 'historical_data';

export async function getCachedHistoricalData(startDate: string, endDate: string): Promise<DailyResult[]> {
  const q = query(
    collection(db, HISTORICAL_DATA_COLLECTION),
    where('date', '>=', startDate),
    where('date', '<=', endDate)
  );

  const querySnapshot = await getDocs(q);
  const data: DailyResult[] = [];
  querySnapshot.forEach((doc) => {
    data.push(doc.data() as DailyResult);
  });

  return data;
}

export async function saveHistoricalData(data: DailyResult[]): Promise<void> {
  if (data.length === 0) {
    return;
  }
  const batch = writeBatch(db);
  data.forEach((item) => {
    const docRef = doc(db, HISTORICAL_DATA_COLLECTION, item.date);
    batch.set(docRef, item);
  });

  await batch.commit();
}
