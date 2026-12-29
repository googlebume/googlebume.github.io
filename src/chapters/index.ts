import type { Chapter } from '../field/types';
import { hero } from './hero';
import { marichka } from './marichka';
import { perekonai } from './perekonai';
import { birdmember } from './birdmember';
import { avg } from './avg';
import { vidblysk } from './vidblysk';
import { numbers } from './numbers';
import { contact } from './contact';

/** The key is the value of `data-scene` in the page */
export const chapters: Record<string, Chapter> = { hero, marichka, perekonai, birdmember, avg, vidblysk, numbers, contact };
