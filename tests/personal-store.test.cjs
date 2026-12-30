const test=require('node:test'), assert=require('node:assert/strict');
const {PersonalStore, PERSONAL_KEY, parsePersonalRecord, localDateKey, dateForMeal, weeklySummary}=require('../.test-build/personal-store.js');
class MemoryStorage { constructor(){this.data=new Map()} getItem(k){return this.data.get(k)??null} setItem(k,v){this.data.set(k,v)} removeItem(k){this.data.delete(k)} }
const profile={name:'Test',age:25,height:175,weight:70,estimateSex:'male',goal:'bulk',activityLevel:'moderate',manualTarget:2800};
const meal={mealName:'Test meal',calories:300,protein:20,timestamp:new Date(2026,11,30,12)};
test('persistent local profile and meal reopen from same storage',()=>{
  const storage=new MemoryStorage();new PersonalStore(storage,()=> '1').saveProfile(profile);
  new PersonalStore(storage,()=> '1').addMeal(meal);
  const p=new PersonalStore(storage).load();
  assert.equal(p.profile.name,'Test');assert.equal(p.meals.length,1);assert.ok(p.meals[0].timestamp instanceof Date);
});
test('edit and remove only the selected meal',()=>{
  const storage=new MemoryStorage();let id=0;const store=new PersonalStore(storage,()=>String(++id));
  const a=store.addMeal(meal),b=store.addMeal(meal);store.updateMeal(a.id,{...meal,calories:500});
  assert.equal(store.load().meals[0].calories,500);store.deleteMeal(b.id);assert.equal(store.load().meals.length,1);
});
test('export and import retain dates; invalid backup preserves prior data',()=>{
  const storage=new MemoryStorage();const store=new PersonalStore(storage,()=> '1');store.saveProfile(profile);store.addMeal(meal);
  const raw=store.backup();assert.throws(()=>store.restore('{"version":2}'));assert.equal(store.backup(),raw);
  store.clear();store.restore(raw);assert.equal(store.load().meals[0].timestamp.getTime(),meal.timestamp.getTime());
});
test('duplicate meal IDs and corrupt storage fail without overwriting',()=>{
  const storage=new MemoryStorage();const store=new PersonalStore(storage,()=> '1');
  store.addMeal(meal);assert.throws(()=>store.addMeal(meal));const raw=store.backup();
  const invalid=JSON.parse(raw);invalid.meals.push(invalid.meals[0]);assert.throws(()=>parsePersonalRecord(JSON.stringify(invalid)));
  storage.setItem(PERSONAL_KEY,'broken');assert.throws(()=>store.addMeal(meal));assert.equal(store.backup(),'broken');
});
test('deleting CalPal data leaves unrelated site storage untouched',()=>{
  const storage=new MemoryStorage();storage.setItem('other','keep');const store=new PersonalStore(storage,()=> '1');store.addMeal(meal);store.clear();assert.equal(storage.getItem('other'),'keep');assert.equal(store.load().meals.length,0);
});
test('validates date and disallows future entries',()=>{
  const now=new Date(2026,11,30,18);assert.equal(localDateKey(dateForMeal('2026-12-29',now)),'2026-12-29');
  assert.equal(dateForMeal('2026-12-30',now).getTime(),now.getTime());assert.throws(()=>dateForMeal('2026-12-31',now));assert.throws(()=>dateForMeal('2026-02-30',now));
});
test('weekly averages include only logged days and exclude older meals',()=>{
  const end=new Date(2026,11,30,18);const entries=[{...meal,id:'1'},{...meal,id:'2',timestamp:new Date(2026,11,29,10),calories:500,protein:40},{...meal,id:'3',timestamp:new Date(2026,11,20,10)}];
  const w=weeklySummary(entries,end);assert.equal(w.days.length,7);assert.equal(w.loggedDays,2);assert.equal(w.averageCalories,400);assert.equal(w.averageProtein,30);
});
