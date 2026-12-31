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
assert.match(film,/Current version of the film\./);
assert.match(film,/10-year anniversary recut coming May 2028\./);
assert.ok(film.includes('href="'+c.filmUrl+'"'));
assert.ok(!film.includes('Film link awaiting confirmation'));
assert.match(fs.readFileSync('public/podcast/index.html','utf8'),/Podcast coming in April 2027\./);
assert.match(fs.readFileSync('public/assets/site.css','utf8'),/prefers-reduced-motion:reduce/);
console.log('Static checks passed: seven routes, navigation, landmarks, exact film text, current link, podcast, reduced motion.');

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

const shop=fs.readFileSync('public/shop/index.html','utf8');
assert.equal((shop.match(/class="frame product-frame"/g)||[]).length,6);
assert.equal(c.products.length,6);
assert.equal(c.products.filter(p=>p[1]==='Hat').length,2);
for(const [name,kind,desc,url,image,w,h] of c.products){
 assert.ok(shop.includes('<p>'+desc.replaceAll('&','&amp;')+'</p>'));
 const escapedUrl=url.replaceAll('&','&amp;');
 assert.ok(shop.includes('href="'+escapedUrl+'"'));
 assert.ok(shop.includes('src="'+image+'"'));
 assert.ok(fs.statSync('public'+image).size>1000);
}
assert.ok(!shop.includes('PRODUCT IMAGE PENDING'));
const gallery=fs.readFileSync('public/gallery/index.html','utf8');
assert.match(gallery,/<h1 class="cut-title">Gallery: Stills from the film<\/h1>/);
assert.match(gallery,/The shoe, the city and the story in pictures\./);
assert.match(gallery,/Personal use is free; commercial use requires crediting the director and the name of the film, ANIMALS\./);
assert.ok(!gallery.includes('OWNER PHOTOGRAPH TO COME'));
const podcast=fs.readFileSync('public/podcast/index.html','utf8');
assert.ok(podcast.includes('src="/assets/animals-logo-white-cutout.png"'));
assert.ok(!podcast.includes('<span>ANML</span>'));
assert.equal(fs.statSync('public/assets/animals-logo-white-cutout.png').size,24538);
assert.ok(home.includes('class="watch-frame" href="'+c.filmUrl+'"'));
for(const route of ['', 'gallery/', 'news-events/']){
  assert.ok(fs.readFileSync('public/'+route+'index.html','utf8').includes('href="'+c.filmUrl+'"'));
}
console.log('Four-page checks passed: film and watch links, six authentic product images and destinations, gallery copy, supplied podcast logo.');

const story=film.match(/<div class="film-story">([\s\S]*?)<\/div>/)[1];
assert.ok(story.startsWith('<p>“So in 2014, I was brainstorming on film projects I wanted to work on.'));
assert.ok(story.endsWith('they didn\'t know what was going on behind the scenes.”</p>'));
assert.match(film,/<p class="lead">Dictated by the director\.<\/p>/);
assert.equal(story.match(/<p>/g).length,c.film.split(/\n\s*\n/).length);
assert.equal(story.match(/“/g).length,1);
assert.equal(story.match(/”/g).length,1);
assert.ok(!story.includes('10-year anniversary recut'));
assert.ok(!story.includes('Current version of the film'));
console.log('Film quotation boundary checks passed; original story text and paragraph count preserved.');

assert.ok(home.includes('src="/assets/animals-white-shoe.jpg"'));
assert.ok(home.includes('class="frame film-photo-frame"'));
assert.ok(!home.includes('FILM STILL TO COME'));
assert.ok(!home.includes('STILL PENDING'));
assert.ok(home.includes('Click here to watch the movie'));
assert.equal(fs.statSync('public/assets/animals-white-shoe.jpg').size,2460577);
console.log('Homepage film-frame photo and watch link checks passed.');

