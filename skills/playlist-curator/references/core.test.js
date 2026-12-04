const assert=require('node:assert/strict');const T=require('./core.js');
const source='Artist A - Track A\nArtist B - Track B (Live)\nArtist A - Track A';
const extras='Artist C - Track C';
assert.equal(T.txt(T.build({source,extras})),source+'\n');
assert.equal(T.build({source,extras,mode:'discovery'}).tracks.length,3);
assert.equal(T.build({source,extras,mode:'mix'}).tracks.length,4);
assert.equal(T.build({source,dedupe:true}).removed,1);
assert.equal(T.build({source,dedupe:true}).tracks.length,2);
const a=T.build({source,order:'shuffle',seed:'seed'}),b=T.build({source,order:'shuffle',seed:'seed'});assert.deepEqual(a,b);assert.deepEqual(a.tracks.map(t=>t.track).sort(),T.build({source}).tracks.map(t=>t.track).sort());
assert.throws(()=>T.txt(T.build({source:'not a track'})));assert.throws(()=>T.txt(T.build({source:''})));assert.throws(()=>T.csv(T.build({source:'oops'})));
assert.match(T.csv(T.build({source:'=1 - Track'})),/"'=1"/);assert.match(T.csv(T.build({source:'Artist - Song "Live"'})),/"Song ""Live"""/);
assert.equal(T.build({source,meta:{visibility:'Private',loop:'All'}}).meta.loop,'All');
assert.equal(T.parse('Art - Track (Live)\r\nArt - Track (Studio)').length,2);
console.log('14 assertions passed');

const mixed = T.build({source, extras, mode:'mix', dedupe:true, order:'shuffle', seed:'test'});
assert.deepEqual(mixed.omittedDuplicates, [{
  source:'original', line:3, artist:'Artist A', track:'Track A', verification:'unverified'
}]);
assert.equal(mixed.tracks.find(t => t.source === 'approved addition').line, 1);
assert.deepEqual(mixed.tracks.map(t => t.position), [1,2,3]);
assert.equal(T.parse('A - One\rB - Two')[1].line, 2);
assert.equal(T.build({source:'A - One\n\n\nB - Two'}).tracks[1].line, 4);
console.log('5 provenance and line-ending assertions passed');
