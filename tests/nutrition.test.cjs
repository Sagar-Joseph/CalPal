const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateProfile, validateMeal, dailyTotals } = require('../.test-build/nutrition.js');
const sample = { name:'Demo', age:25, height:175, weight:70, estimateSex:'male', goal:'maintain', activityLevel:'moderate' };

test('male estimate uses +5 coefficient', () => {
  const result = calculateProfile(sample);
  assert.equal(result.tdee, Math.round((700+1093.75-125+5)*1.55));
  assert.equal(result.targetCalories,result.tdee);
});
test('female coefficient lowers otherwise identical resting estimate by 166', () => {
  const result = calculateProfile({...sample,estimateSex:'female',activityLevel:'sedentary'});
  assert.equal(result.tdee,Math.round((700+1093.75-125-161)*1.2));
});
test('goal alone never prescribes an automatic surplus or deficit', () => {
  for (const goal of ['bulk','lose_weight','maintain']) {
    const p = calculateProfile({...sample,goal});
    assert.equal(p.targetCalories,p.tdee);
  }
});
test('a user-entered manual target is retained', () => {
  const p = calculateProfile({...sample,manualTarget:2750});
  assert.equal(p.targetCalories,2750);
  assert.equal(p.manualTarget,2750);
});
test('invalid profiles fail validation', () => {
  for (const patch of [{name:'  '},{age:17},{age:25.5},{height:0},{weight:NaN},{estimateSex:''},{goal:'x'},{activityLevel:'bogus'},{manualTarget:-1},{manualTarget:12.5}]) {
    assert.throws(()=>calculateProfile({...sample,...patch}));
  }
});
test('meal entry is trimmed and validates numeric and timestamp inputs', () => {
  const input = {mealName:'  sample meal ',calories:330,protein:20.5,timestamp:new Date()};
  assert.equal(validateMeal(input).mealName,'sample meal');
  for (const patch of [{mealName:' '},{calories:-1},{calories:Infinity},{protein:-5},{timestamp:new Date('bad')}]) {
    assert.throws(()=>validateMeal({...input,...patch}));
  }
});
test('daily totals add calories and protein, including empty days', () => {
  assert.deepEqual(dailyTotals([]),{calories:0,protein:0});
  assert.deepEqual(dailyTotals([{calories:100,protein:20},{calories:200,protein:3.5}]),{calories:300,protein:23.5});
});
