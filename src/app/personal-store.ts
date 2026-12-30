import { MealEntry, MealInput, ProfileInput, UserProfile, calculateProfile, validateMeal } from './nutrition';

export const PERSONAL_KEY = 'calpal-personal-v1';
export interface PersonalRecord { version: 1; profile: UserProfile | null; meals: MealEntry[]; }
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function emptyRecord(): PersonalRecord { return {version:1, profile:null, meals:[]}; }
export function parsePersonalRecord(raw: string): PersonalRecord {
  let value: any;
  try { value = JSON.parse(raw); } catch { throw new Error('Saved data is unreadable. Export the raw backup before resetting it.'); }
  if (!value || value.version !== 1 || !Array.isArray(value.meals) || value.meals.length > 50000) {
    throw new Error('This is not a supported CalPal backup.');
  }
  const profile = value.profile === null ? null : calculateProfile(value.profile);
  const ids = new Set<string>();
  const meals = value.meals.map((item: any) => {
    if (typeof item?.id !== 'string' || item.id.length > 100 || !item.id || ids.has(item.id)) {
      throw new Error('Backup has invalid or duplicate meal IDs.');
    }
    ids.add(item.id);
    if (typeof item.timestamp !== 'string') throw new Error('Invalid meal timestamp.');
    return {...validateMeal({...item, timestamp:new Date(item.timestamp)}), id:item.id};
  });
  return {version:1, profile, meals};
}

export class PersonalStore {
  constructor(private readonly storage: Store, private readonly randomId: () => string = () => crypto.randomUUID()) {}
  load(): PersonalRecord {
    const raw = this.storage.getItem(PERSONAL_KEY);
    return raw === null ? emptyRecord() : parsePersonalRecord(raw);
  }
  private save(record: PersonalRecord) {
    // A failed quota/write must leave the previous record intact; no silent fallback.
    this.storage.setItem(PERSONAL_KEY, JSON.stringify(record));
  }
  saveProfile(profile: ProfileInput): void {
    const record = this.load(); record.profile = calculateProfile(profile); this.save(record);
  }
  addMeal(input: MealInput): MealEntry {
    const record = this.load(), meal = {...validateMeal(input), id:this.randomId()};
    if (record.meals.some(entry=>entry.id===meal.id)) throw new Error('Duplicate meal ID. Try again.');
    record.meals.push(meal); this.save(record); return meal;
  }
  deleteMeal(id: string): void {
    const record = this.load();
    record.meals = record.meals.filter(meal=>meal.id!==id); this.save(record);
  }
  updateMeal(id: string, input: MealInput): void {
    const record = this.load();
    const index = record.meals.findIndex(meal=>meal.id===id);
    if (index === -1) throw new Error('Meal not found.');
    record.meals[index] = {...validateMeal(input), id}; this.save(record);
  }
  backup(): string {
    // Return the exact stored bytes so even damaged records can be recovered manually.
    return this.storage.getItem(PERSONAL_KEY) ?? JSON.stringify(emptyRecord());
  }
  restore(raw: string): void {
    this.save(parsePersonalRecord(raw)); // validate fully before replacing anything
  }
  clear(): void { this.storage.removeItem(PERSONAL_KEY); }
}

export function localDateKey(date: Date): string {
  const year=date.getFullYear(), month=String(date.getMonth()+1).padStart(2,'0'), day=String(date.getDate()).padStart(2,'0');
  return year+'-'+month+'-'+day;
}

export function dateForMeal(key: string, now = new Date()): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) throw new Error('Choose a valid meal date.');
  if (key === localDateKey(now)) return new Date(now);
  const [year,month,day]=key.split('-').map(Number);
  const result=new Date(year,month-1,day,12,0,0,0);
  if (localDateKey(result)!==key || key>localDateKey(now)) throw new Error('Choose today or a past date.');
  return result;
}

export interface WeeklyDay { key:string; label:string; calories:number; protein:number; count:number; }
export function weeklySummary(entries: MealEntry[], end = new Date()) {
  const days: WeeklyDay[] = [];
  for(let offset=6;offset>=0;offset--){
    const date=new Date(end);date.setHours(12,0,0,0);date.setDate(date.getDate()-offset);
    const key=localDateKey(date), matching=entries.filter(meal=>localDateKey(meal.timestamp)===key);
    days.push({key,label:date.toLocaleDateString(undefined,{weekday:'short',day:'numeric'}),count:matching.length,
      calories:matching.reduce((s,m)=>s+m.calories,0),protein:matching.reduce((s,m)=>s+m.protein,0)});
  }
  const logged=days.filter(day=>day.count>0);
  const totals=logged.reduce((s,d)=>({calories:s.calories+d.calories,protein:s.protein+d.protein}),{calories:0,protein:0});
  return {days,loggedDays:logged.length,averageCalories:logged.length?Math.round(totals.calories/logged.length):0,
    averageProtein:logged.length?Math.round(totals.protein/logged.length*10)/10:0};
}
