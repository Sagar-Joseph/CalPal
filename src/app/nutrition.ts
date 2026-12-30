export type Goal = 'bulk' | 'lose_weight' | 'maintain';
export type Activity = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type EstimateSex = 'male' | 'female';
const activityMultiplier: Record<Activity, number> = {
  sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9
};
export interface ProfileInput {
  name: string; age: number; height: number; weight: number;
  estimateSex: EstimateSex; goal: Goal; activityLevel: Activity; manualTarget?: number | null;
}
export interface UserProfile extends ProfileInput { tdee: number; targetCalories: number; }
export interface MealInput { mealName: string; calories: number; protein: number; timestamp: Date; }
export interface MealEntry extends MealInput { id: string; }
export const validNumber = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

export function calculateProfile(input: ProfileInput): UserProfile {
  const name = input.name?.trim();
  if (!name || name.length > 60 || !validNumber(input.age, 18, 100) || !Number.isInteger(input.age) ||
      !validNumber(input.height, 120, 250) || !validNumber(input.weight, 30, 300) ||
      !['male','female'].includes(input.estimateSex) || !['bulk','lose_weight','maintain'].includes(input.goal) ||
      !Object.hasOwn(activityMultiplier, input.activityLevel)) throw new Error('Check your profile values.');
  const bmr = 10 * input.weight + 6.25 * input.height - 5 * input.age + (input.estimateSex === 'male' ? 5 : -161);
  const tdee = Math.round(bmr * activityMultiplier[input.activityLevel]);
  if (!Number.isFinite(tdee) || tdee <= 0) throw new Error('Unable to estimate maintenance calories.');
  const manualTarget = input.manualTarget ?? null;
  if (manualTarget !== null && (!validNumber(manualTarget, 1, 15000) || !Number.isInteger(manualTarget))) {
    throw new Error('Enter a valid whole-number calorie target.');
  }
  // This calculator estimates maintenance, not a prescribed weight-loss or gain diet.
  return { name, age: input.age, height: input.height, weight: input.weight, estimateSex: input.estimateSex, goal: input.goal, activityLevel: input.activityLevel, manualTarget, tdee, targetCalories: manualTarget ?? tdee };
}

export function validateMeal(input: MealInput): MealInput {
  const mealName = input.mealName?.trim();
  if (!mealName || mealName.length > 100 || !validNumber(input.calories, 1, 15000) ||
      !validNumber(input.protein, 0, 1000) || !(input.timestamp instanceof Date) ||
      !Number.isFinite(input.timestamp.valueOf())) throw new Error('Check meal name, calories and protein.');
  return { mealName, calories: input.calories, protein: input.protein, timestamp: new Date(input.timestamp) };
}
export function dailyTotals(entries: MealEntry[]) {
  return entries.reduce((sum, meal) => ({
    calories: sum.calories + meal.calories, protein: sum.protein + meal.protein
  }), { calories: 0, protein: 0 });
}
