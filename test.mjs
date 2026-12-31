import fs from 'node:fs';
import assert from 'node:assert/strict';
const routes=['','film/','shop/','gallery/','news-events/','contact/','podcast/'];
const c=JSON.parse(fs.readFileSync('src/content.json','utf8'));
for(const route of routes){
 const html=fs.readFileSync('public/'+route+'index.html','utf8');
 assert.match(html,/<html lang="en">/);
 assert.equal((html.match(/<h1\b/g)||[]).length,1);
 assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
 for(const target of routes) assert.ok(html.includes('href="/'+target+'"'),route+' missing navigation '+target);
 assert.ok(html.includes('href="#main"'));
}
const film=fs.readFileSync('public/film/index.html','utf8');
for(const paragraph of c.film.split(/\n\s*\n/)){
 const plain=paragraph.replaceAll('\n',' ').replaceAll('**','').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 assert.ok(film.replace(/<[^>]+>/g,'').includes(plain),'missing paragraph '+plain.slice(0,30));
}
assert.match(film,/Film link awaiting confirmation/);
assert.match(fs.readFileSync('public/podcast/index.html','utf8'),/Podcast coming in April 2027\./);
assert.match(fs.readFileSync('public/assets/site.css','utf8'),/prefers-reduced-motion:reduce/);
console.log('Static checks passed: seven routes, navigation, landmarks, exact film text, pending link, podcast, reduced motion.');

const origin='https://www.animalsneworleans.com';
const robots=fs.readFileSync('public/robots.txt','utf8');
assert.match(robots,/User-agent: \*\nAllow: \//);
assert.ok(robots.includes('Sitemap: '+origin+'/sitemap.xml'));
const sitemap=fs.readFileSync('public/sitemap.xml','utf8');
assert.equal((sitemap.match(/<loc>/g)||[]).length,7);
for(const route of routes){
 const html=fs.readFileSync('public/'+route+'index.html','utf8');
 assert.ok(html.includes('<link rel="canonical" href="'+origin+'/'+route+'">'));
 assert.ok(html.includes('name="robots" content="index,follow"'));
 assert.ok(sitemap.includes('<loc>'+origin+'/'+route+'</loc>'));
 const schema=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
 assert.equal(schema.url,origin+'/'+route);
}
if(fs.existsSync('preview.html')) assert.ok(fs.readFileSync('preview.html','utf8').includes('noindex,nofollow'));
console.log('Crawl checks passed: permissive robots.txt, seven sitemap URLs, canonical tags, index/follow, structured page metadata, private preview noindex.');

for(const route of routes){
 const html=fs.readFileSync('public/'+route+'index.html','utf8');
 assert.equal((html.match(/src="\/assets\/animals-logo.png"/g)||[]).length,2);
}
assert.ok(fs.statSync('public/assets/animals-logo.png').size===25722);
console.log('Owner logo checks passed on all seven headers and footers.');

const home=fs.readFileSync('public/index.html','utf8');
assert.match(home,/<h1 class="hero-title">ANIMALS<\/h1>/);
assert.match(home,/<p class="hero-tagline">The <span>Impossible<\/span> Possible<\/p>/);
assert.match(home,/The Animals film project started in 2014 and had its culmination in 2018\./);
assert.ok(!home.includes('This film project started in 2014'));
assert.ok(!home.includes('A SHOE. A CITY.'));
assert.equal((home.match(/class="swiss-cow"/g)||[]).length,2);
assert.match(home,/class="collage-bridge"/);
assert.match(home,/href="\/assets\/animals-shoe-drawing-tshirt.png"/);
assert.equal(fs.statSync('public/assets/animals-shoe-drawing-tshirt.png').size,688076);
console.log('Homepage revision checks passed: title, tagline, sole story edit, bridge, two cows, exact supplied shoe file.');