const stills=JSON.parse(fs.readFileSync('src/gallery.json','utf8'));
assert.equal(stills.length,16);
assert.equal(new Set(stills.map(x=>x.src)).size,16);
assert.equal((gallery.match(/class="frame gallery-still"/g)||[]).length,16);
assert.equal((gallery.match(/class="gallery-tape" aria-hidden="true"/g)||[]).length,16);
assert.equal((gallery.match(/class="screening-invitation-dialog gallery-image-dialog"/g)||[]).length,16);
for(let n=1;n<=16;n++){assert.ok(gallery.includes('data-invitation-dialog="gallery-image-'+n+'"'));assert.ok(gallery.includes('<dialog id="gallery-image-'+n+'"'));}
assert.match(fs.readFileSync("public/assets/site.css","utf8"),/\.gallery-still img\{width:100%;height:100%;object-fit:cover;display:block\}/);
assert.match(fs.readFileSync("public/assets/site.css","utf8"),/\.paper-card::after,\.gallery-still \.gallery-tape\{/);
for(const {src,width,height,alt,title,keywords,links=[]} of stills){
 const htmlEsc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 assert.ok(title && keywords.includes(title));
 assert.ok(gallery.includes('<h3 id="gallery-image-'+(stills.findIndex(x=>x.src===src)+1)+'-title">'+htmlEsc(title)+'</h3>'));
 for(const link of links)assert.ok(gallery.includes('href="'+htmlEsc(link.url)+'" target="_blank" rel="noopener noreferrer"'));
 assert.ok(gallery.includes('href="'+src+'"'));
 assert.ok(gallery.includes('src="'+src+'"'));
 assert.ok(gallery.includes('alt="'+htmlEsc(alt)+'"'));
 assert.ok(width>0&&height>0);
 assert.ok(fs.statSync('public'+src).size>1000);
}
for(const route of routes){
 const html=fs.readFileSync('public/'+route+'index.html','utf8');
 assert.equal((html.match(/© 2027 ANIMALS<\/p>/g)||[]).length,1);
 assert.ok(!html.includes('© 2026 ANIMALS'));
}
const imageSchema=Array.from(gallery.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)).map(m=>JSON.parse(m[1])).find(x=>x['@type']==='ImageGallery');
assert.equal(imageSchema.associatedMedia.length,16);
for(let i=0;i<16;i++){assert.equal(imageSchema.associatedMedia[i].name,stills[i].title);assert.equal(imageSchema.associatedMedia[i].keywords,stills[i].keywords.join(', '));}
console.log('Gallery titles, keywords, profile links and exact 2027 footer passed.');

for(const route of routes){
 const html=fs.readFileSync('public/'+route+'index.html','utf8');
 assert.ok(html.includes('href="/assets/red-shoe-favicon-512.png"'));
 assert.ok(html.includes('href="/favicon.ico"'));
 assert.ok(!html.includes('href="/assets/icon.svg"'));
}
assert.equal(fs.statSync('public/assets/icon.svg').size,238);
assert.equal(fs.statSync('public/assets/red-shoe-favicon-512.png').size,91931);
console.log('Favicon checks passed: red shoe on all pages and original A preserved.');

const contactPage=fs.readFileSync('public/contact/index.html','utf8');
assert.ok(contactPage.includes('action="/api/contact/"'));
assert.match(contactPage,/Send message ↗/);
assert.ok(!contactPage.includes('Open email draft'));
assert.ok(!contactPage.includes('A website delivery service has not yet been configured.'));
assert.ok(contactPage.includes('name="website"'));
assert.ok(!fs.readFileSync('public/assets/site.js','utf8').includes('location.href='));
for(const route of routes)assert.ok(!fs.readFileSync('public/'+route+'index.html','utf8').includes('BREVO_API_KEY'));
assert.ok(!fs.readFileSync('public/assets/site.js','utf8').includes('BREVO_API_KEY'));
console.log('Contact form markup, honeypot, browser/server separation and fallback passed.');

const creditGroups=JSON.parse(fs.readFileSync('src/credits.json','utf8'));
const creditProfiles=JSON.parse(fs.readFileSync('src/credit-profiles.json','utf8'));
const filmCreditsHtml=fs.readFileSync('public/index.html','utf8');
const creditsMarkup=filmCreditsHtml.match(/<section class="film-credits"[\s\S]*?<\/section>/)[0];
assert.ok(filmCreditsHtml.indexOf('Click here to watch the movie')<filmCreditsHtml.indexOf('id="film-credits"'));
assert.equal(creditGroups.length,8);
assert.equal(creditGroups.reduce((n,g)=>n+g.names.length,0),56);
const creditEsc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
assert.equal((creditsMarkup.match(/<li>/g)||[]).length,56);
let cursor=0;for(const g of creditGroups){const role='<h3>'+creditEsc(g.role)+'</h3>';const ix=creditsMarkup.indexOf(role,cursor);assert.ok(ix>=cursor);cursor=ix+role.length;for(const name of g.names){const entry='<li>'+(creditProfiles[name]?'<a href="'+creditEsc(creditProfiles[name])+'" target="_blank" rel="noopener noreferrer">'+creditEsc(name)+'</a>':creditEsc(name))+'</li>';const i=creditsMarkup.indexOf(entry,cursor);assert.ok(i>=cursor);cursor=i+entry.length;}}
const movie=Array.from(filmCreditsHtml.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g),m=>JSON.parse(m[1])).find(s=>s['@type']==='Movie');
assert.deepEqual(movie.director.map(p=>p.name),creditGroups[0].names);
assert.deepEqual(movie.producer.map(p=>p.name),creditGroups[1].names);
assert.equal(movie.producer.find(p=>p.name==='Darcy McKinnon').sameAs,'https://www.imdb.com/name/nm2125855/');
assert.ok(!creditsMarkup.includes('Contact Info')&&!creditsMarkup.includes('Shoe Sizes')&&!creditsMarkup.includes('Screening Invite'));
for(const route of routes.filter(r=>r!==''))assert.ok(!fs.readFileSync('public/'+route+'index.html','utf8').includes('id="film-credits"'));
console.log('Film credits: all eight headings and 56 name entries, exact order, accessible text, Movie metadata and homepage-only scope passed.');

assert.ok(!creditsMarkup.includes('SCENE 03 / THE CREDITS'));
assert.match(fs.readFileSync('public/assets/site.css','utf8'),/\.film-credits\{max-width:840px;margin:3\.5rem auto;/);

assert.equal(creditGroups.at(-1).names.at(-1),'Full Pack');

assert.ok(home.includes('<title>ANIMALS: A New Orleans Documentary by Benjamin Simmons</title>'));
assert.ok(home.includes('name="description" content="ANIMALS is a documentary by Benjamin Simmons about Bally Animals shoes, 1990s New Orleans hip-hop culture, and a journey from New Orleans to Switzerland."'));
assert.ok(home.includes('property="og:title" content="ANIMALS: A New Orleans Documentary by Benjamin Simmons"'));

const expectedKeywords=["Bally Animals", "Bally Marina", "Bally Mirage", "Bally Competition", "Bally Uri", "Benjamin Simmons", "New Orleans Hip Hop Culture", "1990s New Orleans", "Fashion film", "Couture", "Luxury brands", "prestige", "status", "upward mobility", "Bally shoes", "ANIMALS New Orleans", "documentary film", "Red Animals Tee", "Red Animals Hoodie"];
assert.ok(home.includes('name="keywords" content="'+expectedKeywords.join(', ')+'"'));
assert.equal(movie.keywords,expectedKeywords.join(', '));
assert.ok(!home.includes('Bally Ories'));

assert.ok(home.includes('<h1 class="hero-title">ANIMALS</h1><p class="hero-byline">A film by Benjamin Simmons</p><p class="hero-tagline">'));

assert.match(fs.readFileSync('public/assets/site.css','utf8'),/\.brand span\{margin-top:4px;letter-spacing:\.25em;text-align:center\}/);

assert.match(fs.readFileSync('public/assets/site.css','utf8'),/\.footer-brand span\{width:172px;max-width:100%;text-align:center\}/);

assert.ok(fs.readFileSync('public/news-events/index.html','utf8').includes('<h2>Events</h2><div class="screening-invitation-row"><p>May 3rd, 2018: The original screening at the Orpheum Theater</p>'));

assert.ok(fs.readFileSync('public/news-events/index.html','utf8').includes('<div class="screening-invitation-row"><p>April 16th, 2019: Complimentary screening of ANIMALS at On the Bac by Lac, 8 PM</p>'));

const newsInvitation=fs.readFileSync('public/news-events/index.html','utf8');
assert.ok(newsInvitation.includes('class="screening-invitation-trigger" href="/assets/animals-screening-invitation.jpg"'));
assert.ok(newsInvitation.includes('<dialog id="screening-invitation-dialog"'));
assert.ok(newsInvitation.includes('this screening has passed.'));
assert.equal(fs.statSync('public/assets/animals-screening-invitation.jpg').size,294838);
assert.match(fs.readFileSync('public/assets/site.js','utf8'),/invitationDialog\.showModal\(\)/);

assert.ok(newsInvitation.includes('id="orpheum-invitation-dialog"'));
assert.ok(newsInvitation.includes('data-invitation-dialog="orpheum-invitation-dialog"'));
assert.ok(newsInvitation.includes('data-invitation-dialog="screening-invitation-dialog"'));
assert.equal(fs.statSync('public/assets/animals-orpheum-invitation-2018.jpg').size,57705);
assert.equal((newsInvitation.match(/class="screening-invitation-trigger"/g)||[]).length,2);
